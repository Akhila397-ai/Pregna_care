import test from "node:test";
import assert from "node:assert/strict";
import { Types } from "mongoose";
import express from "express";
import http from "node:http";

import {
  IPrimaryDoctorRelationshipDocument,
  RelationshipEvent,
} from "../src/models/primaryDoctorRelationship.model.js";
import { DoctorService } from "../src/services/doctor/implementation/doctor.service.js";
import { MedicalRecordService } from "../src/services/medicalRecord/implementation/medicalRecord.service.js";
import { B2StorageService } from "../src/services/storage/implementation/b2Storage.service.js";
import {
  primaryRequestIdParamSchema,
  requestPrimaryDoctorSchema,
  respondPrimaryDoctorRequestSchema,
  updatePrimaryDoctorConsentSchema,
} from "../src/validators/doctor.validator.js";
import { generateAccessToken } from "../src/utils/jwt.js";
import { errorMiddleware } from "../src/middleware/error.middleware.js";
import authRoutes from "../src/routes/auth.routes.js";
import doctorRoutes from "../src/routes/doctor.routes.js";
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from "../src/shared/errors/AppError.js";
import type { IDoctorRepository } from "../src/repositories/doctor/interface/IDoctor.repository.js";
import type { IUserRepository } from "../src/repositories/auth/interface/IUser.repository.js";
import type { IAppointmentRepository } from "../src/repositories/appointment/interface/IAppointment.repository.js";
import type {
  IPrimaryDoctorRepository,
  PrimaryDoctorConsentOptions,
} from "../src/repositories/primaryDoctor/interface/IPrimaryDoctor.repository.js";
import type { IDoctorReportRepository } from "../src/repositories/doctorReport/interface/IDoctorReport.repository.js";
import type { IStorageService } from "../src/services/storage/interface/IStorage.service.js";
import type { IMedicalRecordRepository } from "../src/repositories/medicalRecord/interface/IMedicalRecord.repository.js";
import { IMedicalRecordDocument } from "../src/models/medicalRecord.model.js";

const makeHarness = () => {
  const patientId = new Types.ObjectId();
  const otherPatientId = new Types.ObjectId();
  const doctorAId = new Types.ObjectId();
  const doctorBId = new Types.ObjectId();
  const doctorAAppId = new Types.ObjectId();
  const doctorBAppId = new Types.ObjectId();

  const lmp20WeeksAgo = new Date(Date.now() - 142 * 24 * 60 * 60 * 1000);

  const patientUsers = new Map<string, Record<string, unknown>>([
    [
      patientId.toString(),
      {
        _id: patientId,
        name: "Ananya Rao",
        fullName: "Ananya Rao",
        email: "ananya@example.com",
        phone: "+91-9811112222",
        role: "user",
        onboardingType: "pregnant",
        lmpDate: lmp20WeeksAgo,
      },
    ],
    [
      otherPatientId.toString(),
      {
        _id: otherPatientId,
        name: "Riya Sen",
        fullName: "Riya Sen",
        email: "riya@example.com",
        role: "user",
        onboardingType: "pregnant",
      },
    ],
  ]);

  const doctorApps = new Map<string, { application: Record<string, unknown>; user: Record<string, unknown> }>([
    [
      doctorAId.toString(),
      {
        user: {
          _id: doctorAId,
          name: "Dr. Meera Nair",
          email: "meera@clinic.test",
          phone: "+91-9900001111",
          isBlocked: false,
          isVerified: true,
          isDeleted: false,
        },
        application: {
          _id: doctorAAppId,
          userId: doctorAId,
          fullName: "Dr. Meera Nair",
          specialization: "OB-GYN",
          qualification: "MD OB-GYN",
          experience: 11,
          registrationNumber: "REG-A1",
          consultationFee: 600,
          clinicName: "Lotus Women Care",
          clinicAddress: "MG Road",
          profileImage: "doctor-a.png",
          availability: { days: ["Mon", "Wed"], startTime: "09:00", endTime: "13:00" },
          status: "approved",
          isBlocked: false,
          isDeleted: false,
        },
      },
    ],
    [
      doctorBId.toString(),
      {
        user: {
          _id: doctorBId,
          name: "Dr. Kavita Iyer",
          email: "kavita@clinic.test",
          phone: "+91-9900002222",
          isBlocked: false,
          isVerified: true,
          isDeleted: false,
        },
        application: {
          _id: doctorBAppId,
          userId: doctorBId,
          fullName: "Dr. Kavita Iyer",
          specialization: "Fetal Medicine",
          qualification: "MS OB-GYN",
          experience: 14,
          registrationNumber: "REG-B2",
          consultationFee: 750,
          clinicName: "Hope Perinatal Center",
          clinicAddress: "Indiranagar",
          profileImage: "doctor-b.png",
          availability: { days: ["Tue", "Thu"], startTime: "10:00", endTime: "15:00" },
          status: "approved",
          isBlocked: false,
          isDeleted: false,
        },
      },
    ],
  ]);

  const relStore = new Map<string, IPrimaryDoctorRelationshipDocument>();

  const hydrate = (raw: IPrimaryDoctorRelationshipDocument) => {
    const pId =
      typeof raw.patientId === "object" && "_id" in raw.patientId
        ? String((raw.patientId as { _id: unknown })._id)
        : String(raw.patientId);
    const dId =
      typeof raw.doctorId === "object" && "_id" in raw.doctorId
        ? String((raw.doctorId as { _id: unknown })._id)
        : String(raw.doctorId);

    const pat = patientUsers.get(pId);
    const docEntry = doctorApps.get(dId);

    return {
      ...raw,
      patientId: pat ?? raw.patientId,
      doctorId: docEntry?.user ?? raw.doctorId,
      doctorApplicationId: docEntry?.application ?? raw.doctorApplicationId,
    } as unknown as IPrimaryDoctorRelationshipDocument;
  };

  const getPatientStr = (r: IPrimaryDoctorRelationshipDocument) =>
    typeof r.patientId === "object" && "_id" in r.patientId
      ? String((r.patientId as { _id: unknown })._id)
      : String(r.patientId);

  const getDoctorStr = (r: IPrimaryDoctorRelationshipDocument) =>
    typeof r.doctorId === "object" && "_id" in r.doctorId
      ? String((r.doctorId as { _id: unknown })._id)
      : String(r.doctorId);

  const primaryDoctorRepository: IPrimaryDoctorRepository = {
    async createRequest(pid, did, docAppId, consent) {
      const hasPending = Array.from(relStore.values()).some(
        (r) => getPatientStr(r) === pid && r.status === "pending"
      );
      if (hasPending) {
        throw new ConflictError("You already have a pending primary doctor request.");
      }

      const raw = {
        _id: new Types.ObjectId(),
        patientId: new Types.ObjectId(pid),
        doctorId: new Types.ObjectId(did),
        doctorApplicationId: new Types.ObjectId(docAppId),
        status: "pending",
        requestedAt: new Date(),
        sharePregnancyDetails: consent?.sharePregnancyDetails ?? true,
        shareMedicalRecordsConsent: consent?.shareMedicalRecordsConsent ?? false,
        history: [
          {
            event: "PRIMARY_REQUESTED" as RelationshipEvent,
            timestamp: new Date(),
            note: "Primary doctor relationship requested by patient.",
          },
        ],
        createdAt: new Date(),
        updatedAt: new Date(),
      } as unknown as IPrimaryDoctorRelationshipDocument;
      relStore.set(raw._id.toString(), raw);
      return raw;
    },
    async findActiveRelationship(pid) {
      const found = Array.from(relStore.values()).find(
        (r) => getPatientStr(r) === pid && r.status === "active"
      );
      return found ? hydrate(found) : null;
    },
    async findPendingRelationship(pid) {
      const found = Array.from(relStore.values()).find(
        (r) => getPatientStr(r) === pid && r.status === "pending"
      );
      return found ? hydrate(found) : null;
    },
    async findRelationshipById(rid) {
      const found = relStore.get(rid);
      return found ? hydrate(found) : null;
    },
    async findRequestsForDoctor(did, status = "pending") {
      return Array.from(relStore.values())
        .filter(
          (r) =>
            getDoctorStr(r) === did &&
            (status === "all" || r.status === status)
        )
        .map(hydrate);
    },
    async findPatientRelationshipHistory(pid) {
      return Array.from(relStore.values())
        .filter((r) => getPatientStr(r) === pid)
        .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())
        .map(hydrate);
    },
    async acceptPendingRequestAtomically(rid, did) {
      const raw = relStore.get(rid);
      if (!raw || getDoctorStr(raw) !== did || raw.status !== "pending") {
        return null;
      }
      const pid = getPatientStr(raw);
      const existingActive = Array.from(relStore.values()).find(
        (r) => getPatientStr(r) === pid && r.status === "active" && r._id.toString() !== rid
      );
      if (existingActive) {
        throw new ConflictError("This patient already has an active primary doctor.");
      }

      raw.status = "active";
      raw.respondedAt = new Date();
      raw.updatedAt = new Date();
      raw.history.push({
        event: "PRIMARY_ACCEPTED",
        timestamp: new Date(),
        note: "Primary doctor request accepted by doctor.",
      });
      return hydrate(raw);
    },
    async declinePendingRequestAtomically(rid, did, reason) {
      const raw = relStore.get(rid);
      if (!raw || getDoctorStr(raw) !== did || raw.status !== "pending") {
        return null;
      }
      raw.status = "declined";
      raw.respondedAt = new Date();
      raw.updatedAt = new Date();
      if (reason?.trim()) raw.rejectionReason = reason.trim();
      raw.history.push({
        event: "PRIMARY_DECLINED",
        timestamp: new Date(),
        note: reason?.trim() || "Primary doctor request declined by doctor.",
      });
      return hydrate(raw);
    },
    async updateConsent(rid, pid, consent: PrimaryDoctorConsentOptions) {
      const raw = relStore.get(rid);
      if (!raw || getPatientStr(raw) !== pid) return null;
      if (consent.sharePregnancyDetails !== undefined) {
        raw.sharePregnancyDetails = consent.sharePregnancyDetails;
      }
      if (consent.shareMedicalRecordsConsent !== undefined) {
        raw.shareMedicalRecordsConsent = consent.shareMedicalRecordsConsent;
      }
      raw.updatedAt = new Date();
      raw.history.push({
        event: "CONSENT_UPDATED",
        timestamp: new Date(),
        note: "Patient updated care sharing preferences.",
      });
      return hydrate(raw);
    },
    async updateStatus(rid, status, event, note, rejectionReason) {
      const raw = relStore.get(rid);
      if (!raw) return null;
      raw.status = status;
      raw.updatedAt = new Date();
      if (status === "active" || status === "declined") raw.respondedAt = new Date();
      if (status === "ended" || status === "cancelled") raw.endedAt = new Date();
      if (rejectionReason) raw.rejectionReason = rejectionReason;
      raw.history.push({
        event,
        timestamp: new Date(),
        note: note || `Status updated to ${status}`,
      });
      return hydrate(raw);
    },
    async endActiveRelationshipsForPatient() {},
  };

  const doctorRepository = {
    async findApplicationByUserId(uid: string) {
      return doctorApps.get(uid) ?? null;
    },
    async findVerifiedDoctors() {
      return Array.from(doctorApps.values());
    },
  } as unknown as IDoctorRepository;

  const userRepository = {
    async findById(id: string) {
      return patientUsers.get(id) ?? null;
    },
  } as unknown as IUserRepository;

  const appointmentRepository = {
    async findDoctorAppointments() {
      return [];
    },
  } as unknown as IAppointmentRepository;

  const doctorReportRepository = {} as unknown as IDoctorReportRepository;
  const storageService = {
    async getSignedUrl(key: string) {
      return `https://cdn.example/${key}`;
    },
  } as unknown as IStorageService;

  const service = new DoctorService(
    doctorRepository,
    userRepository,
    appointmentRepository,
    primaryDoctorRepository,
    doctorReportRepository,
    storageService
  );

  return {
    patientId: patientId.toString(),
    otherPatientId: otherPatientId.toString(),
    doctorAId: doctorAId.toString(),
    doctorBId: doctorBId.toString(),
    relStore,
    primaryDoctorRepository,
    appointmentRepository,
    service,
  };
};

test("PrimaryDoctor Zod validators validate ObjectIds and consent options", () => {
  assert.equal(
    requestPrimaryDoctorSchema.safeParse({
      doctorId: new Types.ObjectId().toString(),
      sharePregnancyDetails: true,
      shareMedicalRecordsConsent: false,
    }).success,
    true
  );
  assert.equal(requestPrimaryDoctorSchema.safeParse({ doctorId: "bad" }).success, false);
  assert.equal(primaryRequestIdParamSchema.safeParse({ requestId: "bad" }).success, false);
  assert.equal(
    respondPrimaryDoctorRequestSchema.safeParse({ action: "decline", reason: "Full roster" }).success,
    true
  );
  assert.equal(updatePrimaryDoctorConsentSchema.safeParse({}).success, false);
});

test("Scenarios 1-5 & 8 & 12: Request, duplicate prevention, doctor pregnancy EDD view, accept, overlap block, end & re-request", async () => {
  const h = makeHarness();

  // Scenario 1: Patient sends valid request
  const created = await h.service.requestPrimaryDoctor(h.patientId, h.doctorAId, {
    sharePregnancyDetails: true,
    shareMedicalRecordsConsent: false,
  });
  assert.equal(created.status, "pending");
  assert.equal(created.doctorId, h.doctorAId);
  assert.equal(created.sharePregnancyDetails, true);
  assert.equal(created.shareMedicalRecordsConsent, false);

  // Scenario 2: Duplicate request to same OR different doctor while pending is blocked
  await assert.rejects(
    () => h.service.requestPrimaryDoctor(h.patientId, h.doctorAId),
    ConflictError
  );
  await assert.rejects(
    () => h.service.requestPrimaryDoctor(h.patientId, h.doctorBId),
    ConflictError
  );

  // Scenario 3: Doctor A receives pending request with gestational week, trimester & EDD (phone redacted while pending)
  const docRequests = await h.service.getDoctorPrimaryRequests(h.doctorAId, "pending");
  assert.equal(docRequests.length, 1);
  assert.equal(docRequests[0].patientPregnancyWeek, 20);
  assert.equal(docRequests[0].patientTrimester, 2);
  assert.ok(docRequests[0].patientEdd);
  assert.equal(docRequests[0].patientPhone, undefined);

  // Scenario 4: Doctor A accepts atomically
  const accepted = await h.service.respondToPrimaryRequest(h.doctorAId, created.id, {
    action: "accept",
  });
  assert.equal(accepted.status, "active");
  assert.ok(accepted.respondedAt);
  assert.equal(accepted.patientPhone, "+91-9811112222");

  // Re-accepting or declining an already active request throws ConflictError
  await assert.rejects(
    () => h.service.respondToPrimaryRequest(h.doctorAId, created.id, { action: "decline" }),
    ConflictError
  );

  // Scenario 5: Patient sees active relationship + doctor details + history
  const status = await h.service.getPatientPrimaryDoctor(h.patientId);
  assert.equal(status.status, "active");
  assert.equal(status.hasPrimaryDoctor, true);
  assert.equal(status.primaryDoctor?.userId, h.doctorAId);
  assert.equal(status.latestRelationshipStatus, "active");
  assert.ok((status.relationshipHistory ?? []).length >= 1);

  // Scenario 8: Patient cannot request Doctor B while active with Doctor A
  await assert.rejects(
    () => h.service.requestPrimaryDoctor(h.patientId, h.doctorBId),
    ConflictError
  );

  // Scenario 12: Patient ends existing relationship and requests Doctor B
  await h.service.removePrimaryDoctor(h.patientId);
  const afterEnd = await h.service.getPatientPrimaryDoctor(h.patientId);
  assert.equal(afterEnd.hasPrimaryDoctor, false);
  assert.equal(afterEnd.latestRelationshipStatus, "ended");

  const reqB = await h.service.requestPrimaryDoctor(h.patientId, h.doctorBId);
  assert.equal(reqB.status, "pending");
  assert.equal(reqB.doctorId, h.doctorBId);
});

test("Scenarios 6, 7, 9, 10, 11: Decline with reason, cancel pending, unauthorized doctor/patient rejection, concurrent accept safety", async () => {
  const h = makeHarness();

  // Request Doctor A, then Doctor A declines with reason -> Scenario 6
  const req1 = await h.service.requestPrimaryDoctor(h.patientId, h.doctorAId);
  // Scenario 9: Doctor B cannot accept/decline Doctor A's request
  await assert.rejects(
    () => h.service.respondToPrimaryRequest(h.doctorBId, req1.id, { action: "accept" }),
    ForbiddenError
  );

  const declined = await h.service.respondToPrimaryRequest(h.doctorAId, req1.id, {
    action: "decline",
    reason: "Full patient load this quarter",
  });
  assert.equal(declined.status, "declined");
  assert.equal(declined.rejectionReason, "Full patient load this quarter");

  const statusAfterDecline = await h.service.getPatientPrimaryDoctor(h.patientId);
  assert.equal(statusAfterDecline.hasPrimaryDoctor, false);
  assert.equal(statusAfterDecline.latestRelationshipStatus, "declined");
  assert.equal(
    statusAfterDecline.latestRelationship?.rejectionReason,
    "Full patient load this quarter"
  );

  // Scenario 7: Patient sends request to Doctor B, then cancels pending request
  const req2 = await h.service.requestPrimaryDoctor(h.patientId, h.doctorBId);
  const cancelRes = await h.service.cancelPrimaryDoctorRequest(h.patientId);
  assert.match(cancelRes.message, /cancelled/i);

  const statusAfterCancel = await h.service.getPatientPrimaryDoctor(h.patientId);
  assert.equal(statusAfterCancel.hasPendingRequest, false);
  assert.equal(statusAfterCancel.latestRelationshipStatus, "cancelled");

  // Scenario 10: Other patient has no access / sees none of patient's relationships
  const otherStatus = await h.service.getPatientPrimaryDoctor(h.otherPatientId);
  assert.equal(otherStatus.hasPrimaryDoctor, false);
  assert.equal(otherStatus.relationshipHistory?.length ?? 0, 0);

  // Scenario 11: Concurrent acceptance race condition (two doctors trying to accept simultaneously)
  const pendingForDocA = await h.service.requestPrimaryDoctor(h.patientId, h.doctorAId);
  // Simulate an older concurrent pending doc for Doctor B in store to test race guard at acceptance layer
  const extraPendingId = new Types.ObjectId();
  h.relStore.set(extraPendingId.toString(), {
    _id: extraPendingId,
    patientId: new Types.ObjectId(h.patientId),
    doctorId: new Types.ObjectId(h.doctorBId),
    doctorApplicationId: new Types.ObjectId(),
    status: "pending",
    requestedAt: new Date(),
    sharePregnancyDetails: true,
    shareMedicalRecordsConsent: false,
    history: [{ event: "PRIMARY_REQUESTED", timestamp: new Date() }],
    createdAt: new Date(),
    updatedAt: new Date(),
  } as unknown as IPrimaryDoctorRelationshipDocument);

  const [resA, resB] = await Promise.allSettled([
    h.service.respondToPrimaryRequest(h.doctorAId, pendingForDocA.id, { action: "accept" }),
    h.service.respondToPrimaryRequest(h.doctorBId, extraPendingId.toString(), { action: "accept" }),
  ]);

  const fulfilledCount = [resA, resB].filter((r) => r.status === "fulfilled").length;
  const rejectedCount = [resA, resB].filter((r) => r.status === "rejected").length;
  assert.equal(fulfilledCount, 1);
  assert.equal(rejectedCount, 1);
});

test("Consent enforcement: Primary doctor without shareMedicalRecordsConsent cannot access private medical records unless consented", async () => {
  const h = makeHarness();
  const req = await h.service.requestPrimaryDoctor(h.patientId, h.doctorAId, {
    sharePregnancyDetails: false,
    shareMedicalRecordsConsent: false,
  });
  await h.service.respondToPrimaryRequest(h.doctorAId, req.id, { action: "accept" });

  // Verify pregnancy summary respects sharePregnancyDetails: false
  const doctorActiveList = await h.service.getDoctorPrimaryRequests(h.doctorAId, "active");
  assert.equal(doctorActiveList[0].patientPregnancyWeek, undefined);
  assert.equal(doctorActiveList[0].patientEdd, undefined);

  const recordId = new Types.ObjectId().toString();
  const mockMedicalRepo = {
    async findById() {
      return {
        _id: new Types.ObjectId(recordId),
        patientId: new Types.ObjectId(h.patientId),
        title: "Sensitive Blood Work",
        category: "blood_test",
        documentDate: new Date(),
        fileName: "lab.pdf",
        originalFileName: "lab.pdf",
        mimeType: "application/pdf",
        fileSize: 120,
        storageKey: "medical-records/p/lab.pdf",
        storageProvider: "b2",
        createdAt: new Date(),
        updatedAt: new Date(),
      } as unknown as IMedicalRecordDocument;
    },
  } as unknown as IMedicalRecordRepository;

  const medicalService = new MedicalRecordService(
    mockMedicalRepo,
    h.primaryDoctorRepository,
    h.appointmentRepository,
    new B2StorageService()
  );

  // Without consent -> Forbidden
  await assert.rejects(
    () => medicalService.getRecordById({ userId: h.doctorAId, role: "doctor" }, recordId),
    ForbiddenError
  );

  // Patient grants consent -> Allowed
  await h.service.updatePrimaryDoctorConsent(h.patientId, {
    shareMedicalRecordsConsent: true,
    sharePregnancyDetails: true,
  });
  const docRecord = await medicalService.getRecordById(
    { userId: h.doctorAId, role: "doctor" },
    recordId
  );
  assert.equal(docRecord.id, recordId);

  // If relationship wasn't there, Patient A sees NotFound for unrelated record if wrong owner
  await assert.rejects(
    () => medicalService.getRecordById({ userId: h.otherPatientId, role: "user" }, recordId),
    NotFoundError
  );
});

test("Primary Doctor routes enforce role authorization (isUser vs isDoctor) and ObjectId validation", async () => {
  const app = express();
  app.use(express.json());
  app.use("/api/auth", authRoutes);
  app.use("/api/doctor", doctorRoutes);
  app.use(errorMiddleware);

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, resolve));
  const address = server.address();
  const port = typeof address === "object" && address ? address.port : 0;

  const authBase = `http://127.0.0.1:${port}/api/auth`;
  const doctorBase = `http://127.0.0.1:${port}/api/doctor`;

  const patientToken = generateAccessToken(new Types.ObjectId().toString(), "user");
  const doctorToken = generateAccessToken(new Types.ObjectId().toString(), "doctor");
  const adminToken = generateAccessToken(new Types.ObjectId().toString(), "admin");

  try {
    // Unauthenticated
    assert.equal((await fetch(`${authBase}/primary-doctor`)).status, 401);
    assert.equal((await fetch(`${doctorBase}/primary-requests`)).status, 401);

    // Doctor/Admin blocked from patient primary doctor endpoints
    assert.equal(
      (await fetch(`${authBase}/primary-doctor`, { headers: { Authorization: `Bearer ${doctorToken}` } })).status,
      403
    );
    assert.equal(
      (await fetch(`${authBase}/primary-doctor/request`, {
        method: "POST",
        headers: { Authorization: `Bearer ${adminToken}`, "Content-Type": "application/json" },
        body: JSON.stringify({ doctorId: new Types.ObjectId().toString() }),
      })).status,
      403
    );

    // Patient/Admin blocked from doctor primary-requests endpoints
    assert.equal(
      (await fetch(`${doctorBase}/primary-requests`, { headers: { Authorization: `Bearer ${patientToken}` } })).status,
      403
    );
    assert.equal(
      (await fetch(`${doctorBase}/primary-requests/${new Types.ObjectId().toString()}/respond`, {
        method: "POST",
        headers: { Authorization: `Bearer ${patientToken}`, "Content-Type": "application/json" },
        body: JSON.stringify({ action: "accept" }),
      })).status,
      403
    );

    // Invalid ObjectId validation -> 400
    assert.equal(
      (await fetch(`${authBase}/primary-doctor/request`, {
        method: "POST",
        headers: { Authorization: `Bearer ${patientToken}`, "Content-Type": "application/json" },
        body: JSON.stringify({ doctorId: "invalid-id" }),
      })).status,
      400
    );
    assert.equal(
      (await fetch(`${doctorBase}/primary-requests/invalid-id/respond`, {
        method: "POST",
        headers: { Authorization: `Bearer ${doctorToken}`, "Content-Type": "application/json" },
        body: JSON.stringify({ action: "accept" }),
      })).status,
      400
    );
  } finally {
    await new Promise<void>((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve()))
    );
  }
});
