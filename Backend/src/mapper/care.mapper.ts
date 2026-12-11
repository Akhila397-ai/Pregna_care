import { IConsultationNoteDocument } from "../models/consultationNote.model.js";
import { IFollowUpRecommendationDocument } from "../models/followUpRecommendation.model.js";
import { IPrescriptionDocument } from "../models/prescription.model.js";
import {
  ConsultationNoteDTO,
  FollowUpRecommendationDTO,
  PrescriptionDTO,
} from "../dtos/care.dto.js";

const extractObjectId = (ref: unknown): string | undefined => {
  if (!ref) return undefined;
  if (typeof ref === "object" && ref !== null && "_id" in ref) {
    return String((ref as { _id: unknown })._id);
  }
  return String(ref);
};

interface PopulatedUserRef {
  _id?: unknown;
  name?: string;
  fullName?: string;
}

interface PopulatedDocAppRef {
  _id?: unknown;
  fullName?: string;
  specialization?: string;
  clinicName?: string;
}

const resolveNames = (doc: {
  patientId?: unknown;
  doctorId?: unknown;
  doctorApplicationId?: unknown;
}) => {
  const patientRef =
    typeof doc.patientId === "object" && doc.patientId !== null
      ? (doc.patientId as PopulatedUserRef)
      : null;
  const doctorRef =
    typeof doc.doctorId === "object" && doc.doctorId !== null
      ? (doc.doctorId as PopulatedUserRef)
      : null;
  const doctorAppRef =
    typeof doc.doctorApplicationId === "object" &&
    doc.doctorApplicationId !== null
      ? (doc.doctorApplicationId as PopulatedDocAppRef)
      : null;

  return {
    patientId: extractObjectId(doc.patientId) ?? "",
    patientName: patientRef?.fullName || patientRef?.name,
    doctorId: extractObjectId(doc.doctorId) ?? "",
    doctorName: doctorAppRef?.fullName || doctorRef?.name,
    doctorSpecialization: doctorAppRef?.specialization,
    doctorClinicName: doctorAppRef?.clinicName,
  };
};

export const toConsultationNoteDTO = (
  doc: IConsultationNoteDocument,
  options?: { includePrivateNotes?: boolean }
): ConsultationNoteDTO => {
  const names = resolveNames(doc);
  const dto: ConsultationNoteDTO = {
    id: doc._id.toString(),
    ...names,
    appointmentId: extractObjectId(doc.appointmentId),
    consultationDate: doc.consultationDate.toISOString(),
    summary: doc.summary,
    symptomsOrConcerns: doc.symptomsOrConcerns,
    diagnosis: doc.diagnosis,
    treatmentPlan: doc.treatmentPlan,
    recommendations: doc.recommendations,
    patientInstructions: doc.patientInstructions,
    visibility: doc.visibility,
    sharedAt: doc.sharedAt ? doc.sharedAt.toISOString() : undefined,
    sharedBy: extractObjectId(doc.sharedBy),
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };

  if (options?.includePrivateNotes) {
    dto.privateNotes = doc.privateNotes;
  }

  return dto;
};

export const toPrescriptionDTO = (
  doc: IPrescriptionDocument
): PrescriptionDTO => {
  const names = resolveNames(doc);
  return {
    id: doc._id.toString(),
    ...names,
    appointmentId: extractObjectId(doc.appointmentId),
    consultationNoteId: extractObjectId(doc.consultationNoteId),
    prescriptionDate: doc.prescriptionDate.toISOString(),
    medications: (doc.medications ?? []).map((item) => ({
      medicationName: item.medicationName,
      dosage: item.dosage,
      frequency: item.frequency,
      duration: item.duration,
      instructions: item.instructions,
    })),
    generalInstructions: doc.generalInstructions,
    status: doc.status,
    visibility: doc.visibility,
    sharedAt: doc.sharedAt ? doc.sharedAt.toISOString() : undefined,
    sharedBy: extractObjectId(doc.sharedBy),
    document: doc.document
      ? {
          originalFileName: doc.document.originalFileName,
          mimeType: doc.document.mimeType,
          fileSize: doc.document.fileSize,
          uploadedAt: doc.document.uploadedAt.toISOString(),
        }
      : null,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
};

export const toFollowUpRecommendationDTO = (
  doc: IFollowUpRecommendationDocument
): FollowUpRecommendationDTO => {
  const names = resolveNames(doc);
  const testRef =
    typeof doc.testRecordId === "object" && doc.testRecordId !== null
      ? (doc.testRecordId as { _id?: unknown; testName?: string })
      : null;

  return {
    id: doc._id.toString(),
    ...names,
    appointmentId: extractObjectId(doc.appointmentId),
    testRecordId: extractObjectId(doc.testRecordId),
    testName: testRef?.testName,
    consultationNoteId: extractObjectId(doc.consultationNoteId),
    scheduleItemId: extractObjectId(doc.scheduleItemId),
    title: doc.title,
    description: doc.description,
    recommendedDate: doc.recommendedDate
      ? doc.recommendedDate.toISOString()
      : undefined,
    timeframe: doc.timeframe,
    status: doc.status,
    visibility: doc.visibility,
    sharedAt: doc.sharedAt ? doc.sharedAt.toISOString() : undefined,
    sharedBy: extractObjectId(doc.sharedBy),
    reminder: {
      enabled: Boolean(doc.reminder?.enabled),
      reminderTime: doc.reminder?.reminderTime,
    },
    completedAt: doc.completedAt ? doc.completedAt.toISOString() : undefined,
    cancelledAt: doc.cancelledAt ? doc.cancelledAt.toISOString() : undefined,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
};
