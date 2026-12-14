import { injectable } from "inversify";
import { Types } from "mongoose";
import PrimaryDoctorRelationshipModel, {
  IPrimaryDoctorRelationshipDocument,
  RelationshipEvent,
} from "../../../models/primaryDoctorRelationship.model.js";
import UserModel from "../../../models/User.model.js";
import { ConflictError } from "../../../shared/errors/AppError.js";
import {
  IPrimaryDoctorRepository,
  PrimaryDoctorConsentOptions,
} from "../interface/IPrimaryDoctor.repository.js";

const isDuplicateKeyError = (error: unknown): boolean =>
  typeof error === "object" &&
  error !== null &&
  "code" in error &&
  (error as { code?: number }).code === 11000;

@injectable()
export class PrimaryDoctorRepository implements IPrimaryDoctorRepository {
  async createRequest(
    patientId: string,
    doctorId: string,
    doctorApplicationId: string,
    consent?: PrimaryDoctorConsentOptions
  ): Promise<IPrimaryDoctorRelationshipDocument> {
    const pId = new Types.ObjectId(patientId);
    const dId = new Types.ObjectId(doctorId);
    const docAppId = new Types.ObjectId(doctorApplicationId);

    try {
      const doc = await PrimaryDoctorRelationshipModel.create({
        patientId: pId,
        doctorId: dId,
        doctorApplicationId: docAppId,
        status: 'pending',
        requestedAt: new Date(),
        sharePregnancyDetails: consent?.sharePregnancyDetails ?? true,
        shareMedicalRecordsConsent: consent?.shareMedicalRecordsConsent ?? false,
        history: [
          {
            event: 'PRIMARY_REQUESTED',
            timestamp: new Date(),
            note: 'Primary doctor relationship requested by patient.',
          },
        ],
      });
      return doc;
    } catch (error) {
      if (isDuplicateKeyError(error)) {
        throw new ConflictError(
          'You already have a pending primary doctor request. Cancel it before sending another.'
        );
      }
      throw error;
    }
  }

  async findActiveRelationship(patientId: string): Promise<IPrimaryDoctorRelationshipDocument | null> {
    const pId = Types.ObjectId.isValid(patientId) ? new Types.ObjectId(patientId) : patientId;
    return await PrimaryDoctorRelationshipModel.findOne({
      patientId: pId,
      status: 'active',
    })
      .populate('patientId', 'name email phone fullName imageUrl lmpDate onboardingType cycleLength periodLength emergencyContacts createdAt')
      .populate('doctorId', 'name email phone imageUrl')
      .populate('doctorApplicationId', 'fullName specialization qualification experience clinicName clinicAddress profileImage consultationFee availability');
  }

  async findActiveRelationshipForDoctorAndPatient(
    doctorId: string,
    patientId: string
  ): Promise<IPrimaryDoctorRelationshipDocument | null> {
    if (!Types.ObjectId.isValid(doctorId) || !Types.ObjectId.isValid(patientId)) {
      return null;
    }
    return await PrimaryDoctorRelationshipModel.findOne({
      doctorId: new Types.ObjectId(doctorId),
      patientId: new Types.ObjectId(patientId),
      status: 'active',
    })
      .populate('patientId', 'name email phone fullName imageUrl lmpDate onboardingType cycleLength periodLength emergencyContacts createdAt')
      .populate('doctorId', 'name email phone imageUrl')
      .populate('doctorApplicationId', 'fullName specialization qualification experience clinicName clinicAddress profileImage consultationFee availability');
  }

  async findPendingRelationship(patientId: string): Promise<IPrimaryDoctorRelationshipDocument | null> {
    const pId = Types.ObjectId.isValid(patientId) ? new Types.ObjectId(patientId) : patientId;
    return await PrimaryDoctorRelationshipModel.findOne({
      patientId: pId,
      status: 'pending',
    })
      .populate('doctorId', 'name email phone imageUrl')
      .populate('doctorApplicationId', 'fullName specialization qualification experience clinicName clinicAddress profileImage consultationFee availability');
  }

  async findRelationshipById(relationshipId: string): Promise<IPrimaryDoctorRelationshipDocument | null> {
    const rId = Types.ObjectId.isValid(relationshipId) ? new Types.ObjectId(relationshipId) : relationshipId;
    return await PrimaryDoctorRelationshipModel.findById(rId)
      .populate('patientId', 'name email phone fullName lmpDate onboardingType')
      .populate('doctorId', 'name email phone imageUrl')
      .populate('doctorApplicationId', 'fullName specialization qualification experience clinicName clinicAddress profileImage consultationFee availability');
  }

  async findRequestsForDoctor(
    doctorId: string,
    status = 'pending'
  ): Promise<IPrimaryDoctorRelationshipDocument[]> {
    const dId = Types.ObjectId.isValid(doctorId) ? new Types.ObjectId(doctorId) : doctorId;
    const filter: Record<string, unknown> = { doctorId: dId };
    if (status && status !== 'all') {
      filter.status = status;
    }
    return await PrimaryDoctorRelationshipModel.find(filter)
      .populate('patientId', 'name email phone fullName imageUrl lmpDate onboardingType cycleLength periodLength emergencyContacts createdAt')
      .populate('doctorId', 'name email phone imageUrl')
      .populate('doctorApplicationId', 'fullName specialization qualification experience clinicName clinicAddress profileImage consultationFee availability')
      .sort({ requestedAt: -1, createdAt: -1 });
  }

  async findPatientRelationshipHistory(
    patientId: string
  ): Promise<IPrimaryDoctorRelationshipDocument[]> {
    const pId = Types.ObjectId.isValid(patientId) ? new Types.ObjectId(patientId) : patientId;
    return await PrimaryDoctorRelationshipModel.find({ patientId: pId })
      .populate('doctorId', 'name email phone imageUrl')
      .populate('doctorApplicationId', 'fullName specialization qualification experience clinicName clinicAddress profileImage consultationFee availability')
      .sort({ updatedAt: -1, createdAt: -1 });
  }

  async acceptPendingRequestAtomically(
    relationshipId: string,
    doctorId: string
  ): Promise<IPrimaryDoctorRelationshipDocument | null> {
    if (!Types.ObjectId.isValid(relationshipId) || !Types.ObjectId.isValid(doctorId)) {
      return null;
    }
    const now = new Date();

    try {
      const updated = await PrimaryDoctorRelationshipModel.findOneAndUpdate(
        {
          _id: new Types.ObjectId(relationshipId),
          doctorId: new Types.ObjectId(doctorId),
          status: 'pending',
        },
        {
          $set: {
            status: 'active',
            respondedAt: now,
          },
          $push: {
            history: {
              event: 'PRIMARY_ACCEPTED',
              timestamp: now,
              note: 'Primary doctor request accepted by doctor.',
            },
          },
        },
        { new: true }
      )
        .populate('patientId', 'name email phone fullName lmpDate onboardingType')
        .populate('doctorId', 'name email phone imageUrl')
        .populate('doctorApplicationId', 'fullName specialization qualification experience clinicName clinicAddress profileImage consultationFee availability');

      if (updated) {
        const patientRef = (updated.patientId as { _id?: unknown })?._id ?? updated.patientId;
        const doctorRef = (updated.doctorId as { _id?: unknown })?._id ?? updated.doctorId;
        await UserModel.findByIdAndUpdate(patientRef, {
          $set: { primaryDoctorId: doctorRef },
        });
      }

      return updated;
    } catch (error) {
      if (isDuplicateKeyError(error)) {
        throw new ConflictError('This patient already has an active primary doctor.');
      }
      throw error;
    }
  }

  async declinePendingRequestAtomically(
    relationshipId: string,
    doctorId: string,
    reason?: string
  ): Promise<IPrimaryDoctorRelationshipDocument | null> {
    if (!Types.ObjectId.isValid(relationshipId) || !Types.ObjectId.isValid(doctorId)) {
      return null;
    }
    const now = new Date();
    const trimmedReason = reason?.trim() || undefined;

    const setFields: Record<string, unknown> = {
      status: 'declined',
      respondedAt: now,
    };
    if (trimmedReason) {
      setFields.rejectionReason = trimmedReason;
    }

    return await PrimaryDoctorRelationshipModel.findOneAndUpdate(
      {
        _id: new Types.ObjectId(relationshipId),
        doctorId: new Types.ObjectId(doctorId),
        status: 'pending',
      },
      {
        $set: setFields,
        $push: {
          history: {
            event: 'PRIMARY_DECLINED',
            timestamp: now,
            note: trimmedReason || 'Primary doctor request declined by doctor.',
          },
        },
      },
      { new: true }
    )
      .populate('patientId', 'name email phone fullName lmpDate onboardingType')
      .populate('doctorId', 'name email phone imageUrl')
      .populate('doctorApplicationId', 'fullName specialization qualification experience clinicName clinicAddress profileImage consultationFee availability');
  }

  async updateConsent(
    relationshipId: string,
    patientId: string,
    consent: PrimaryDoctorConsentOptions
  ): Promise<IPrimaryDoctorRelationshipDocument | null> {
    if (!Types.ObjectId.isValid(relationshipId) || !Types.ObjectId.isValid(patientId)) {
      return null;
    }

    const setFields: Record<string, unknown> = {};
    if (consent.sharePregnancyDetails !== undefined) {
      setFields.sharePregnancyDetails = consent.sharePregnancyDetails;
    }
    if (consent.shareMedicalRecordsConsent !== undefined) {
      setFields.shareMedicalRecordsConsent = consent.shareMedicalRecordsConsent;
    }

    return await PrimaryDoctorRelationshipModel.findOneAndUpdate(
      {
        _id: new Types.ObjectId(relationshipId),
        patientId: new Types.ObjectId(patientId),
        status: { $in: ['pending', 'active'] },
      },
      {
        $set: setFields,
        $push: {
          history: {
            event: 'CONSENT_UPDATED',
            timestamp: new Date(),
            note: 'Patient updated care sharing preferences.',
          },
        },
      },
      { new: true }
    )
      .populate('patientId', 'name email phone fullName lmpDate onboardingType')
      .populate('doctorId', 'name email phone imageUrl')
      .populate('doctorApplicationId', 'fullName specialization qualification experience clinicName clinicAddress profileImage consultationFee availability');
  }

  async updateStatus(
    relationshipId: string,
    status: 'pending' | 'active' | 'declined' | 'cancelled' | 'ended',
    event: RelationshipEvent,
    note?: string,
    rejectionReason?: string
  ): Promise<IPrimaryDoctorRelationshipDocument | null> {
    const rId = Types.ObjectId.isValid(relationshipId) ? new Types.ObjectId(relationshipId) : relationshipId;
    const updatePayload: any = {
      status,
      $push: {
        history: {
          event,
          timestamp: new Date(),
          note: note || `Status updated to ${status}`,
        },
      },
    };

    if (status === 'active' || status === 'declined') {
      updatePayload.respondedAt = new Date();
    }
    if (status === 'ended' || status === 'cancelled') {
      updatePayload.endedAt = new Date();
    }
    if (rejectionReason) {
      updatePayload.rejectionReason = rejectionReason;
    }

    const updated = await PrimaryDoctorRelationshipModel.findByIdAndUpdate(
      rId,
      updatePayload,
      { new: true }
    )
      .populate('patientId', 'name email phone fullName lmpDate onboardingType')
      .populate('doctorId', 'name email phone imageUrl')
      .populate('doctorApplicationId', 'fullName specialization qualification experience clinicName clinicAddress profileImage consultationFee availability');

    // Update patient user's primaryDoctorId accordingly
    if (updated) {
      const patientRef = (updated.patientId as { _id?: unknown })?._id ?? updated.patientId;
      const doctorRef = (updated.doctorId as { _id?: unknown })?._id ?? updated.doctorId;
      if (status === 'active') {
        await UserModel.findByIdAndUpdate(patientRef, {
          $set: { primaryDoctorId: doctorRef },
        });
      } else if (status === 'ended' || status === 'cancelled') {
        await UserModel.findByIdAndUpdate(patientRef, {
          $set: { primaryDoctorId: null },
        });
      }
    }

    return updated;
  }

  async endActiveRelationshipsForPatient(patientId: string, newDoctorName?: string): Promise<void> {
    const pId = Types.ObjectId.isValid(patientId) ? new Types.ObjectId(patientId) : patientId;
    const now = new Date();
    await PrimaryDoctorRelationshipModel.updateMany(
      {
        patientId: pId,
        status: 'active',
      },
      {
        $set: {
          status: 'ended',
          endedAt: now,
        },
        $push: {
          history: {
            event: 'PRIMARY_CHANGED',
            timestamp: now,
            note: newDoctorName
              ? `Primary doctor changed to ${newDoctorName}.`
              : 'Primary doctor relationship ended.',
          },
        },
      }
    );
  }
}
