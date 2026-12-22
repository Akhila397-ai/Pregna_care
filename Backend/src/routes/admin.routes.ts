import { Router } from "express";
import { container } from "../container/index.js";
import { TYPES } from "../container/types.js";
import { IAdminController } from "../controllers/admin/interface/IAdmin.controller.js";
import { isAdmin } from "../middleware/auth.middleware.js";
import { ROUTES } from "../constants/routes.js";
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
} from "../validators/admin.validator.js";

import { IDoctorController } from "../controllers/doctor/interface/IDoctor.controller.js";
import {
  adminDoctorReportsQuerySchema,
  doctorReportIdParamSchema,
  resolveDoctorReportSchema,
} from "../validators/doctor.validator.js";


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
router.route(ROUTES.ADMIN.DOCTOR_REPORTS).get(
  ...isAdmin,
  validateQuery(adminDoctorReportsQuerySchema),
  doctorController.getDoctorReports
);
router.route(ROUTES.ADMIN.DOCTOR_REPORT_DETAIL).get(
  ...isAdmin,
  validateParams(doctorReportIdParamSchema),
  doctorController.getDoctorReportById
);
router.route(ROUTES.ADMIN.RESOLVE_DOCTOR_REPORT).patch(
  ...isAdmin,
  validateParams(doctorReportIdParamSchema),
  validateBody(resolveDoctorReportSchema),
  doctorController.resolveDoctorReport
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

export default router;