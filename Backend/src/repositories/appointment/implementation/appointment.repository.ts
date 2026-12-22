import { injectable } from "inversify";
import { Types } from "mongoose";
import AppointmentModel, {
  ACTIVE_BOOKED_APPOINTMENT_STATUSES,
  IAppointmentDocument,
  RecordVisibility,
} from "../../../models/appointment.model.js";
import {
  CreateAppointmentData,
  IAppointmentRepository,
  RescheduleAppointmentRepoData,
} from "../interface/IAppointment.repository.js";
import { ConflictError } from "../../../shared/errors/AppError.js";

const isDuplicateKeyError = (error: unknown): boolean =>
  typeof error === "object" &&
  error !== null &&
  "code" in error &&
  (error as { code?: number }).code === 11000;

@injectable()
export class AppointmentRepository implements IAppointmentRepository {
  async createAppointment(data: CreateAppointmentData): Promise<IAppointmentDocument> {
    try {
      const doc = await AppointmentModel.create({
        patientId: new Types.ObjectId(data.patientId),
        doctorId: new Types.ObjectId(data.doctorId),
        doctorApplicationId: new Types.ObjectId(data.doctorApplicationId),
        primaryDoctorRelationshipId: data.primaryDoctorRelationshipId
          ? new Types.ObjectId(data.primaryDoctorRelationshipId)
          : null,
        appointmentDate: data.appointmentDate,
        timeSlot: data.timeSlot.trim(),
        appointmentType: data.appointmentType ?? 'consultation',
        consultationMode: data.consultationMode ?? 'in_person',
        status: data.status ?? 'pending',
        initiatedBy: data.initiatedBy ?? 'patient',
        reason: data.reason?.trim(),
        followUpInstructions: data.followUpInstructions?.trim(),
        recommendedTestsOrReports: data.recommendedTestsOrReports?.trim(),
        additionalNotes: data.additionalNotes?.trim(),
        recommendedNextVisitDate: data.recommendedNextVisitDate ?? null,
        respondedAt: data.respondedAt ?? null,
      });
      return doc;
    } catch (error: unknown) {
      if (isDuplicateKeyError(error)) {
        throw new ConflictError('This date and time slot is already booked.');
      }
      throw error;
    }
  }

  async findPatientAppointments(patientId: string): Promise<IAppointmentDocument[]> {
    const pId = Types.ObjectId.isValid(patientId) ? new Types.ObjectId(patientId) : patientId;
    return await AppointmentModel.find({ patientId: pId })
      .populate('doctorId', 'name email phone imageUrl')
      .populate('doctorApplicationId', 'fullName specialization qualification experience clinicName clinicAddress profileImage consultationFee availability')
      .sort({ appointmentDate: -1, createdAt: -1 });
  }

  async findDoctorAppointments(doctorId: string): Promise<IAppointmentDocument[]> {
    const dId = Types.ObjectId.isValid(doctorId) ? new Types.ObjectId(doctorId) : doctorId;
    return await AppointmentModel.find({ doctorId: dId })
      .populate('patientId', 'name email phone fullName lmpDate onboardingType')
      .populate('doctorId', 'name email phone imageUrl')
      .populate('doctorApplicationId', 'fullName specialization qualification experience clinicName clinicAddress profileImage consultationFee availability')
      .sort({ appointmentDate: -1, createdAt: -1 });
  }

  async findAppointmentById(appointmentId: string): Promise<IAppointmentDocument | null> {
    const aId = Types.ObjectId.isValid(appointmentId) ? new Types.ObjectId(appointmentId) : appointmentId;
    return await AppointmentModel.findById(aId)
      .populate('patientId', 'name email phone fullName lmpDate onboardingType')
      .populate('doctorId', 'name email phone imageUrl')
      .populate('doctorApplicationId', 'fullName specialization qualification experience clinicName clinicAddress profileImage consultationFee availability');
  }

  async isSlotBooked(
    doctorId: string,
    appointmentDate: Date,
    timeSlot: string,
    excludeAppointmentId?: string
  ): Promise<boolean> {
    const dId = Types.ObjectId.isValid(doctorId) ? new Types.ObjectId(doctorId) : doctorId;
    const startOfDay = new Date(appointmentDate);
    startOfDay.setUTCHours(0, 0, 0, 0);
    const endOfDay = new Date(appointmentDate);
    endOfDay.setUTCHours(23, 59, 59, 999);

    const filter: Record<string, unknown> = {
      doctorId: dId,
      timeSlot: timeSlot.trim(),
      appointmentDate: { $gte: startOfDay, $lte: endOfDay },
      status: { $in: [...ACTIVE_BOOKED_APPOINTMENT_STATUSES] },
    };

    if (excludeAppointmentId && Types.ObjectId.isValid(excludeAppointmentId)) {
      filter._id = { $ne: new Types.ObjectId(excludeAppointmentId) };
    }

    const count = await AppointmentModel.countDocuments(filter);
    return count > 0;
  }

  async respondToRequest(
    appointmentId: string,
    data: {
      status: 'confirmed' | 'rejected';
      respondedAt: Date;
      rejectionReason?: string;
    }
  ): Promise<IAppointmentDocument | null> {
    const aId = Types.ObjectId.isValid(appointmentId) ? new Types.ObjectId(appointmentId) : appointmentId;
    const setFields: Record<string, unknown> = {
      status: data.status,
      respondedAt: data.respondedAt,
    };
    if (data.status === 'rejected' && data.rejectionReason?.trim()) {
      setFields.rejectionReason = data.rejectionReason.trim();
    }

    try {
      return await AppointmentModel.findOneAndUpdate(
        { _id: aId, status: 'pending' },
        { $set: setFields },
        { new: true }
      )
        .populate('patientId', 'name email phone fullName lmpDate onboardingType')
        .populate('doctorId', 'name email phone imageUrl')
        .populate('doctorApplicationId', 'fullName specialization qualification experience clinicName clinicAddress profileImage consultationFee availability');
    } catch (error: unknown) {
      if (isDuplicateKeyError(error)) {
        throw new ConflictError('Another confirmed appointment already occupies this date and time slot.');
      }
      throw error;
    }
  }

  async rescheduleAppointment(
    appointmentId: string,
    data: RescheduleAppointmentRepoData
  ): Promise<IAppointmentDocument | null> {
    const aId = Types.ObjectId.isValid(appointmentId) ? new Types.ObjectId(appointmentId) : appointmentId;
    const setFields: Record<string, unknown> = {
      appointmentDate: data.appointmentDate,
      timeSlot: data.timeSlot.trim(),
      status: 'rescheduled',
      rescheduledAt: data.rescheduledAt,
    };
    if (data.consultationMode !== undefined) {
      setFields.consultationMode = data.consultationMode;
    }
    if (data.reason !== undefined) {
      setFields.reason = data.reason.trim();
    }
    if (data.followUpInstructions !== undefined) {
      setFields.followUpInstructions = data.followUpInstructions.trim();
    }
    if (data.recommendedTestsOrReports !== undefined) {
      setFields.recommendedTestsOrReports = data.recommendedTestsOrReports.trim();
    }
    if (data.additionalNotes !== undefined) {
      setFields.additionalNotes = data.additionalNotes.trim();
    }

    try {
      return await AppointmentModel.findOneAndUpdate(
        {
          _id: aId,
          status: { $in: ['pending', 'confirmed', 'scheduled', 'rescheduled'] },
        },
        {
          $set: setFields,
          $push: { rescheduleHistory: data.historyEntry },
        },
        { new: true }
      )
        .populate('patientId', 'name email phone fullName lmpDate onboardingType')
        .populate('doctorId', 'name email phone imageUrl')
        .populate('doctorApplicationId', 'fullName specialization qualification experience clinicName clinicAddress profileImage consultationFee availability');
    } catch (error: unknown) {
      if (isDuplicateKeyError(error)) {
        throw new ConflictError('The selected new date and time slot is already booked.');
      }
      throw error;
    }
  }

  async completeAppointment(
    appointmentId: string,
    consultationNotes?: string,
    prescription?: string,
    consultationVisibility?: RecordVisibility,
    prescriptionVisibility?: RecordVisibility
  ): Promise<IAppointmentDocument | null> {
    const aId = Types.ObjectId.isValid(appointmentId) ? new Types.ObjectId(appointmentId) : appointmentId;
    const setFields: Record<string, unknown> = {
      status: 'completed',
      consultationNotes: consultationNotes?.trim(),
      prescription: prescription?.trim(),
      completedAt: new Date(),
    };
    if (consultationVisibility) {
      setFields.consultationVisibility = consultationVisibility;
    }
    if (prescriptionVisibility) {
      setFields.prescriptionVisibility = prescriptionVisibility;
    }

    return await AppointmentModel.findOneAndUpdate(
      { _id: aId, status: { $in: ['scheduled', 'confirmed', 'rescheduled'] } },
      { $set: setFields },
      { new: true }
    )
      .populate('patientId', 'name email phone fullName lmpDate onboardingType')
      .populate('doctorId', 'name email phone imageUrl')
      .populate('doctorApplicationId', 'fullName specialization qualification experience clinicName clinicAddress profileImage consultationFee availability');
  }

  async cancelAppointment(
    appointmentId: string,
    cancelReason?: string,
    cancelledBy?: 'patient' | 'doctor' | 'admin'
  ): Promise<IAppointmentDocument | null> {
    const aId = Types.ObjectId.isValid(appointmentId) ? new Types.ObjectId(appointmentId) : appointmentId;
    const setFields: Record<string, unknown> = {
      status: 'cancelled',
      cancelReason: cancelReason?.trim(),
      cancelledAt: new Date(),
    };
    if (cancelledBy) {
      setFields.cancelledBy = cancelledBy;
    }

    return await AppointmentModel.findOneAndUpdate(
      { _id: aId, status: { $in: ['pending', 'scheduled', 'confirmed', 'rescheduled'] } },
      { $set: setFields },
      { new: true }
    )
      .populate('patientId', 'name email phone fullName lmpDate onboardingType')
      .populate('doctorId', 'name email phone imageUrl')
      .populate('doctorApplicationId', 'fullName specialization qualification experience clinicName clinicAddress profileImage consultationFee availability');
  }
}
