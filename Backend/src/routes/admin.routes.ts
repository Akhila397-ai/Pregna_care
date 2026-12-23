import { Router, Request, Response } from "express";
import { container } from "../container/index.js";
import { TYPES } from "../container/types.js";
import { IAdminController } from "../controllers/admin/interface/IAdmin.controller.js";
import { isAdmin } from "../middleware/auth.middleware.js";
import { ROUTES } from "../constants/routes.js";
import { HttpStatus } from "../constants/status.constant.js";
import { validateBody, validateParams, validateQuery } from "../middleware/validate.middleware.js";
import {
  userIdParamSchema,
  doctorIdParamSchema,
  getDoctorDocumentParamSchema,
  paginationQuerySchema,
  rejectDoctorSchema,
  verifyDoctorSchema,
  adminTestRequestQuerySchema,
  adminTestRequestIdParamSchema,
  adminTestRequestReportParamSchema,
  adminPlanIdParamSchema,
  createSubscriptionPlanSchema,
  updateSubscriptionPlanSchema,
  adminSubscriptionsQuerySchema,
  adminUserGrowthQuerySchema,
} from "../validators/admin.validator.js";

import { IDoctorController } from "../controllers/doctor/interface/IDoctor.controller.js";

const denyAdminDetailedDoctorReports = (
  _req: Request,
  res: Response
): void => {
  res.status(HttpStatus.FORBIDDEN).json({
    success: false,
    message:
      "Administrators are restricted to aggregate Doctor Reports Overview statistics only.",
    error:
      "Administrators are restricted to aggregate Doctor Reports Overview statistics only.",
  });
};


const router = Router();

const adminController = container.get<IAdminController>(TYPES.AdminController);
const doctorController = container.get<IDoctorController>(TYPES.DoctorController);

router.get(ROUTES.ADMIN.DASHBOARD_STATS, ...isAdmin, adminController.getDashboardStats);
router.route(ROUTES.ADMIN.USERS).get(...isAdmin, validateQuery(paginationQuerySchema), adminController.getAllUsers);
router.route(ROUTES.ADMIN.BLOCK_USER).patch(...isAdmin, validateParams(userIdParamSchema), adminController.blockUser);
router.route(ROUTES.ADMIN.UNBLOCK_USER).patch(...isAdmin, validateParams(userIdParamSchema), adminController.unblockUser);
router.route(ROUTES.ADMIN.DELETE_USER).delete(...isAdmin, validateParams(userIdParamSchema), adminController.deleteUser);
router.route(ROUTES.ADMIN.DOCTORS).get(...isAdmin, validateQuery(paginationQuerySchema), adminController.getAllDoctors);
router.get(ROUTES.ADMIN.GETDOCTORDOCUMENT, ...isAdmin, validateParams(getDoctorDocumentParamSchema), adminController.getDoctorDocumentUrl);
router.get(ROUTES.ADMIN.GETDOCTORDOCUMENT_FILE, ...isAdmin, validateParams(getDoctorDocumentParamSchema), adminController.getDoctorDocumentFile);
router.route(ROUTES.ADMIN.VERIFY_DOCTOR).patch(...isAdmin, validateParams(doctorIdParamSchema), validateBody(verifyDoctorSchema), adminController.verifyDoctor);
router.route(ROUTES.ADMIN.BLOCK_DOCTOR).patch(...isAdmin, validateParams(doctorIdParamSchema), adminController.blockDoctor);
router.route(ROUTES.ADMIN.UNBLOCK_DOCTOR).patch(...isAdmin, validateParams(doctorIdParamSchema), adminController.unblockDoctor);
router.route(ROUTES.ADMIN.DELETE_DOCTOR).delete(...isAdmin, validateParams(doctorIdParamSchema), adminController.deleteDoctor);
router.route(ROUTES.ADMIN.APPROVE_DOCTOR).patch(...isAdmin, validateParams(doctorIdParamSchema), adminController.approveDoctor);
router.route(ROUTES.ADMIN.REJECT_DOCTOR).patch(...isAdmin, validateParams(doctorIdParamSchema), validateBody(rejectDoctorSchema), adminController.rejectDoctor);

// ── Doctor Reports Management ──────────────
router.route(ROUTES.ADMIN.DOCTOR_REPORTS_OVERVIEW).get(
  ...isAdmin,
  doctorController.getDoctorReportsOverview
);
router.route(ROUTES.ADMIN.DOCTOR_REPORTS).get(
  ...isAdmin,
  denyAdminDetailedDoctorReports
);
router.route(ROUTES.ADMIN.DOCTOR_REPORT_DETAIL).get(
  ...isAdmin,
  denyAdminDetailedDoctorReports
);
router.route(ROUTES.ADMIN.RESOLVE_DOCTOR_REPORT).patch(
  ...isAdmin,
  denyAdminDetailedDoctorReports
);

// ── TestRequest Monitoring (Read-Only) ──────
router.get(
  ROUTES.ADMIN.TEST_REQUESTS,
  ...isAdmin,
  validateQuery(adminTestRequestQuerySchema),
  adminController.getTestRequests
);
router.get(
  ROUTES.ADMIN.TEST_REQUEST_DETAIL,
  ...isAdmin,
  validateParams(adminTestRequestIdParamSchema),
  adminController.getTestRequestById
);
router.get(
  ROUTES.ADMIN.TEST_REQUEST_REPORT_FILE,
  ...isAdmin,
  validateParams(adminTestRequestReportParamSchema),
  adminController.getTestRequestReportFile
);

// ── Premium & Subscription Management ───────
router.get(
  ROUTES.ADMIN.PREMIUM_OVERVIEW,
  ...isAdmin,
  adminController.getPremiumOverview
);
router.get(
  ROUTES.ADMIN.PREMIUM_PLANS,
  ...isAdmin,
  adminController.getAllPlans
);
router.post(
  ROUTES.ADMIN.PREMIUM_PLANS,
  ...isAdmin,
  validateBody(createSubscriptionPlanSchema),
  adminController.createPlan
);
router.patch(
  ROUTES.ADMIN.PREMIUM_PLAN_DETAIL,
  ...isAdmin,
  validateParams(adminPlanIdParamSchema),
  validateBody(updateSubscriptionPlanSchema),
  adminController.updatePlan
);
router.get(
  ROUTES.ADMIN.PREMIUM_SUBSCRIPTIONS,
  ...isAdmin,
  validateQuery(adminSubscriptionsQuerySchema),
  adminController.getSubscriptions
);

// ── User Growth Analytics ───────────────────
router.get(
  ROUTES.ADMIN.ANALYTICS_USER_GROWTH,
  ...isAdmin,
  validateQuery(adminUserGrowthQuerySchema),
  adminController.getUserGrowthAnalytics
);

export default router;