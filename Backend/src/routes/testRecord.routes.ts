import { Router } from "express";

import { container } from "../container/index.js";
import { TYPES } from "../container/types.js";
import { ROUTES } from "../constants/routes.js";
import {
  authenticate,
  authorizeRoles,
  isAdmin,
  isDoctor,
} from "../middleware/auth.middleware.js";
import {
  validateBody,
  validateParams,
} from "../middleware/validate.middleware.js";
import {
  handleMedicalRecordMulterError,
  medicalRecordUpload,
} from "../middleware/upload.middleware.js";
import type { ITestRecordController } from "../controllers/testRecord/interface/ITestRecord.controller.js";
import {
  createTestRecordSchema,
  testIdParamSchema,
  updateTestRecordSchema,
  updateTestStatusSchema,
} from "../validators/testRecord.validator.js";

const router = Router();
const testRecordController = container.get<ITestRecordController>(
  TYPES.TestRecordController
);

const isPatientOrDoctor = [authenticate, authorizeRoles("user", "doctor")];

router.get(
  ROUTES.TESTS.PATIENTS,
  isDoctor,
  testRecordController.getAssignedPatients
);

router.get(
  ROUTES.TESTS.ADMIN_OVERVIEW,
  isAdmin,
  testRecordController.getAdminOverview
);

router.post(
  ROUTES.TESTS.LIST,
  isDoctor,
  validateBody(createTestRecordSchema),
  testRecordController.createTest
);

router.get(
  ROUTES.TESTS.LIST,
  isPatientOrDoctor,
  testRecordController.getTests
);

router.get(
  ROUTES.TESTS.ITEM,
  isPatientOrDoctor,
  validateParams(testIdParamSchema),
  testRecordController.getTestById
);

router.patch(
  ROUTES.TESTS.ITEM,
  isDoctor,
  validateParams(testIdParamSchema),
  validateBody(updateTestRecordSchema),
  testRecordController.updateTest
);

router.patch(
  ROUTES.TESTS.STATUS,
  isDoctor,
  validateParams(testIdParamSchema),
  validateBody(updateTestStatusSchema),
  testRecordController.updateTestStatus
);

router.post(
  ROUTES.TESTS.REPORT,
  isDoctor,
  validateParams(testIdParamSchema),
  medicalRecordUpload,
  handleMedicalRecordMulterError,
  testRecordController.uploadReport
);

router.get(
  ROUTES.TESTS.REPORT,
  isPatientOrDoctor,
  validateParams(testIdParamSchema),
  testRecordController.getReport
);

router.delete(
  ROUTES.TESTS.ITEM,
  isDoctor,
  validateParams(testIdParamSchema),
  testRecordController.deleteTest
);

export default router;
