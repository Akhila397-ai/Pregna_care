import { ITestRecordDocument } from "../models/testRecord.model.js";
import { AdminTestMonitorItemDTO, TestRecordDTO } from "../dtos/testRecord.dto.js";

const extractUserInfo = (
  ref: unknown
): { id: string; name?: string } => {
  if (typeof ref === "object" && ref !== null && "_id" in ref) {
    const obj = ref as { _id: unknown; name?: string; fullName?: string };
    return {
      id: String(obj._id),
      name: obj.fullName || obj.name,
    };
  }
  return { id: String(ref ?? "") };
};

export const toTestRecordDTO = (doc: ITestRecordDocument): TestRecordDTO => {
  const patient = extractUserInfo(doc.patientId);
  const doctor = extractUserInfo(doc.doctorId);

  return {
    id: doc._id.toString(),
    patientId: patient.id,
    patientName: patient.name,
    doctorId: doctor.id,
    doctorName: doctor.name,
    appointmentId: doc.appointmentId ? doc.appointmentId.toString() : undefined,
    scheduleItemId: doc.scheduleItemId ? doc.scheduleItemId.toString() : undefined,
    testName: doc.testName,
    testType: doc.testType,
    testDate: doc.testDate.toISOString().slice(0, 10),
    testTime: doc.testTime,
    hospitalName: doc.hospitalName,
    description: doc.description,
    instructions: doc.instructions,
    resultsSummary: doc.resultsSummary,
    status: doc.status,
    hasResults: Boolean(doc.resultsSummary && doc.resultsSummary.trim().length > 0),
    hasReport: Boolean(doc.report && doc.report.fileKey),
    report: doc.report
      ? {
          fileName: doc.report.fileName,
          originalFileName: doc.report.originalFileName,
          mimeType: doc.report.mimeType,
          fileSize: doc.report.fileSize,
          uploadedAt: new Date(doc.report.uploadedAt).toISOString(),
        }
      : null,
    reminder: {
      enabled: doc.reminder?.enabled ?? false,
      reminderTime: doc.reminder?.reminderTime,
    },
    notes: doc.notes,
    source: "doctor",
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
};

// Privacy-safe admin monitoring projection (excludes clinical results, notes, instructions, and report keys)
export const toAdminTestMonitorItemDTO = (
  doc: ITestRecordDocument
): AdminTestMonitorItemDTO => ({
  id: doc._id.toString(),
  testType: doc.testType,
  testDate: doc.testDate.toISOString().slice(0, 10),
  hospitalName: doc.hospitalName,
  status: doc.status,
  hasReport: Boolean(doc.report && doc.report.fileKey),
  hasResults: Boolean(doc.resultsSummary && doc.resultsSummary.trim().length > 0),
  createdAt: doc.createdAt.toISOString(),
});
