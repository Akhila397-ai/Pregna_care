import { Router } from "express";
import { container } from "../container/index.js";
import { TYPES } from "../container/types.js";
import { IDoctorController } from "../controllers/doctor/interface/IDoctor.controller.js";
import { authenticate, authorizeRoles, isDoctor, isUser } from "../middleware/auth.middleware.js";
import { validateBody, validateParams } from "../middleware/validate.middleware.js";
import { ROUTES } from "../constants/routes.js";
import {
  doctorDocumentUpload,
  doctorProfileImageUpload,
  handleMulterError,
} from "../middleware/upload.middleware.js";
import {
  appointmentIdParamSchema,
  bookAppointmentSchema,
  requestAppointmentSchema,
  doctorScheduleAppointmentSchema,
  respondAppointmentRequestSchema,
  rescheduleAppointmentSchema,
  completeAppointmentSchema,
  cancelAppointmentSchema,
  patientIdParamSchema,
  primaryRequestIdParamSchema,
  respondPrimaryDoctorRequestSchema,
  submitDoctorReportSchema,
  doctorDocumentTypeParamSchema,
} from "../validators/doctor.validator.js";

const router = Router();

const doctorController = container.get<IDoctorController>(TYPES.DoctorController);

router.post(
  ROUTES.DOCTOR.APPLY,
  isUser,
  doctorDocumentUpload,
  handleMulterError,
  doctorController.apply
);
router.patch(
  ROUTES.DOCTOR.RESUBMIT_DOCUMENTS,
  isUser,
  doctorDocumentUpload,
  handleMulterError,
  doctorController.resubmitDocuments
);
router.get(ROUTES.DOCTOR.MY_STATUS, authenticate, doctorController.getMyStatus);
router.get(
  ROUTES.DOCTOR.MY_DOCUMENT_FILE,
  authenticate,
  validateParams(doctorDocumentTypeParamSchema),
  doctorController.getMyDocumentFile
);
router.get(ROUTES.DOCTOR.MY_DASHBOARD, isDoctor, doctorController.getMyDashboard);
router.patch(
  ROUTES.DOCTOR.MY_PROFILE,
  isDoctor,
  doctorProfileImageUpload,
  handleMulterError,
  doctorController.updateMyProfile
);
router.get(ROUTES.DOCTOR.VERIFIED_DOCTORS, authenticate, doctorController.getVerifiedDoctors);

// ── Appointments (Free healthcare core — no subscription gate) ──
router.post(
  ROUTES.DOCTOR.BOOK_APPOINTMENT,
  isUser,
  validateBody(bookAppointmentSchema),
  doctorController.bookAppointment
);
router.post(
  ROUTES.DOCTOR.REQUEST_APPOINTMENT,
  isUser,
  validateBody(requestAppointmentSchema),
  doctorController.requestAppointment
);
router.post(
  ROUTES.DOCTOR.DOCTOR_SCHEDULE_APPOINTMENT,
  isDoctor,
  validateBody(doctorScheduleAppointmentSchema),
  doctorController.scheduleDoctorAppointment
);
router.get(
  ROUTES.DOCTOR.PATIENT_APPOINTMENTS,
  isUser,
  doctorController.getPatientAppointments
);
router.get(
  ROUTES.DOCTOR.DOCTOR_APPOINTMENTS,
  isDoctor,
  doctorController.getDoctorAppointments
);
router.patch(
  ROUTES.DOCTOR.RESPOND_APPOINTMENT,
  isDoctor,
  validateParams(appointmentIdParamSchema),
  validateBody(respondAppointmentRequestSchema),
  doctorController.respondToAppointmentRequest
);
router.patch(
  ROUTES.DOCTOR.RESCHEDULE_APPOINTMENT,
  authenticate,
  authorizeRoles("user", "doctor"),
  validateParams(appointmentIdParamSchema),
  validateBody(rescheduleAppointmentSchema),
  doctorController.rescheduleAppointment
);
router.patch(
  ROUTES.DOCTOR.COMPLETE_APPOINTMENT,
  isDoctor,
  validateParams(appointmentIdParamSchema),
  validateBody(completeAppointmentSchema),
  doctorController.completeAppointment
);
router.patch(
  ROUTES.DOCTOR.CANCEL_APPOINTMENT,
  authenticate,
  authorizeRoles("user", "doctor"),
  validateParams(appointmentIdParamSchema),
  validateBody(cancelAppointmentSchema),
  doctorController.cancelAppointment
);

// ── Primary Doctor Requests (Doctor Side) ──
router.get(
  ROUTES.DOCTOR.PRIMARY_REQUESTS,
  isDoctor,
  doctorController.getDoctorPrimaryRequests
);
router.post(
  ROUTES.DOCTOR.RESPOND_PRIMARY_REQUEST,
  isDoctor,
  validateParams(primaryRequestIdParamSchema),
  validateBody(respondPrimaryDoctorRequestSchema),
  doctorController.respondToPrimaryRequest
);

// ── Patient-Wise Doctor Dashboard ───────────
router.get(
  ROUTES.DOCTOR.MY_PATIENTS,
  isDoctor,
  doctorController.getMyPrimaryPatients
);
router.get(
  ROUTES.DOCTOR.PATIENT_OVERVIEW,
  isDoctor,
  validateParams(patientIdParamSchema),
  doctorController.getMyPatientOverview
);
router.get(
  ROUTES.DOCTOR.MY_PATIENT_APPOINTMENTS,
  isDoctor,
  validateParams(patientIdParamSchema),
  doctorController.getMyPatientAppointments
);
router.get(
  ROUTES.DOCTOR.PATIENT_MEDICAL_RECORDS,
  isDoctor,
  validateParams(patientIdParamSchema),
  doctorController.getMyPatientMedicalRecords
);
router.get(
  ROUTES.DOCTOR.PATIENT_CONSULTATIONS,
  isDoctor,
  validateParams(patientIdParamSchema),
  doctorController.getMyPatientConsultations
);
router.get(
  ROUTES.DOCTOR.PATIENT_CARE_TIMELINE,
  isDoctor,
  validateParams(patientIdParamSchema),
  doctorController.getMyPatientCareTimeline
);

// ── Reporting ──────────────────────────────
router.post(
  ROUTES.DOCTOR.SUBMIT_REPORT,
  authenticate,
  validateBody(submitDoctorReportSchema),
  doctorController.submitDoctorReport
);

export default router;