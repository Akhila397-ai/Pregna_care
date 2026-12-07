import { Router } from "express";

import { container } from "../container/index.js";
import { TYPES } from "../container/types.js";
import { ROUTES } from "../constants/routes.js";
import {
  authenticate,
  authorizeRoles,
  isDoctor,
  isUser,
} from "../middleware/auth.middleware.js";
import { validateParams } from "../middleware/validate.middleware.js";
import {
  handleMedicalRecordMulterError,
  medicalRecordUpload,
} from "../middleware/upload.middleware.js";
import type { IMedicalRecordController } from "../controllers/medicalRecord/interface/IMedicalRecord.controller.js";
import {
  medicalRecordIdParamSchema,
  medicalRecordPatientParamSchema,
} from "../validators/medicalRecord.validator.js";

const router = Router();
const medicalRecordController = container.get<IMedicalRecordController>(
  TYPES.MedicalRecordController
);

const isPatientOrDoctor = [authenticate, authorizeRoles("user", "doctor")];

router.post(
  ROUTES.MEDICAL_RECORDS.LIST,
  isUser,
  medicalRecordUpload,
  handleMedicalRecordMulterError,
  medicalRecordController.uploadRecord
);

router.get(
  ROUTES.MEDICAL_RECORDS.LIST,
  isUser,
  medicalRecordController.getRecords
);

router.get(
  ROUTES.MEDICAL_RECORDS.PATIENT_RECORDS,
  isDoctor,
  validateParams(medicalRecordPatientParamSchema),
  medicalRecordController.getPatientRecordsForDoctor
);

router.get(
  ROUTES.MEDICAL_RECORDS.VIEW,
  isPatientOrDoctor,
  validateParams(medicalRecordIdParamSchema),
  medicalRecordController.viewRecord
);

router.get(
  ROUTES.MEDICAL_RECORDS.DOWNLOAD,
  isPatientOrDoctor,
  validateParams(medicalRecordIdParamSchema),
  medicalRecordController.downloadRecord
);

router.get(
  ROUTES.MEDICAL_RECORDS.ITEM,
  isPatientOrDoctor,
  validateParams(medicalRecordIdParamSchema),
  medicalRecordController.getRecordById
);

router.delete(
  ROUTES.MEDICAL_RECORDS.ITEM,
  isUser,
  validateParams(medicalRecordIdParamSchema),
  medicalRecordController.deleteRecord
);

export default router;
