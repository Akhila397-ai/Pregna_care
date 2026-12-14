import { injectable } from "inversify";
import { Types } from "mongoose";
import ConsultationNoteModel, {
  IConsultationNoteDocument,
} from "../../../models/consultationNote.model.js";
import PrescriptionModel, {
  IPrescriptionDocument,
  IPrescriptionDocumentFile,
  PrescriptionStatus,
} from "../../../models/prescription.model.js";
import FollowUpRecommendationModel, {
  FollowUpStatus,
  IFollowUpRecommendationDocument,
} from "../../../models/followUpRecommendation.model.js";
import { RecordVisibility } from "../../../models/appointment.model.js";
import {
  CreateConsultationNoteRepoData,
  CreateFollowUpRepoData,
  CreatePrescriptionRepoData,
  ICareRepository,
  UpdateConsultationNoteRepoData,
  UpdateFollowUpRepoData,
  UpdatePrescriptionRepoData,
} from "../interface/ICare.repository.js";

const toObjectId = (value: string) =>
  Types.ObjectId.isValid(value) ? new Types.ObjectId(value) : value;

const buildUnsetAndSet = (data: Record<string, unknown>) => {
  const setFields: Record<string, unknown> = {};
  const unsetFields: Record<string, 1> = {};

  const { auditEntry, ...restData } = data as Record<string, unknown>;
  for (const [key, value] of Object.entries(restData)) {
    if (value === undefined) continue;
    if (value === null) {
      unsetFields[key] = 1;
    } else {
      setFields[key] = value;
    }
  }

  const update: Record<string, unknown> = {};
  if (Object.keys(setFields).length > 0) update.$set = setFields;
  if (Object.keys(unsetFields).length > 0) update.$unset = unsetFields;
  if (auditEntry !== undefined) {
    update.$push = { auditHistory: auditEntry };
  }
  return update;
};

const DOCTOR_APP_CARE_POPULATE =
  "fullName specialization qualification registrationNumber clinicName clinicAddress";

@injectable()
export class CareRepository implements ICareRepository {
  // ── Consultation Notes ──────────────────────────────────
  async createConsultationNote(
    data: CreateConsultationNoteRepoData
  ): Promise<IConsultationNoteDocument> {
    const created = await ConsultationNoteModel.create({
      patientId: toObjectId(data.patientId),
      doctorId: toObjectId(data.doctorId),
      doctorApplicationId: data.doctorApplicationId
        ? toObjectId(data.doctorApplicationId)
        : null,
      appointmentId: data.appointmentId ? toObjectId(data.appointmentId) : null,
      consultationDate: data.consultationDate,
      consultationType: data.consultationType,
      pregnancyWeek: data.pregnancyWeek,
      trimester: data.trimester,
      chiefComplaints: data.chiefComplaints,
      summary: data.summary,
      symptomsOrConcerns: data.symptomsOrConcerns,
      relevantMedicalHistory: data.relevantMedicalHistory,
      clinicalObservations: data.clinicalObservations,
      examinationFindings: data.examinationFindings,
      assessment: data.assessment,
      diagnosis: data.diagnosis,
      treatmentPlan: data.treatmentPlan,
      recommendations: data.recommendations,
      patientInstructions: data.patientInstructions,
      additionalInstructions: data.additionalInstructions,
      followUpRecommended: data.followUpRecommended,
      followUpTimeframe: data.followUpTimeframe,
      additionalTestsRequired: data.additionalTestsRequired,
      privateNotes: data.privateNotes,
      status: data.status,
      finalizedAt: data.finalizedAt ?? null,
      visibility: data.visibility,
      sharedAt: data.sharedAt ?? null,
      sharedBy: data.sharedBy ? toObjectId(data.sharedBy) : null,
      auditHistory: data.auditHistory ?? [],
    });

    const populated = await this.findConsultationById(created._id.toString());
    return populated ?? created;
  }

  async findConsultationById(
    consultationId: string,
    options?: { patientId?: string; sharedOnly?: boolean }
  ): Promise<IConsultationNoteDocument | null> {
    if (!Types.ObjectId.isValid(consultationId)) return null;
    const query: Record<string, unknown> = {
      _id: new Types.ObjectId(consultationId),
      deletedAt: null,
    };
    if (options?.patientId) {
      query.patientId = toObjectId(options.patientId);
    }
    if (options?.sharedOnly) {
      query.visibility = "shared_with_patient";
    }

    const q = ConsultationNoteModel.findOne(query)
      .populate("patientId", "name fullName email")
      .populate("doctorId", "name fullName email")
      .populate("doctorApplicationId", DOCTOR_APP_CARE_POPULATE);

    if (options?.sharedOnly) {
      q.select("-privateNotes -auditHistory");
    }

    return await q;
  }

  async findConsultationsForPatientShared(
    patientId: string
  ): Promise<IConsultationNoteDocument[]> {
    return await ConsultationNoteModel.find({
      patientId: toObjectId(patientId),
      visibility: "shared_with_patient",
      deletedAt: null,
    })
      .select("-privateNotes -auditHistory")
      .populate("doctorId", "name fullName")
      .populate("doctorApplicationId", DOCTOR_APP_CARE_POPULATE)
      .sort({ consultationDate: -1, createdAt: -1 });
  }

  async findConsultationsForDoctor(
    doctorId: string,
    filters?: { patientId?: string; visibility?: RecordVisibility }
  ): Promise<IConsultationNoteDocument[]> {
    const query: Record<string, unknown> = {
      doctorId: toObjectId(doctorId),
      deletedAt: null,
    };
    if (filters?.patientId) {
      query.patientId = toObjectId(filters.patientId);
    }
    if (filters?.visibility) {
      query.visibility = filters.visibility;
    }

    return await ConsultationNoteModel.find(query)
      .populate("patientId", "name fullName email")
      .populate("doctorId", "name fullName")
      .populate("doctorApplicationId", DOCTOR_APP_CARE_POPULATE)
      .sort({ consultationDate: -1, createdAt: -1 });
  }

  async updateConsultationById(
    consultationId: string,
    data: UpdateConsultationNoteRepoData
  ): Promise<IConsultationNoteDocument | null> {
    if (!Types.ObjectId.isValid(consultationId)) return null;
    const converted: Record<string, unknown> = { ...data };
    if (typeof data.appointmentId === "string") {
      converted.appointmentId = toObjectId(data.appointmentId);
    }
    if (typeof data.sharedBy === "string") {
      converted.sharedBy = toObjectId(data.sharedBy);
    }

    const update = buildUnsetAndSet(converted);
    return await ConsultationNoteModel.findOneAndUpdate(
      { _id: new Types.ObjectId(consultationId), deletedAt: null },
      update,
      { new: true, runValidators: true }
    )
      .populate("patientId", "name fullName email")
      .populate("doctorId", "name fullName")
      .populate("doctorApplicationId", DOCTOR_APP_CARE_POPULATE);
  }

  async softDeleteConsultationById(consultationId: string): Promise<boolean> {
    if (!Types.ObjectId.isValid(consultationId)) return false;
    const res = await ConsultationNoteModel.updateOne(
      { _id: new Types.ObjectId(consultationId), deletedAt: null },
      { $set: { deletedAt: new Date() } }
    );
    return res.modifiedCount > 0;
  }

  // ── Prescriptions ──────────────────────────────────────
  async createPrescription(
    data: CreatePrescriptionRepoData
  ): Promise<IPrescriptionDocument> {
    const created = await PrescriptionModel.create({
      patientId: toObjectId(data.patientId),
      doctorId: toObjectId(data.doctorId),
      doctorApplicationId: data.doctorApplicationId
        ? toObjectId(data.doctorApplicationId)
        : null,
      appointmentId: data.appointmentId ? toObjectId(data.appointmentId) : null,
      consultationNoteId: data.consultationNoteId
        ? toObjectId(data.consultationNoteId)
        : null,
      prescriptionDate: data.prescriptionDate,
      medications: data.medications,
      generalInstructions: data.generalInstructions,
      status: data.status,
      doctorVerified: data.doctorVerified,
      verifiedAt: data.verifiedAt ?? null,
      visibility: data.visibility,
      sharedAt: data.sharedAt ?? null,
      sharedBy: data.sharedBy ? toObjectId(data.sharedBy) : null,
      auditHistory: data.auditHistory ?? [],
    });

    const populated = await this.findPrescriptionById(created._id.toString());
    return populated ?? created;
  }

  async findPrescriptionById(
    prescriptionId: string,
    options?: { patientId?: string; sharedPublishedOnly?: boolean }
  ): Promise<IPrescriptionDocument | null> {
    if (!Types.ObjectId.isValid(prescriptionId)) return null;
    const query: Record<string, unknown> = {
      _id: new Types.ObjectId(prescriptionId),
      deletedAt: null,
    };
    if (options?.patientId) {
      query.patientId = toObjectId(options.patientId);
    }
    if (options?.sharedPublishedOnly) {
      query.visibility = "shared_with_patient";
      query.status = { $in: ["active", "completed", "cancelled"] };
    }

    const q = PrescriptionModel.findOne(query)
      .populate("patientId", "name fullName email")
      .populate("doctorId", "name fullName")
      .populate("doctorApplicationId", DOCTOR_APP_CARE_POPULATE);

    if (options?.sharedPublishedOnly) {
      q.select("-auditHistory");
    }

    return await q;
  }

  async findPrescriptionsForPatientShared(
    patientId: string
  ): Promise<IPrescriptionDocument[]> {
    return await PrescriptionModel.find({
      patientId: toObjectId(patientId),
      visibility: "shared_with_patient",
      status: { $in: ["active", "completed", "cancelled"] },
      deletedAt: null,
    })
      .select("-auditHistory")
      .populate("patientId", "name fullName")
      .populate("doctorId", "name fullName")
      .populate("doctorApplicationId", DOCTOR_APP_CARE_POPULATE)
      .sort({ prescriptionDate: -1, createdAt: -1 });
  }

  async findPrescriptionsForDoctor(
    doctorId: string,
    filters?: {
      patientId?: string;
      status?: PrescriptionStatus;
      visibility?: RecordVisibility;
    }
  ): Promise<IPrescriptionDocument[]> {
    const query: Record<string, unknown> = {
      doctorId: toObjectId(doctorId),
      deletedAt: null,
    };
    if (filters?.patientId) {
      query.patientId = toObjectId(filters.patientId);
    }
    if (filters?.status) {
      query.status = filters.status;
    }
    if (filters?.visibility) {
      query.visibility = filters.visibility;
    }

    return await PrescriptionModel.find(query)
      .populate("patientId", "name fullName email")
      .populate("doctorId", "name fullName")
      .populate("doctorApplicationId", DOCTOR_APP_CARE_POPULATE)
      .sort({ prescriptionDate: -1, createdAt: -1 });
  }

  async updatePrescriptionById(
    prescriptionId: string,
    data: UpdatePrescriptionRepoData
  ): Promise<IPrescriptionDocument | null> {
    if (!Types.ObjectId.isValid(prescriptionId)) return null;
    const converted: Record<string, unknown> = { ...data };
    if (typeof data.appointmentId === "string") {
      converted.appointmentId = toObjectId(data.appointmentId);
    }
    if (typeof data.consultationNoteId === "string") {
      converted.consultationNoteId = toObjectId(data.consultationNoteId);
    }
    if (typeof data.sharedBy === "string") {
      converted.sharedBy = toObjectId(data.sharedBy);
    }

    const update = buildUnsetAndSet(converted);
    return await PrescriptionModel.findOneAndUpdate(
      { _id: new Types.ObjectId(prescriptionId), deletedAt: null },
      update,
      { new: true, runValidators: true }
    )
      .populate("patientId", "name fullName email")
      .populate("doctorId", "name fullName")
      .populate("doctorApplicationId", DOCTOR_APP_CARE_POPULATE);
  }

  async setPrescriptionDocument(
    prescriptionId: string,
    file: IPrescriptionDocumentFile
  ): Promise<IPrescriptionDocument | null> {
    if (!Types.ObjectId.isValid(prescriptionId)) return null;
    return await PrescriptionModel.findOneAndUpdate(
      { _id: new Types.ObjectId(prescriptionId), deletedAt: null },
      { $set: { document: file } },
      { new: true, runValidators: true }
    )
      .populate("patientId", "name fullName email")
      .populate("doctorId", "name fullName")
      .populate("doctorApplicationId", DOCTOR_APP_CARE_POPULATE);
  }

  async softDeletePrescriptionById(prescriptionId: string): Promise<boolean> {
    if (!Types.ObjectId.isValid(prescriptionId)) return false;
    const res = await PrescriptionModel.updateOne(
      { _id: new Types.ObjectId(prescriptionId), deletedAt: null },
      { $set: { deletedAt: new Date() } }
    );
    return res.modifiedCount > 0;
  }

  // ── Follow-Up Recommendations ───────────────────────────
  async createFollowUp(
    data: CreateFollowUpRepoData
  ): Promise<IFollowUpRecommendationDocument> {
    const created = await FollowUpRecommendationModel.create({
      patientId: toObjectId(data.patientId),
      doctorId: toObjectId(data.doctorId),
      doctorApplicationId: data.doctorApplicationId
        ? toObjectId(data.doctorApplicationId)
        : null,
      appointmentId: data.appointmentId ? toObjectId(data.appointmentId) : null,
      testRecordId: data.testRecordId ? toObjectId(data.testRecordId) : null,
      consultationNoteId: data.consultationNoteId
        ? toObjectId(data.consultationNoteId)
        : null,
      scheduleItemId: data.scheduleItemId
        ? toObjectId(data.scheduleItemId)
        : null,
      title: data.title,
      description: data.description,
      recommendedDate: data.recommendedDate ?? null,
      timeframe: data.timeframe,
      status: data.status,
      visibility: data.visibility,
      sharedAt: data.sharedAt ?? null,
      sharedBy: data.sharedBy ? toObjectId(data.sharedBy) : null,
      reminder: data.reminder,
    });

    const populated = await this.findFollowUpById(created._id.toString());
    return populated ?? created;
  }

  async findFollowUpById(
    followUpId: string,
    options?: { patientId?: string; sharedOnly?: boolean }
  ): Promise<IFollowUpRecommendationDocument | null> {
    if (!Types.ObjectId.isValid(followUpId)) return null;
    const query: Record<string, unknown> = {
      _id: new Types.ObjectId(followUpId),
      deletedAt: null,
    };
    if (options?.patientId) {
      query.patientId = toObjectId(options.patientId);
    }
    if (options?.sharedOnly) {
      query.visibility = "shared_with_patient";
    }

    return await FollowUpRecommendationModel.findOne(query)
      .populate("patientId", "name fullName email")
      .populate("doctorId", "name fullName")
      .populate("doctorApplicationId", "fullName specialization clinicName")
      .populate("testRecordId", "testName");
  }

  async findFollowUpsForPatientShared(
    patientId: string
  ): Promise<IFollowUpRecommendationDocument[]> {
    return await FollowUpRecommendationModel.find({
      patientId: toObjectId(patientId),
      visibility: "shared_with_patient",
      deletedAt: null,
    })
      .populate("doctorId", "name fullName")
      .populate("doctorApplicationId", "fullName specialization clinicName")
      .populate("testRecordId", "testName")
      .sort({ recommendedDate: 1, createdAt: -1 });
  }

  async findFollowUpsForDoctor(
    doctorId: string,
    filters?: {
      patientId?: string;
      status?: FollowUpStatus;
      visibility?: RecordVisibility;
    }
  ): Promise<IFollowUpRecommendationDocument[]> {
    const query: Record<string, unknown> = {
      doctorId: toObjectId(doctorId),
      deletedAt: null,
    };
    if (filters?.patientId) {
      query.patientId = toObjectId(filters.patientId);
    }
    if (filters?.status) {
      query.status = filters.status;
    }
    if (filters?.visibility) {
      query.visibility = filters.visibility;
    }

    return await FollowUpRecommendationModel.find(query)
      .populate("patientId", "name fullName email")
      .populate("doctorId", "name fullName")
      .populate("doctorApplicationId", "fullName specialization clinicName")
      .populate("testRecordId", "testName")
      .sort({ createdAt: -1 });
  }

  async updateFollowUpById(
    followUpId: string,
    data: UpdateFollowUpRepoData
  ): Promise<IFollowUpRecommendationDocument | null> {
    if (!Types.ObjectId.isValid(followUpId)) return null;
    const converted: Record<string, unknown> = { ...data };
    if (typeof data.appointmentId === "string") {
      converted.appointmentId = toObjectId(data.appointmentId);
    }
    if (typeof data.testRecordId === "string") {
      converted.testRecordId = toObjectId(data.testRecordId);
    }
    if (typeof data.consultationNoteId === "string") {
      converted.consultationNoteId = toObjectId(data.consultationNoteId);
    }
    if (typeof data.scheduleItemId === "string") {
      converted.scheduleItemId = toObjectId(data.scheduleItemId);
    }
    if (typeof data.sharedBy === "string") {
      converted.sharedBy = toObjectId(data.sharedBy);
    }

    const update = buildUnsetAndSet(converted);
    return await FollowUpRecommendationModel.findOneAndUpdate(
      { _id: new Types.ObjectId(followUpId), deletedAt: null },
      update,
      { new: true, runValidators: true }
    )
      .populate("patientId", "name fullName email")
      .populate("doctorId", "name fullName")
      .populate("doctorApplicationId", "fullName specialization clinicName")
      .populate("testRecordId", "testName");
  }

  async softDeleteFollowUpById(followUpId: string): Promise<boolean> {
    if (!Types.ObjectId.isValid(followUpId)) return false;
    const res = await FollowUpRecommendationModel.updateOne(
      { _id: new Types.ObjectId(followUpId), deletedAt: null },
      { $set: { deletedAt: new Date() } }
    );
    return res.modifiedCount > 0;
  }
}
