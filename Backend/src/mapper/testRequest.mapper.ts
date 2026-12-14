import {
  ITestRequestDocument,
  ITestRequestReviewData,
  ITestRequestReviewHistoryEntry,
} from "../models/testRequest.model.js";
import {
  TestRequestDTO,
  TestRequestReviewDTO,
  TestRequestReviewHistoryItemDTO,
} from "../dtos/testRequest.dto.js";

const extractUserInfo = (ref: unknown): { id: string; name?: string } => {
  if (typeof ref === "object" && ref !== null && "_id" in ref) {
    const obj = ref as { _id: unknown; name?: string; fullName?: string };
    return {
      id: String(obj._id),
      name: obj.fullName || obj.name,
    };
  }
  return { id: String(ref ?? "") };
};

const mapSubmittedReport = (
  rep: NonNullable<ITestRequestDocument["submittedReport"]>,
  fallbackRecordId?: string
) => ({
  medicalRecordId: rep.medicalRecordId
    ? rep.medicalRecordId.toString()
    : fallbackRecordId,
  fileName: rep.fileName,
  originalFileName: rep.originalFileName,
  mimeType: rep.mimeType,
  fileSize: rep.fileSize,
  reportDate: new Date(rep.reportDate).toISOString().slice(0, 10),
  uploadedAt: new Date(rep.uploadedAt).toISOString(),
  patientNotes: rep.patientNotes,
});

const mapReviewEntry = (
  entry: ITestRequestReviewData,
  forPatient: boolean
): TestRequestReviewDTO => {
  const reviewer = extractUserInfo(entry.reviewedBy);
  const reviewedAt = new Date(entry.reviewedAt).toISOString();
  const sharedAt = entry.sharedAt ? new Date(entry.sharedAt).toISOString() : null;

  if (forPatient && !entry.sharedWithPatient) {
    return {
      reviewStatus: entry.reviewStatus,
      additionalInfoMessage:
        entry.reviewStatus === "additional_info_required"
          ? entry.additionalInfoMessage
          : undefined,
      additionalTestsRequired: false,
      followUpRecommended: false,
      sharedWithPatient: false,
      sharedAt: null,
      reviewedBy: reviewer.id,
      reviewedAt,
    };
  }

  return {
    reviewStatus: entry.reviewStatus,
    clinicalObservations: entry.clinicalObservations,
    findings: entry.findings,
    recommendations: entry.recommendations,
    additionalInstructions: entry.additionalInstructions,
    additionalInfoMessage: entry.additionalInfoMessage,
    additionalTestsRequired: Boolean(entry.additionalTestsRequired),
    followUpRecommended: Boolean(entry.followUpRecommended),
    sharedWithPatient: Boolean(entry.sharedWithPatient),
    sharedAt,
    reviewedBy: reviewer.id,
    reviewedAt,
  };
};

const mapReviewHistory = (
  history: ITestRequestReviewHistoryEntry[] | undefined,
  forPatient: boolean
): TestRequestReviewHistoryItemDTO[] => {
  if (!Array.isArray(history) || history.length === 0) return [];
  const filtered = forPatient
    ? history.filter(
        (h) => h.sharedWithPatient || h.reviewStatus === "additional_info_required"
      )
    : history;
  return filtered.map((entry) => ({
    ...mapReviewEntry(entry, forPatient),
    medicalRecordIds: Array.isArray(entry.medicalRecordIds)
      ? entry.medicalRecordIds.map((id) => id.toString())
      : undefined,
  }));
};

export const toTestRequestDTO = (
  doc: ITestRequestDocument,
  options?: { forPatient?: boolean }
): TestRequestDTO => {
  const forPatient = Boolean(options?.forPatient);
  const patient = extractUserInfo(doc.patientId);
  const doctor = extractUserInfo(doc.doctorId);
  const primaryRecordId = doc.medicalRecordId
    ? doc.medicalRecordId.toString()
    : undefined;
  const normalizedReports =
    doc.submittedReports && doc.submittedReports.length > 0
      ? doc.submittedReports.map((rep) => mapSubmittedReport(rep, primaryRecordId))
      : doc.submittedReport
        ? [mapSubmittedReport(doc.submittedReport, primaryRecordId)]
        : [];
  const normalizedRecordIds =
    doc.medicalRecordIds && doc.medicalRecordIds.length > 0
      ? doc.medicalRecordIds.map((id) => id.toString())
      : primaryRecordId
        ? [primaryRecordId]
        : [];

  return {
    id: doc._id.toString(),
    patientId: patient.id,
    patientName: patient.name,
    doctorId: doctor.id,
    doctorName: doctor.name,
    primaryDoctorRelationshipId: doc.primaryDoctorRelationshipId.toString(),
    createdBy: doc.createdBy.toString(),
    orderGroupId: doc.orderGroupId,
    testName: doc.testName,
    category: doc.category,
    priority: doc.priority,
    fastingRequired: Boolean(doc.fastingRequired),
    instructions: doc.instructions,
    requestedDate: doc.requestedDate.toISOString().slice(0, 10),
    dueDate: doc.dueDate ? doc.dueDate.toISOString().slice(0, 10) : null,
    notes: doc.notes,
    status: doc.status,
    medicalRecordId: primaryRecordId,
    medicalRecordIds: normalizedRecordIds,
    submittedReport: normalizedReports[0] ?? null,
    submittedReports: normalizedReports,
    review: doc.review ? mapReviewEntry(doc.review, forPatient) : null,
    reviewHistory: mapReviewHistory(doc.reviewHistory, forPatient),
    cancelReason: doc.cancelReason,
    cancelledAt: doc.cancelledAt ? doc.cancelledAt.toISOString() : null,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
};
