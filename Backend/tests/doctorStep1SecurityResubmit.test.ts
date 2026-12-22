import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import express from "express";
import cookieParser from "cookie-parser";
import { Types } from "mongoose";

import { DoctorService } from "../src/services/doctor/implementation/doctor.service.js";
import { DoctorController } from "../src/controllers/doctor/implementation/doctor.controller.js";
import { AuthService } from "../src/services/auth/implementation/auth.service.js";
import { AuthController } from "../src/controllers/auth/implementation/auth.controller.js";
import { container } from "../src/container/index.js";
import { TYPES } from "../src/container/types.js";
import {
  authenticate,
  authorizeRoles,
  isAdmin,
  isDoctor,
  isUser,
} from "../src/middleware/auth.middleware.js";
import { doctorDocumentUpload, handleMulterError } from "../src/middleware/upload.middleware.js";
import { errorMiddleware } from "../src/middleware/error.middleware.js";
import { generateAccessToken, generateRefreshToken } from "../src/utils/jwt.js";
import { hashRefreshToken } from "../src/utils/hashRefreshToken.js";
import { ConflictError, ForbiddenError, UnauthorizedError } from "../src/shared/errors/AppError.js";
import type { IDoctorRepository } from "../src/repositories/doctor/interface/IDoctor.repository.js";
import type { IUserRepository } from "../src/repositories/auth/interface/IUser.repository.js";
import type { IAppointmentRepository } from "../src/repositories/appointment/interface/IAppointment.repository.js";
import type { IPrimaryDoctorRepository } from "../src/repositories/primaryDoctor/interface/IPrimaryDoctor.repository.js";
import type { IDoctorReportRepository } from "../src/repositories/doctorReport/interface/IDoctorReport.repository.js";
import type { IStorageService } from "../src/services/storage/interface/IStorage.service.js";
import type { IOtpRepository } from "../src/repositories/otp/interface/IOtp.repository.js";
import type { IEmailService } from "../src/services/email/interface/IEmail.service.js";
import type { DoctorApplicationDocument, DoctorApplicationWithUser } from "../src/types/doctor.js";
import type { userData } from "../src/types/user.js";

const createStep1Harness = () => {
  const doctorUserId = new Types.ObjectId();
  const pendingUserId = new Types.ObjectId();
  const patientUserId = new Types.ObjectId();
  const adminUserId = new Types.ObjectId();
  const approvedAppId = new Types.ObjectId();
  const pendingAppId = new Types.ObjectId();

  const usersMap = new Map<string, userData & { _id: Types.ObjectId }>([
    [
      doctorUserId.toString(),
      {
        _id: doctorUserId,
        name: "Dr. Aditi Rao",
        fullName: "Dr. Aditi Rao",
        email: "aditi@example.com",
        password: "hash",
        role: "doctor",
        isBlocked: false,
        isVerified: true,
        isDeleted: false,
        createdAt: new Date(),
        updatedAt: new Date(),
        imageUrl: "",
        onboardingType: "doctor",
        isOnboarded: true,
      },
    ],
    [
      pendingUserId.toString(),
      {
        _id: pendingUserId,
        name: "Dr. Sneha Kulkarni",
        fullName: "Dr. Sneha Kulkarni",
        email: "sneha@example.com",
        password: "hash",
        role: "user",
        isBlocked: false,
        isVerified: true,
        isDeleted: false,
        createdAt: new Date(),
        updatedAt: new Date(),
        imageUrl: "",
        onboardingType: "doctor",
        isOnboarded: true,
      },
    ],
    [
      patientUserId.toString(),
      {
        _id: patientUserId,
        name: "Ananya Nair",
        fullName: "Ananya Nair",
        email: "ananya@example.com",
        password: "hash",
        role: "user",
        isBlocked: false,
        isVerified: true,
        isDeleted: false,
        createdAt: new Date(),
        updatedAt: new Date(),
        imageUrl: "",
        onboardingType: "pregnant",
        isOnboarded: true,
      },
    ],
    [
      adminUserId.toString(),
      {
        _id: adminUserId,
        name: "Admin User",
        fullName: "Admin User",
        email: "admin@example.com",
        password: "hash",
        role: "admin",
        isBlocked: false,
        isVerified: true,
        isDeleted: false,
        createdAt: new Date(),
        updatedAt: new Date(),
        imageUrl: "",
        onboardingType: null,
        isOnboarded: true,
      },
    ],
  ]);

  const applications: DoctorApplicationDocument[] = [
    {
      _id: approvedAppId,
      userId: doctorUserId,
      fullName: "Dr. Aditi Rao",
      specialization: "Obstetrics & Gynecology",
      qualification: "MD OB-GYN",
      experience: 10,
      registrationNumber: "MCI-9011",
      consultationFee: 700,
      clinicName: "CareWomb Clinic",
      clinicAddress: "12 MG Road",
      profileImage: "doctor-profiles/aditi.png",
      availability: { days: ["Monday", "Wednesday"], startTime: "09:00", endTime: "17:00" },
      degreeCertificateUrl: "doctor-documents/aditi-degree.pdf",
      registrationCertificateUrl: "doctor-documents/aditi-reg.pdf",
      governmentIdUrl: "doctor-documents/aditi-gov.pdf",
      status: "approved",
      isBlocked: false,
      isDeleted: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    } as DoctorApplicationDocument,
    {
      _id: pendingAppId,
      userId: pendingUserId,
      fullName: "Dr. Sneha Kulkarni",
      specialization: "Maternal-Fetal Medicine",
      qualification: "MS OB-GYN",
      experience: 6,
      registrationNumber: "MCI-9022",
      consultationFee: 600,
      clinicName: "Asha Clinic",
      clinicAddress: "5 Park Street",
      profileImage: "doctor-profiles/sneha.png",
      availability: { days: ["Tuesday", "Thursday"], startTime: "10:00", endTime: "18:00" },
      degreeCertificateUrl: "doctor-documents/sneha-degree-old.pdf",
      registrationCertificateUrl: "doctor-documents/sneha-reg-old.pdf",
      governmentIdUrl: "doctor-documents/sneha-gov-old.pdf",
      status: "pending",
      verificationRemarks: "",
      isBlocked: false,
      isDeleted: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    } as DoctorApplicationDocument,
  ];

  const uploadedKeys: string[] = [];
  const deletedKeys: string[] = [];

  const storageService = {
    isCloudConfigured: () => true,
    generateObjectKey: (folder: string, mimeType: string) =>
      `${folder}/${Date.now()}-${Math.random().toString(36).slice(2)}.${mimeType.includes("pdf") ? "pdf" : "png"}`,
    uploadPublicOrManagedObject: async (_buf: Buffer, key: string) => {
      uploadedKeys.push(key);
      return key;
    },
    uploadPrivateObject: async (_buf: Buffer, key: string) => {
      uploadedKeys.push(key);
      return "b2" as const;
    },
    getSignedUrl: async (key: string) => `https://signed.example/${key}`,
    deleteObjectStrict: async (key: string) => {
      deletedKeys.push(key);
    },
  } as unknown as IStorageService;

  const userRepository = {
    findById: async (id: string) => usersMap.get(id) ?? null,
    getRefreshToken: async (id: string) => usersMap.get(id)?.refreshTokenHash ?? null,
    setRefreshTokenHash: async (id: string, hash: string) => {
      const u = usersMap.get(id);
      if (!u) return false;
      u.refreshTokenHash = hash;
      return true;
    },
    rotateRefreshTokenHash: async (id: string, cur: string, next: string) => {
      const u = usersMap.get(id);
      if (!u || u.refreshTokenHash !== cur) return false;
      u.refreshTokenHash = next;
      return true;
    },
    revokeRefreshTokenHash: async (hash: string) => {
      for (const u of usersMap.values()) {
        if (u.refreshTokenHash === hash) {
          delete u.refreshTokenHash;
          return true;
        }
      }
      return false;
    },
  } as unknown as IUserRepository;

  const doctorRepository = {
    findApplicationByUserId: async (userId: string): Promise<DoctorApplicationWithUser | null> => {
      const app = applications.find(
        (a) => a.userId.toString() === userId && !a.isDeleted
      );
      if (!app) return null;
      const user = usersMap.get(userId);
      if (!user || user.isDeleted) return null;
      return {
        application: app,
        user: {
          _id: user._id,
          name: user.name,
          email: user.email,
          fullName: user.fullName,
          phone: user.phone,
          imageUrl: user.imageUrl,
          isBlocked: user.isBlocked,
          isVerified: user.isVerified,
          isDeleted: user.isDeleted,
          role: user.role,
        },
      };
    },
    findApplicationById: async (id: string) =>
      applications.find((a) => a._id.toString() === id) ?? null,
    updateApplication: async (id: string, data: Partial<DoctorApplicationDocument>) => {
      const idx = applications.findIndex((a) => a._id.toString() === id);
      if (idx >= 0) {
        applications[idx] = { ...applications[idx], ...data };
      }
    },
  } as unknown as IDoctorRepository;

  const primaryDoctorRepository = {
    findPatientsForDoctor: async () => [],
    findRequestsForDoctor: async () => [],
    findActiveRelationshipsByDoctor: async () => [],
  } as unknown as IPrimaryDoctorRepository;

  const appointmentRepository = {
    findDoctorAppointments: async () => [],
  } as unknown as IAppointmentRepository;

  const doctorService = new DoctorService(
    doctorRepository,
    userRepository,
    appointmentRepository,
    primaryDoctorRepository,
    {} as IDoctorReportRepository,
    storageService
  );

  const authService = new AuthService(
    userRepository,
    {} as IOtpRepository,
    {} as IEmailService,
    doctorRepository
  );

  return {
    doctorUserId: doctorUserId.toString(),
    pendingUserId: pendingUserId.toString(),
    patientUserId: patientUserId.toString(),
    adminUserId: adminUserId.toString(),
    approvedAppId: approvedAppId.toString(),
    pendingAppId: pendingAppId.toString(),
    usersMap,
    applications,
    uploadedKeys,
    deletedKeys,
    doctorRepository,
    doctorService,
    authService,
  };
};

test("Task 1 (Security): Active approved doctor works, blocking/deleting mid-session takes immediate effect on protected endpoints, patient/admin unaffected", async () => {
  const prevJwt = process.env.JWT_ACCESS_SECRET;
  const prevRef = process.env.JWT_REFRESH_SECRET;
  process.env.JWT_ACCESS_SECRET = prevJwt || "step1-access-secret";
  process.env.JWT_REFRESH_SECRET = prevRef || "step1-refresh-secret";

  const h = createStep1Harness();

  container.snapshot();
  container.rebind<IDoctorRepository>(TYPES.DoctorRepository).toConstantValue(h.doctorRepository);

  const doctorController = new DoctorController(h.doctorService);
  const app = express();
  app.use(express.json());
  app.get("/api/doctor/my-dashboard", isDoctor, doctorController.getMyDashboard);
  app.get("/api/doctor/patients", isDoctor, doctorController.getMyPrimaryPatients);
  app.get("/api/doctor/appointments/patient", isUser, (_req, res) => {
    res.json({ success: true });
  });
  app.get("/api/admin/dashboard/stats", isAdmin, (_req, res) => {
    res.json({ success: true });
  });
  app.get(
    "/api/tests",
    authenticate,
    authorizeRoles("user", "doctor"),
    (_req, res) => {
      res.json({ success: true });
    }
  );
  app.use(errorMiddleware);

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, resolve));
  const addr = server.address();
  assert.ok(addr && typeof addr === "object");
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  try {
    const docToken = generateAccessToken(h.doctorUserId, "doctor");
    const patientToken = generateAccessToken(h.patientUserId, "user");
    const adminToken = generateAccessToken(h.adminUserId, "admin");

    // 1. Approved active doctor accesses dashboard & protected doctor endpoints
    const dashOk = await fetch(`${baseUrl}/api/doctor/my-dashboard`, {
      headers: { Authorization: `Bearer ${docToken}` },
    });
    assert.equal(dashOk.status, 200);

    const patientsOk = await fetch(`${baseUrl}/api/doctor/patients`, {
      headers: { Authorization: `Bearer ${docToken}` },
    });
    assert.equal(patientsOk.status, 200);

    const sharedOk = await fetch(`${baseUrl}/api/tests`, {
      headers: { Authorization: `Bearer ${docToken}` },
    });
    assert.equal(sharedOk.status, 200);

    // 2. Blocking ONLY DoctorApplication (even with User.isBlocked === false) blocks immediately
    h.applications[0].isBlocked = true;
    h.usersMap.get(h.doctorUserId)!.isBlocked = false;

    const dashAppBlocked = await fetch(`${baseUrl}/api/doctor/my-dashboard`, {
      headers: { Authorization: `Bearer ${docToken}` },
    });
    assert.equal(dashAppBlocked.status, 403);

    const patientsAppBlocked = await fetch(`${baseUrl}/api/doctor/patients`, {
      headers: { Authorization: `Bearer ${docToken}` },
    });
    assert.equal(patientsAppBlocked.status, 403);

    const sharedAppBlocked = await fetch(`${baseUrl}/api/tests`, {
      headers: { Authorization: `Bearer ${docToken}` },
    });
    assert.equal(sharedAppBlocked.status, 403);

    await assert.rejects(
      () => h.authService.getMe(h.doctorUserId),
      ForbiddenError
    );

    // 3. Blocking ONLY User.isBlocked (even with DoctorApplication.isBlocked === false) blocks immediately
    h.applications[0].isBlocked = false;
    h.usersMap.get(h.doctorUserId)!.isBlocked = true;

    const dashUserBlocked = await fetch(`${baseUrl}/api/doctor/my-dashboard`, {
      headers: { Authorization: `Bearer ${docToken}` },
    });
    assert.equal(dashUserBlocked.status, 403);

    // 4. Soft-deleting ONLY DoctorApplication.isDeleted OR ONLY User.isDeleted rejects access (403)
    h.usersMap.get(h.doctorUserId)!.isBlocked = false;
    h.applications[0].isDeleted = true;

    const deletedAppRes = await fetch(`${baseUrl}/api/doctor/my-dashboard`, {
      headers: { Authorization: `Bearer ${docToken}` },
    });
    assert.equal(deletedAppRes.status, 403);

    h.applications[0].isDeleted = false;
    h.usersMap.get(h.doctorUserId)!.isDeleted = true;

    const deletedUserRes = await fetch(`${baseUrl}/api/doctor/my-dashboard`, {
      headers: { Authorization: `Bearer ${docToken}` },
    });
    assert.equal(deletedUserRes.status, 403);

    await assert.rejects(
      () => h.doctorService.getMyDashboard(h.doctorUserId),
      ForbiddenError
    );

    // 5. Revoking approval or demoting User.role in DB rejects stale 'doctor' JWT immediately
    h.usersMap.get(h.doctorUserId)!.isDeleted = false;
    h.applications[0].status = "pending";
    const unapprovedRes = await fetch(`${baseUrl}/api/doctor/my-dashboard`, {
      headers: { Authorization: `Bearer ${docToken}` },
    });
    assert.equal(unapprovedRes.status, 403);

    h.applications[0].status = "approved";
    h.usersMap.get(h.doctorUserId)!.role = "user";
    const demotedRoleRes = await fetch(`${baseUrl}/api/doctor/my-dashboard`, {
      headers: { Authorization: `Bearer ${docToken}` },
    });
    assert.equal(demotedRoleRes.status, 403);

    // Restore active state and confirm access resumes cleanly
    h.usersMap.get(h.doctorUserId)!.role = "doctor";
    const restoredOk = await fetch(`${baseUrl}/api/doctor/my-dashboard`, {
      headers: { Authorization: `Bearer ${docToken}` },
    });
    assert.equal(restoredOk.status, 200);

    // 6. Patient & Admin authentication remain completely unaffected
    const patientRes = await fetch(`${baseUrl}/api/doctor/appointments/patient`, {
      headers: { Authorization: `Bearer ${patientToken}` },
    });
    assert.equal(patientRes.status, 200);

    const adminRes = await fetch(`${baseUrl}/api/admin/dashboard/stats`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(adminRes.status, 200);
  } finally {
    container.restore();
    process.env.JWT_ACCESS_SECRET = prevJwt;
    process.env.JWT_REFRESH_SECRET = prevRef;
    await new Promise<void>((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve()))
    );
  }
});

test("Task 2 (More Documents Required): status, remarks, document resubmission updates existing application without duplicates, and blocks approved doctors", async () => {
  const prevJwt = process.env.JWT_ACCESS_SECRET;
  process.env.JWT_ACCESS_SECRET = prevJwt || "step1-access-secret";

  const h = createStep1Harness();

  // 1. Pending applicant sees 'pending' status
  const initialStatus = await h.doctorService.getMyStatus(h.pendingUserId);
  assert.equal(initialStatus.status, "pending");

  // 2. Admin requests more documents with verificationRemarks
  h.applications[1].status = "more_documents_required";
  h.applications[1].verificationRemarks =
    "Degree certificate scan is blurry. Please re-upload a clear PDF.";

  const moreDocsStatus = await h.doctorService.getMyStatus(h.pendingUserId);
  assert.equal(moreDocsStatus.status, "more_documents_required");
  assert.equal(
    moreDocsStatus.verificationRemarks,
    "Degree certificate scan is blurry. Please re-upload a clear PDF."
  );

  // 3. Approved doctor cannot use resubmitDocuments flow
  await assert.rejects(
    () =>
      h.doctorService.resubmitDocuments(h.doctorUserId, {
        degreeCertificate: [
          {
            mimetype: "application/pdf",
            size: 1024,
            buffer: Buffer.from("%PDF-1.4"),
            originalname: "deg.pdf",
          } as Express.Multer.File,
        ],
      }),
    ConflictError
  );

  // 4. Resubmit via HTTP PATCH /api/doctor/resubmit-documents
  container.snapshot();
  container.rebind<IDoctorRepository>(TYPES.DoctorRepository).toConstantValue(h.doctorRepository);

  const doctorController = new DoctorController(h.doctorService);
  const app = express();
  app.patch(
    "/api/doctor/resubmit-documents",
    isUser,
    doctorDocumentUpload,
    handleMulterError,
    doctorController.resubmitDocuments
  );
  app.use(errorMiddleware);

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, resolve));
  const addr = server.address();
  assert.ok(addr && typeof addr === "object");
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  try {
    const applicantToken = generateAccessToken(h.pendingUserId, "user");
    const approvedDocToken = generateAccessToken(h.doctorUserId, "doctor");

    // Approved doctor token rejected by route RBAC (403)
    const approvedForm = new FormData();
    approvedForm.append(
      "degreeCertificate",
      new Blob([Buffer.from("%PDF-1.4 new")], { type: "application/pdf" }),
      "new-degree.pdf"
    );
    const approvedRes = await fetch(`${baseUrl}/api/doctor/resubmit-documents`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${approvedDocToken}` },
      body: approvedForm,
    });
    assert.equal(approvedRes.status, 403);

    // Applicant in more_documents_required resubmits clear degree PDF
    const resubmitForm = new FormData();
    resubmitForm.append(
      "degreeCertificate",
      new Blob([Buffer.from("%PDF-1.4 clear degree")], { type: "application/pdf" }),
      "clear-degree.pdf"
    );
    const okRes = await fetch(`${baseUrl}/api/doctor/resubmit-documents`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${applicantToken}` },
      body: resubmitForm,
    });
    assert.equal(okRes.status, 200);
    const okBody = (await okRes.json()) as {
      status: string;
      application: { id: string; fullName: string; registrationNumber: string };
    };
    assert.equal(okBody.status, "pending");
    assert.equal(okBody.application.id, h.pendingAppId);
    assert.equal(okBody.application.fullName, "Dr. Sneha Kulkarni");
    assert.equal(okBody.application.registrationNumber, "MCI-9022");

    // Still only 2 applications (no duplicate created), old degree key cleaned up, new status is 'pending'
    assert.equal(h.applications.length, 2);
    assert.equal(h.applications[1].status, "pending");
    assert.ok(h.deletedKeys.includes("doctor-documents/sneha-degree-old.pdf"));
    assert.equal(
      h.applications[1].registrationCertificateUrl,
      "doctor-documents/sneha-reg-old.pdf"
    );
  } finally {
    container.restore();
    process.env.JWT_ACCESS_SECRET = prevJwt;
    await new Promise<void>((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve()))
    );
  }
});

test("Task 3 (Doctor Logout Sync): revokes refresh token, clears cookie, works without valid access token, and blocks subsequent refresh", async () => {
  const prevJwt = process.env.JWT_ACCESS_SECRET;
  const prevRef = process.env.JWT_REFRESH_SECRET;
  process.env.JWT_ACCESS_SECRET = prevJwt || "step1-access-secret";
  process.env.JWT_REFRESH_SECRET = prevRef || "step1-refresh-secret";

  const h = createStep1Harness();
  const refreshToken = generateRefreshToken(h.doctorUserId);
  const refreshHash = hashRefreshToken(refreshToken);
  h.usersMap.get(h.doctorUserId)!.refreshTokenHash = refreshHash;

  const authController = new AuthController(h.authService);
  const app = express();
  app.use(cookieParser());
  app.use(express.json());
  app.post("/api/auth/logout", authController.logout);
  app.use(errorMiddleware);

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, resolve));
  const addr = server.address();
  assert.ok(addr && typeof addr === "object");
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  try {
    // Logout works even without a valid access token header (e.g., expired access token)
    const logoutRes = await fetch(`${baseUrl}/api/auth/logout`, {
      method: "POST",
      headers: {
        Cookie: `refreshToken=${refreshToken}`,
      },
    });
    assert.equal(logoutRes.status, 200);
    const setCookieHeader = logoutRes.headers.get("set-cookie") || "";
    assert.ok(setCookieHeader.includes("refreshToken=;"));

    // Refresh token hash revoked in user store -> subsequent refreshToken fails with 401
    assert.equal(h.usersMap.get(h.doctorUserId)!.refreshTokenHash, undefined);
    await assert.rejects(
      () => h.authService.refreshToken(refreshToken),
      UnauthorizedError
    );
  } finally {
    process.env.JWT_ACCESS_SECRET = prevJwt;
    process.env.JWT_REFRESH_SECRET = prevRef;
    await new Promise<void>((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve()))
    );
  }
});
