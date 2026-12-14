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
import {
  validateBody,
  validateParams,
} from "../middleware/validate.middleware.js";
import {
  handleTestRequestMulterError,
  testRequestReportUpload,
} from "../middleware/upload.middleware.js";
import type { ITestRequestController } from "../controllers/testRequest/interface/ITestRequest.controller.js";
import {
  cancelTestRequestSchema,
  createTestRequestOrderSchema,
  testRequestIdParamSchema,
} from "../validators/testRequest.validator.js";

const router = Router();
const testRequestController = container.get<ITestRequestController>(
  TYPES.TestRequestController
);

const isPatientOrDoctor = [authenticate, authorizeRoles("user", "doctor")];

router.post(
  ROUTES.TEST_REQUESTS.LIST,
  isDoctor,
  validateBody(createTestRequestOrderSchema),
  testRequestController.createOrder
);

router.get(
  ROUTES.TEST_REQUESTS.LIST,
  isPatientOrDoctor,
  testRequestController.getRequests
);

router.get(
  ROUTES.TEST_REQUESTS.ITEM,
  isPatientOrDoctor,
  validateParams(testRequestIdParamSchema),
  testRequestController.getRequestById
);

router.patch(
  ROUTES.TEST_REQUESTS.CANCEL,
  isDoctor,
  validateParams(testRequestIdParamSchema),
  validateBody(cancelTestRequestSchema),
  testRequestController.cancelRequest
);

router.post(
  ROUTES.TEST_REQUESTS.REPORT,
  isUser,
  validateParams(testRequestIdParamSchema),
  testRequestReportUpload,
  handleTestRequestMulterError,
  testRequestController.submitReport
);

router.patch(
  ROUTES.TEST_REQUESTS.REVIEW,
  isDoctor,
  validateParams(testRequestIdParamSchema),
  testRequestController.reviewRequest
);

export default router;
