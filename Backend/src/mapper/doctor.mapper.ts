import { DoctorApplicationDocument, DoctorApplicationWithUser } from "../types/doctor.js";
import { DoctorApplicationDTO, DoctorDashboardDTO, DoctorStatusResponseDTO, VerifiedDoctorDTO } from "../dtos/doctor.dto.js";


type PresignedUrls = {
  profileImage?:  string;
  degreeCertificateUrl?: string;
  registrationCertificateUrl?: string;
  governmentIdUrl?:  string;
}
export const toDoctorApplicationDTO = (
    app:DoctorApplicationDocument,
    presignedUrls: PresignedUrls
  = {}
): DoctorApplicationDTO => ({
    id: app._id.toString(),
    userId: app.userId.toString(),
    fullName: app.fullName,
    specialization: app.specialization,
    qualification: app.qualification,
    experience: app.experience,
    registrationNumber: app.registrationNumber,
    consultationFee: app.consultationFee,
    clinicName: app.clinicName,
    clinicAddress: app.clinicAddress,
    bio: app.bio,
    profileImage:
      presignedUrls.profileImage ||
      (app.profileImage?.startsWith('http') ? app.profileImage : ''),
    availability: app.availability,
    degreeCertificateUrl:       presignedUrls.degreeCertificateUrl,
    registrationCertificateUrl: presignedUrls.registrationCertificateUrl,
    governmentIdUrl:            presignedUrls.governmentIdUrl,
    status: app.status,
    verificationRemarks:  app.verificationRemarks,
    verifiedBy:           app.verifiedBy?.toString(),
    verifiedAt:           app.verifiedAt,
    createdAt: app.createdAt,
})

export const toDoctorDashboardDTO = (
  { application, user }: DoctorApplicationWithUser,
  presignedUrls: PresignedUrls = {}
): DoctorDashboardDTO => ({
  application: toDoctorApplicationDTO(application, presignedUrls),
  name:        user.name,
  email:       user.email,
  phone:       user.phone,
  imageUrl:    user.imageUrl,
});

export const toDoctorStatusDTO = (
  { application, user }: DoctorApplicationWithUser,
  presignedUrls: PresignedUrls = {}
): DoctorStatusResponseDTO => ({
  status:          application.status,
  application:     toDoctorApplicationDTO(application,presignedUrls),
  name: user.name,
  verificationRemarks: application.verificationRemarks,
});

export const toVerifiedDoctorDTO = (
  { application, user }: DoctorApplicationWithUser,
  profileImageUrl?: string
): VerifiedDoctorDTO => ({
  id: application._id.toString(),
  userId: user._id.toString(),
  name: user.name || application.fullName,
  fullName: application.fullName,
  specialization: application.specialization,
  qualification: application.qualification,
  experience: application.experience,
  registrationNumber: application.registrationNumber,
  consultationFee: application.consultationFee,
  clinicName: application.clinicName,
  clinicAddress: application.clinicAddress,
  bio: application.bio,
  profileImage:
    profileImageUrl ||
    (application.profileImage?.startsWith('http') ? application.profileImage : undefined),
  availability: application.availability,
  isVerified: true,
  phone: user.phone,
});

export const toAppointmentDTO = (
  doc: any,
  options?: { forPatient?: boolean }
): any => {
  const patientDoc = doc.patientId && typeof doc.patientId === 'object' && doc.patientId._id ? doc.patientId : null;
  const patient = patientDoc ? {
    id: patientDoc._id.toString(),
    name: patientDoc.name || patientDoc.fullName,
    email: patientDoc.email,
    phone: patientDoc.phone,
    fullName: patientDoc.fullName,
    onboardingType: patientDoc.onboardingType,
    lmpDate: patientDoc.lmpDate,
  } : undefined;

  let patientPregnancyWeek: number | undefined;
  let patientTrimester: number | undefined;
  if (patientDoc?.lmpDate) {
    const lmpTime = new Date(patientDoc.lmpDate).getTime();
    const now = new Date().getTime();
    const diffDays = Math.max(0, Math.floor((now - lmpTime) / (1000 * 60 * 60 * 24)));
    patientPregnancyWeek = Math.floor(diffDays / 7);
    patientTrimester = patientPregnancyWeek < 13 ? 1 : patientPregnancyWeek < 28 ? 2 : 3;
  }

  const docApp = doc.doctorApplicationId && typeof doc.doctorApplicationId === 'object' ? doc.doctorApplicationId : null;
  const docUser = doc.doctorId && typeof doc.doctorId === 'object' ? doc.doctorId : null;

  const doctor: VerifiedDoctorDTO | undefined = docApp ? {
    id: docApp._id ? docApp._id.toString() : '',
    userId: docUser?._id ? docUser._id.toString() : (doc.doctorId ? doc.doctorId.toString() : ''),
    name: docUser?.name || docApp.fullName,
    fullName: docApp.fullName,
    specialization: docApp.specialization,
    qualification: docApp.qualification || '',
    experience: docApp.experience || 0,
    registrationNumber: docApp.registrationNumber || '',
    consultationFee: docApp.consultationFee || 0,
    clinicName: docApp.clinicName,
    clinicAddress: docApp.clinicAddress || '',
    profileImage: docApp.profileImage,
    availability: docApp.availability,
    isVerified: true,
    phone: docUser?.phone,
  } : undefined;

  const hidePrivateConsultationNotes =
    options?.forPatient && doc.consultationVisibility === 'private';
  const hidePrivatePrescription =
    options?.forPatient && doc.prescriptionVisibility === 'private';

  return {
    id: doc._id.toString(),
    patientId: doc.patientId?._id ? doc.patientId._id.toString() : (doc.patientId?.toString() || ''),
    doctorId: doc.doctorId?._id ? doc.doctorId._id.toString() : (doc.doctorId?.toString() || ''),
    doctorApplicationId: doc.doctorApplicationId?._id ? doc.doctorApplicationId._id.toString() : (doc.doctorApplicationId?.toString() || ''),
    primaryDoctorRelationshipId: doc.primaryDoctorRelationshipId
      ? (doc.primaryDoctorRelationshipId._id
          ? doc.primaryDoctorRelationshipId._id.toString()
          : doc.primaryDoctorRelationshipId.toString())
      : undefined,
    appointmentDate: doc.appointmentDate,
    timeSlot: doc.timeSlot,
    appointmentType: doc.appointmentType ?? 'consultation',
    consultationMode: doc.consultationMode ?? 'in_person',
    status: doc.status,
    initiatedBy: doc.initiatedBy ?? 'patient',
    reason: doc.reason,
    followUpInstructions: doc.followUpInstructions,
    recommendedTestsOrReports: doc.recommendedTestsOrReports,
    additionalNotes: options?.forPatient ? undefined : doc.additionalNotes,
    recommendedNextVisitDate: doc.recommendedNextVisitDate ?? null,
    consultationNotes: hidePrivateConsultationNotes ? undefined : doc.consultationNotes,
    consultationVisibility: doc.consultationVisibility,
    prescription: hidePrivatePrescription ? undefined : doc.prescription,
    prescriptionVisibility: doc.prescriptionVisibility,
    respondedAt: doc.respondedAt ?? null,
    rejectionReason: doc.rejectionReason,
    rescheduledAt: doc.rescheduledAt ?? null,
    rescheduleHistory: Array.isArray(doc.rescheduleHistory) ? doc.rescheduleHistory : [],
    completedAt: doc.completedAt,
    cancelledAt: doc.cancelledAt,
    cancelledBy: doc.cancelledBy,
    cancelReason: doc.cancelReason,
    createdAt: doc.createdAt,
    patientName: patient?.name || patient?.fullName || 'Patient',
    patientEmail: patient?.email,
    patientPhone: patient?.phone,
    patientOnboardingType: patient?.onboardingType,
    patientPregnancyWeek,
    patientTrimester,
    doctorName: doctor?.fullName || doctor?.name,
    doctorSpecialization: doctor?.specialization,
    doctorClinicName: doctor?.clinicName,
    doctorClinicAddress: doctor?.clinicAddress,
    doctorProfileImage: doctor?.profileImage,
    patient,
    doctor,
  };
};

export const toPrimaryDoctorRelationshipDTO = (doc: any): any => {
  const patientDoc = doc.patientId && typeof doc.patientId === 'object' && doc.patientId._id ? doc.patientId : null;
  const sharePregnancyDetails = doc.sharePregnancyDetails !== false;
  const shareMedicalRecordsConsent = doc.shareMedicalRecordsConsent === true;
  const isActiveRelationship = doc.status === 'active';

  const patient = patientDoc ? {
    id: patientDoc._id.toString(),
    name: patientDoc.name || patientDoc.fullName,
    email: patientDoc.email,
    phone: isActiveRelationship ? patientDoc.phone : undefined,
    fullName: patientDoc.fullName,
    onboardingType: patientDoc.onboardingType,
    lmpDate: sharePregnancyDetails ? patientDoc.lmpDate : undefined,
  } : undefined;

  let patientPregnancyWeek: number | undefined;
  let patientPregnancyDay: number | undefined;
  let patientTrimester: number | undefined;
  let patientEdd: Date | undefined;

  if (sharePregnancyDetails && patientDoc?.lmpDate) {
    const lmpDateObj = new Date(patientDoc.lmpDate);
    if (!Number.isNaN(lmpDateObj.getTime())) {
      const lmpUtc = Date.UTC(
        lmpDateObj.getUTCFullYear(),
        lmpDateObj.getUTCMonth(),
        lmpDateObj.getUTCDate()
      );
      const now = new Date();
      const todayUtc = Date.UTC(
        now.getUTCFullYear(),
        now.getUTCMonth(),
        now.getUTCDate()
      );
      const totalDays = Math.max(0, Math.floor((todayUtc - lmpUtc) / (1000 * 60 * 60 * 24)));
      patientPregnancyWeek = Math.floor(totalDays / 7);
      patientPregnancyDay = totalDays % 7;
      patientTrimester = patientPregnancyWeek < 13 ? 1 : patientPregnancyWeek < 28 ? 2 : 3;
      patientEdd = new Date(lmpUtc + 280 * 24 * 60 * 60 * 1000);
    }
  }

  const docApp = doc.doctorApplicationId && typeof doc.doctorApplicationId === 'object' ? doc.doctorApplicationId : null;
  const docUser = doc.doctorId && typeof doc.doctorId === 'object' ? doc.doctorId : null;

  const doctor: VerifiedDoctorDTO | undefined = docApp ? {
    id: docApp._id ? docApp._id.toString() : '',
    userId: docUser?._id ? docUser._id.toString() : (doc.doctorId ? doc.doctorId.toString() : ''),
    name: docUser?.name || docApp.fullName,
    fullName: docApp.fullName,
    specialization: docApp.specialization,
    qualification: docApp.qualification || '',
    experience: docApp.experience || 0,
    registrationNumber: docApp.registrationNumber || '',
    consultationFee: docApp.consultationFee || 0,
    clinicName: docApp.clinicName,
    clinicAddress: docApp.clinicAddress || '',
    profileImage: docApp.profileImage,
    availability: docApp.availability,
    isVerified: true,
    phone: isActiveRelationship ? docUser?.phone : undefined,
  } : undefined;

  return {
    id: doc._id.toString(),
    patientId: doc.patientId?._id ? doc.patientId._id.toString() : (doc.patientId?.toString() || ''),
    doctorId: doc.doctorId?._id ? doc.doctorId._id.toString() : (doc.doctorId?.toString() || ''),
    status: doc.status,
    requestedAt: doc.requestedAt,
    respondedAt: doc.respondedAt,
    endedAt: doc.endedAt,
    rejectionReason: doc.rejectionReason,
    sharePregnancyDetails,
    shareMedicalRecordsConsent,
    history: doc.history,
    patientName: patient?.name || patient?.fullName || 'Patient',
    patientEmail: patient?.email,
    patientPhone: isActiveRelationship ? patient?.phone : undefined,
    patientOnboardingType: patient?.onboardingType,
    patientPregnancyWeek,
    patientPregnancyDay,
    patientTrimester,
    patientEdd,
    doctorName: doctor?.fullName || doctor?.name,
    doctorSpecialization: doctor?.specialization,
    doctorQualification: doctor?.qualification,
    doctorClinicName: doctor?.clinicName,
    doctorClinicAddress: doctor?.clinicAddress,
    doctorProfileImage: doctor?.profileImage,
    patient,
    doctor,
  };
};

import type { DoctorReportDTO } from "../dtos/doctor.dto.js";
import type { IDoctorReportDocument } from "../models/doctorReport.model.js";

interface PopulatedUserRef {
  _id?: unknown;
  name?: string;
  fullName?: string;
  email?: string;
}

interface PopulatedAppointmentRef {
  _id?: unknown;
  appointmentDate?: Date | string;
  timeSlot?: string;
  status?: string;
}

const isPopulatedObject = (val: unknown): val is Record<string, unknown> =>
  typeof val === 'object' && val !== null && '_id' in val;

export const toDoctorReportDTO = (
  doc: IDoctorReportDocument | (Record<string, unknown> & { _id: unknown })
): DoctorReportDTO => {
  const patientRef = isPopulatedObject(doc.patientId)
    ? (doc.patientId as PopulatedUserRef)
    : null;
  const doctorRef = isPopulatedObject(doc.doctorId)
    ? (doc.doctorId as PopulatedUserRef)
    : null;
  const appointmentRef = isPopulatedObject(doc.appointmentId)
    ? (doc.appointmentId as PopulatedAppointmentRef)
    : null;

  const rawAppointmentDate = appointmentRef?.appointmentDate;
  const formattedAppointmentDate = rawAppointmentDate
    ? new Date(rawAppointmentDate).toISOString().slice(0, 10)
    : undefined;

  return {
    id: String(doc._id),
    patientId: patientRef ? String(patientRef._id) : String(doc.patientId ?? ''),
    doctorId: doctorRef ? String(doctorRef._id) : String(doc.doctorId ?? ''),
    appointmentId: appointmentRef
      ? String(appointmentRef._id)
      : doc.appointmentId
        ? String(doc.appointmentId)
        : undefined,
    reason: String(doc.reason ?? ''),
    description: String(doc.description ?? ''),
    status: doc.status as DoctorReportDTO['status'],
    adminRemarks: typeof doc.adminRemarks === 'string' ? doc.adminRemarks : undefined,
    patientName: patientRef?.fullName || patientRef?.name,
    patientEmail: patientRef?.email,
    doctorName: doctorRef?.fullName || doctorRef?.name,
    doctorEmail: doctorRef?.email,
    appointmentDate: formattedAppointmentDate,
    appointmentTimeSlot: appointmentRef?.timeSlot,
    appointmentStatus: appointmentRef?.status,
    resolvedAt: doc.resolvedAt ? new Date(doc.resolvedAt as Date | string) : undefined,
    resolvedBy: doc.resolvedBy ? String(doc.resolvedBy) : undefined,
    createdAt: new Date(doc.createdAt as Date | string),
    updatedAt: doc.updatedAt ? new Date(doc.updatedAt as Date | string) : undefined,
  };
};





