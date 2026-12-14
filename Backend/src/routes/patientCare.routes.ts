import { Router } from "express";

import { container } from "../container/index.js";
import { TYPES } from "../container/types.js";
import { ROUTES } from "../constants/routes.js";
import { isUser } from "../middleware/auth.middleware.js";
import {
  validateParams,
  validateQuery,
} from "../middleware/validate.middleware.js";
import type { ICareController } from "../controllers/care/interface/ICare.controller.js";
import {
  careTimelineQuerySchema,
  consultationIdParamSchema,
  followUpIdParamSchema,
  prescriptionIdParamSchema,
} from "../validators/care.validator.js";

const router = Router();
const careController = container.get<ICareController>(TYPES.CareController);

router.get(
  ROUTES.PATIENT_CARE.OVERVIEW,
  isUser,
  careController.getPatientCareOverview
);

router.get(
  ROUTES.PATIENT_CARE.TIMELINE,
  isUser,
  validateQuery(careTimelineQuerySchema),
  careController.getPatientPregnancyCareTimeline
);

router.get(
  ROUTES.PATIENT_CARE.CONSULTATION_DETAIL,
  isUser,
  validateParams(consultationIdParamSchema),
  careController.getSharedConsultationForPatient
);

router.get(
  ROUTES.PATIENT_CARE.PRESCRIPTION_DETAIL,
  isUser,
  validateParams(prescriptionIdParamSchema),
  careController.getSharedPrescriptionForPatient
);

router.get(
  ROUTES.PATIENT_CARE.PRESCRIPTION_DOCUMENT,
  isUser,
  validateParams(prescriptionIdParamSchema),
  careController.getPrescriptionDocument
);

router.patch(
  ROUTES.PATIENT_CARE.FOLLOW_UP_COMPLETE,
  isUser,
  validateParams(followUpIdParamSchema),
  careController.completeFollowUpAsPatient
);

router.post(
  ROUTES.PATIENT_CARE.FOLLOW_UP_SCHEDULE,
  isUser,
  validateParams(followUpIdParamSchema),
  careController.scheduleFollowUpAsPatient
);

export default router;
