var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
import { injectable } from "inversify";
import { Types } from "mongoose";
import AppointmentModel, { ACTIVE_BOOKED_APPOINTMENT_STATUSES, } from "../../../models/appointment.model.js";
import { ConflictError } from "../../../shared/errors/AppError.js";
const isDuplicateKeyError = (error) => typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === 11000;
let AppointmentRepository = class AppointmentRepository {
    async createAppointment(data) {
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
        }
        catch (error) {
            if (isDuplicateKeyError(error)) {
                throw new ConflictError('This date and time slot is already booked.');
            }
            throw error;
        }
    }
    async findPatientAppointments(patientId) {
        const pId = Types.ObjectId.isValid(patientId) ? new Types.ObjectId(patientId) : patientId;
        return await AppointmentModel.find({ patientId: pId })
            .populate('doctorId', 'name email phone imageUrl')
            .populate('doctorApplicationId', 'fullName specialization qualification experience clinicName clinicAddress profileImage consultationFee availability')
            .sort({ appointmentDate: -1, createdAt: -1 });
    }
    async findDoctorAppointments(doctorId) {
        const dId = Types.ObjectId.isValid(doctorId) ? new Types.ObjectId(doctorId) : doctorId;
        return await AppointmentModel.find({ doctorId: dId })
            .populate('patientId', 'name email phone fullName lmpDate onboardingType')
            .populate('doctorId', 'name email phone imageUrl')
            .populate('doctorApplicationId', 'fullName specialization qualification experience clinicName clinicAddress profileImage consultationFee availability')
            .sort({ appointmentDate: -1, createdAt: -1 });
    }
    async findAppointmentById(appointmentId) {
        const aId = Types.ObjectId.isValid(appointmentId) ? new Types.ObjectId(appointmentId) : appointmentId;
        return await AppointmentModel.findById(aId)
            .populate('patientId', 'name email phone fullName lmpDate onboardingType')
            .populate('doctorId', 'name email phone imageUrl')
            .populate('doctorApplicationId', 'fullName specialization qualification experience clinicName clinicAddress profileImage consultationFee availability');
    }
    async isSlotBooked(doctorId, appointmentDate, timeSlot, excludeAppointmentId) {
        const dId = Types.ObjectId.isValid(doctorId) ? new Types.ObjectId(doctorId) : doctorId;
        const startOfDay = new Date(appointmentDate);
        startOfDay.setUTCHours(0, 0, 0, 0);
        const endOfDay = new Date(appointmentDate);
        endOfDay.setUTCHours(23, 59, 59, 999);
        const filter = {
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
    async respondToRequest(appointmentId, data) {
        const aId = Types.ObjectId.isValid(appointmentId) ? new Types.ObjectId(appointmentId) : appointmentId;
        const setFields = {
            status: data.status,
            respondedAt: data.respondedAt,
        };
        if (data.status === 'rejected' && data.rejectionReason?.trim()) {
            setFields.rejectionReason = data.rejectionReason.trim();
        }
        try {
            return await AppointmentModel.findOneAndUpdate({ _id: aId, status: 'pending' }, { $set: setFields }, { new: true })
                .populate('patientId', 'name email phone fullName lmpDate onboardingType')
                .populate('doctorId', 'name email phone imageUrl')
                .populate('doctorApplicationId', 'fullName specialization qualification experience clinicName clinicAddress profileImage consultationFee availability');
        }
        catch (error) {
            if (isDuplicateKeyError(error)) {
                throw new ConflictError('Another confirmed appointment already occupies this date and time slot.');
            }
            throw error;
        }
    }
    async rescheduleAppointment(appointmentId, data) {
        const aId = Types.ObjectId.isValid(appointmentId) ? new Types.ObjectId(appointmentId) : appointmentId;
        const setFields = {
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
            return await AppointmentModel.findOneAndUpdate({
                _id: aId,
                status: { $in: ['pending', 'confirmed', 'scheduled', 'rescheduled'] },
            }, {
                $set: setFields,
                $push: { rescheduleHistory: data.historyEntry },
            }, { new: true })
                .populate('patientId', 'name email phone fullName lmpDate onboardingType')
                .populate('doctorId', 'name email phone imageUrl')
                .populate('doctorApplicationId', 'fullName specialization qualification experience clinicName clinicAddress profileImage consultationFee availability');
        }
        catch (error) {
            if (isDuplicateKeyError(error)) {
                throw new ConflictError('The selected new date and time slot is already booked.');
            }
            throw error;
        }
    }
    async completeAppointment(appointmentId, consultationNotes, prescription, consultationVisibility, prescriptionVisibility) {
        const aId = Types.ObjectId.isValid(appointmentId) ? new Types.ObjectId(appointmentId) : appointmentId;
        const setFields = {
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
        return await AppointmentModel.findOneAndUpdate({ _id: aId, status: { $in: ['scheduled', 'confirmed', 'rescheduled'] } }, { $set: setFields }, { new: true })
            .populate('patientId', 'name email phone fullName lmpDate onboardingType')
            .populate('doctorId', 'name email phone imageUrl')
            .populate('doctorApplicationId', 'fullName specialization qualification experience clinicName clinicAddress profileImage consultationFee availability');
    }
    async cancelAppointment(appointmentId, cancelReason, cancelledBy) {
        const aId = Types.ObjectId.isValid(appointmentId) ? new Types.ObjectId(appointmentId) : appointmentId;
        const setFields = {
            status: 'cancelled',
            cancelReason: cancelReason?.trim(),
            cancelledAt: new Date(),
        };
        if (cancelledBy) {
            setFields.cancelledBy = cancelledBy;
        }
        return await AppointmentModel.findOneAndUpdate({ _id: aId, status: { $in: ['pending', 'scheduled', 'confirmed', 'rescheduled'] } }, { $set: setFields }, { new: true })
            .populate('patientId', 'name email phone fullName lmpDate onboardingType')
            .populate('doctorId', 'name email phone imageUrl')
            .populate('doctorApplicationId', 'fullName specialization qualification experience clinicName clinicAddress profileImage consultationFee availability');
    }
};
AppointmentRepository = __decorate([
    injectable()
], AppointmentRepository);
export { AppointmentRepository };
//# sourceMappingURL=appointment.repository.js.map