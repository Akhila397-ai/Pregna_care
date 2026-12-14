import { Router } from "express";

import { container } from "../container/index.js";
import { TYPES } from "../container/types.js";
import { ROUTES } from "../constants/routes.js";
import { isDoctor } from "../middleware/auth.middleware.js";
import {
  validateBody,
  validateParams,
  validateQuery,
} from "../middleware/validate.middleware.js";
import {
  handleMedicalRecordMulterError,
  medicalRecordUpload,
} from "../middleware/upload.middleware.js";
import type { ICareController } from "../controllers/care/interface/ICare.controller.js";
import {
  careTimelineQuerySchema,
  consultationIdParamSchema,
  createConsultationNoteSchema,
  createFollowUpSchema,
  createPrescriptionSchema,
  discontinuePrescriptionSchema,
  followUpIdParamSchema,
  prescriptionIdParamSchema,
  timelinePatientIdParamSchema,
  updateConsultationNoteSchema,
  updateFollowUpSchema,
  updatePrescriptionSchema,
} from "../validators/care.validator.js";

const router = Router();
const careController = container.get<ICareController>(TYPES.CareController);

// Unified Patient Care Timeline (Doctor Side)
router.get(
  ROUTES.DOCTOR_CARE.PATIENT_TIMELINE,
  isDoctor,
  validateParams(timelinePatientIdParamSchema),
  validateQuery(careTimelineQuerySchema),
  careController.getDoctorPatientCareTimeline
);

// Consultation Notes
router.get(
  ROUTES.DOCTOR_CARE.CONSULTATIONS,
  isDoctor,
  careController.getDoctorConsultations
);
router.post(
  ROUTES.DOCTOR_CARE.CONSULTATIONS,
  isDoctor,
  validateBody(createConsultationNoteSchema),
  careController.createConsultationNote
);
router.patch(
  ROUTES.DOCTOR_CARE.CONSULTATION_ITEM,
  isDoctor,
  validateParams(consultationIdParamSchema),
  validateBody(updateConsultationNoteSchema),
  careController.updateConsultationNote
);
router.patch(
  ROUTES.DOCTOR_CARE.CONSULTATION_SHARE,
  isDoctor,
  validateParams(consultationIdParamSchema),
  careController.shareConsultationNote
);
router.delete(
  ROUTES.DOCTOR_CARE.CONSULTATION_ITEM,
  isDoctor,
  validateParams(consultationIdParamSchema),
  careController.deleteConsultationNote
);

// Prescriptions
router.get(
  ROUTES.DOCTOR_CARE.PRESCRIPTIONS,
  isDoctor,
  careController.getDoctorPrescriptions
);
router.post(
  ROUTES.DOCTOR_CARE.PRESCRIPTIONS,
  isDoctor,
  validateBody(createPrescriptionSchema),
  careController.createPrescription
);
router.patch(
  ROUTES.DOCTOR_CARE.PRESCRIPTION_ITEM,
  isDoctor,
  validateParams(prescriptionIdParamSchema),
  validateBody(updatePrescriptionSchema),
  careController.updatePrescription
);
router.patch(
  ROUTES.DOCTOR_CARE.PRESCRIPTION_SHARE,
  isDoctor,
  validateParams(prescriptionIdParamSchema),
  careController.sharePrescription
);
router.patch(
  ROUTES.DOCTOR_CARE.PRESCRIPTION_DISCONTINUE,
  isDoctor,
  validateParams(prescriptionIdParamSchema),
  validateBody(discontinuePrescriptionSchema),
  careController.discontinuePrescription
);
router.post(
  ROUTES.DOCTOR_CARE.PRESCRIPTION_DOCUMENT,
  isDoctor,
  validateParams(prescriptionIdParamSchema),
  medicalRecordUpload,
  handleMedicalRecordMulterError,
  careController.uploadPrescriptionDocument
);
router.get(
  ROUTES.DOCTOR_CARE.PRESCRIPTION_DOCUMENT,
  isDoctor,
  validateParams(prescriptionIdParamSchema),
  careController.getPrescriptionDocument
);
router.delete(
  ROUTES.DOCTOR_CARE.PRESCRIPTION_ITEM,
  isDoctor,
  validateParams(prescriptionIdParamSchema),
  careController.deletePrescription
);

// Follow-Up Recommendations
router.get(
  ROUTES.DOCTOR_CARE.FOLLOW_UPS,
  isDoctor,
  careController.getDoctorFollowUps
);
router.post(
  ROUTES.DOCTOR_CARE.FOLLOW_UPS,
  isDoctor,
  validateBody(createFollowUpSchema),
  careController.createFollowUp
);
router.patch(
  ROUTES.DOCTOR_CARE.FOLLOW_UP_ITEM,
  isDoctor,
  validateParams(followUpIdParamSchema),
  validateBody(updateFollowUpSchema),
  careController.updateFollowUp
);
router.patch(
  ROUTES.DOCTOR_CARE.FOLLOW_UP_SHARE,
  isDoctor,
  validateParams(followUpIdParamSchema),
  careController.shareFollowUp
);
router.delete(
  ROUTES.DOCTOR_CARE.FOLLOW_UP_ITEM,
  isDoctor,
  validateParams(followUpIdParamSchema),
  careController.deleteFollowUp
);

export default router;
