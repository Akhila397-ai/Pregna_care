import test from "node:test";
import assert from "node:assert/strict";
import { Types } from "mongoose";
import express from "express";
import http from "node:http";

import { DoctorService } from "../src/services/doctor/implementation/doctor.service.js";
import { IPrimaryDoctorRelationshipDocument } from "../src/models/primaryDoctorRelationship.model.js";
import { generateAccessToken } from "../src/utils/jwt.js";
import doctorRoutes from "../src/routes/doctor.routes.js";
import { errorMiddleware } from "../src/middleware/error.middleware.js";
import { ForbiddenError } from "../src/shared/errors/AppError.js";
import type { IDoctorRepository } from "../src/repositories/doctor/interface/IDoctor.repository.js";
import type { IUserRepository } from "../src/repositories/auth/interface/IUser.repository.js";
import type { IAppointmentRepository } from "../src/repositories/appointment/interface/IAppointment.repository.js";
import type { IPrimaryDoctorRepository } from "../src/repositories/primaryDoctor/interface/IPrimaryDoctor.repository.js";
import type { IDoctorReportRepository } from "../src/repositories/doctorReport/interface/IDoctorReport.repository.js";
import type { IStorageService } from "../src/services/storage/interface/IStorage.service.js";
import type { ITestRecordRepository } from "../src/repositories/testRecord/interface/ITestRecord.repository.js";
import type { IMedicalRecordRepository } from "../src/repositories/medicalRecord/interface/IMedicalRecord.repository.js";
import type { ICareRepository } from "../src/repositories/care/interface/ICare.repository.js";
import { medicalRecordQuerySchema } from "../src/validators/medicalRecord.validator.js";

const makeHarness = () => {
  const doctorAId = new Types.ObjectId();
  const doctorBId = new Types.ObjectId();
  const patientAId = new Types.ObjectId(); // Active primary w/ Doctor A, NO appointments, full consent
  const patientBId = new Types.ObjectId(); // Active primary w/ Doctor A, HAS appointments, medical records consent OFF
  const patientCId = new Types.ObjectId(); // Active primary w/ Doctor B only
  const patientDId = new Types.ObjectId(); // Pending w/ Doctor A (must NOT appear in active list)

  const lmpWeek10 = new Date(Date.now() - 72 * 24 * 60 * 60 * 1000); // Trimester 1 (~10w)
  const lmpWeek22 = new Date(Date.now() - 156 * 24 * 60 * 60 * 1000); // Trimester 2 (~22w)

  const patients = new Map<string, Record<string, unknown>>([
    [
      patientAId.toString(),
      {
        _id: patientAId,
        name: "Aarti Sharma",
        fullName: "Aarti Sharma",
        email: "aarti@pregna.test",
        phone: "+91-9810000001",
        onboardingType: "pregnant",
        lmpDate: lmpWeek10,
        cycleLength: 28,
        periodLength: 5,
        emergencyContacts: [{ name: "Rahul", phone: "9810000099", relation: "Spouse" }],
        createdAt: new Date("2026-01-10T00:00:00Z"),
      },
    ],
    [
      patientBId.toString(),
      {
        _id: patientBId,
        name: "Bhavna Patel",
        fullName: "Bhavna Patel",
        email: "bhavna@pregna.test",
        phone: "+91-9810000002",
        onboardingType: "pregnant",
        lmpDate: lmpWeek22,
        cycleLength: 29,
        periodLength: 4,
        emergencyContacts: [],
        createdAt: new Date("2026-01-15T00:00:00Z"),
      },
    ],
    [
      patientCId.toString(),
      {
        _id: patientCId,
        name: "Chitra Verma",
        fullName: "Chitra Verma",
        email: "chitra@pregna.test",
        onboardingType: "pregnant",
        lmpDate: lmpWeek22,
        emergencyContacts: [],
        createdAt: new Date("2026-02-01T00:00:00Z"),
      },
    ],
    [
      patientDId.toString(),
      {
        _id: patientDId,
        name: "Divya Pending",
        fullName: "Divya Pending",
        email: "divya@pregna.test",
        onboardingType: "pregnant",
        lmpDate: lmpWeek10,
        emergencyContacts: [],
        createdAt: new Date("2026-02-05T00:00:00Z"),
      },
    ],
  ]);

  const relAAId = new Types.ObjectId();
  const relABId = new Types.ObjectId();
  const relBCId = new Types.ObjectId();
  const relADId = new Types.ObjectId();

  const relationships: Array<Record<string, unknown>> = [
    {
      _id: relAAId,
      patientId: patients.get(patientAId.toString()),
      doctorId: doctorAId,
      status: "active",
      requestedAt: new Date("2026-03-01T09:00:00Z"),
      respondedAt: new Date("2026-03-01T10:00:00Z"),
      createdAt: new Date("2026-03-01T09:00:00Z"),
      sharePregnancyDetails: true,
      shareMedicalRecordsConsent: true,
      history: [],
    },
    {
      _id: relABId,
      patientId: patients.get(patientBId.toString()),
      doctorId: doctorAId,
      status: "active",
      requestedAt: new Date("2026-03-02T09:00:00Z"),
      respondedAt: new Date("2026-03-02T11:00:00Z"),
      createdAt: new Date("2026-03-02T09:00:00Z"),
      sharePregnancyDetails: true,
      shareMedicalRecordsConsent: false,
      history: [],
    },
    {
      _id: relBCId,
      patientId: patients.get(patientCId.toString()),
      doctorId: doctorBId,
      status: "active",
      requestedAt: new Date("2026-03-03T09:00:00Z"),
      respondedAt: new Date("2026-03-03T11:00:00Z"),
      createdAt: new Date("2026-03-03T09:00:00Z"),
      sharePregnancyDetails: true,
      shareMedicalRecordsConsent: true,
      history: [],
    },
    {
      _id: relADId,
      patientId: patients.get(patientDId.toString()),
      doctorId: doctorAId,
      status: "pending",
      requestedAt: new Date("2026-03-04T09:00:00Z"),
      createdAt: new Date("2026-03-04T09:00:00Z"),
      sharePregnancyDetails: true,
      shareMedicalRecordsConsent: false,
      history: [],
    },
  ];

  const futureDate = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);
  const pastDate = new Date("2026-03-10T10:00:00Z");

  // Appointments ONLY for Patient B (w/ Doctor A) and Patient C (w/ Doctor B). Patient A has ZERO appointments.
  const appointments: Array<Record<string, unknown>> = [
    {
      _id: new Types.ObjectId(),
      patientId: patientBId,
      doctorId: doctorAId,
      appointmentDate: futureDate,
      timeSlot: "10:30 AM",
      appointmentType: "antenatal_checkup",
      consultationMode: "in_person",
      reason: "Routine anomaly review",
      status: "scheduled",
      createdAt: new Date("2026-03-15T08:00:00Z"),
    },
    {
      _id: new Types.ObjectId(),
      patientId: patientBId,
      doctorId: doctorAId,
      appointmentDate: pastDate,
      timeSlot: "09:00 AM",
      appointmentType: "consultation",
      consultationMode: "online",
      reason: "First check-in",
      status: "completed",
      consultationNotes: "Vitals stable for Bhavna.",
      consultationVisibility: "shared_with_patient",
      completedAt: new Date("2026-03-10T09:30:00Z"),
      createdAt: new Date("2026-03-08T08:00:00Z"),
    },
    {
      _id: new Types.ObjectId(),
      patientId: patientCId,
      doctorId: doctorBId,
      appointmentDate: futureDate,
      timeSlot: "04:00 PM",
      appointmentType: "consultation",
      status: "scheduled",
      createdAt: new Date("2026-03-16T08:00:00Z"),
    },
  ];

  const tests: Array<Record<string, unknown>> = [
    {
      _id: new Types.ObjectId(),
      patientId: patientAId,
      doctorId: doctorAId,
      testName: "Early NT Scan",
      testType: "nt_scan",
      testDate: new Date("2026-04-01T00:00:00Z"),
      hospitalName: "Care Diagnostics",
      status: "results_available",
      resultsSummary: "Normal nuchal translucency for Aarti.",
      report: {
        fileName: "nt.pdf",
        originalFileName: "nt-aarti.pdf",
        fileKey: "tests/nt-aarti.pdf",
        mimeType: "application/pdf",
        fileSize: 2048,
        uploadedAt: new Date("2026-04-02T12:00:00Z"),
      },
      reminder: { enabled: false },
      createdAt: new Date("2026-03-20T10:00:00Z"),
      updatedAt: new Date("2026-04-02T12:00:00Z"),
    },
    {
      _id: new Types.ObjectId(),
      patientId: patientBId,
      doctorId: doctorAId,
      testName: "Oral GTT Screening",
      testType: "gtt",
      testDate: futureDate,
      hospitalName: "Metro Lab",
      status: "scheduled",
      reminder: { enabled: true, reminderTime: "08:00" },
      createdAt: new Date("2026-03-25T10:00:00Z"),
      updatedAt: new Date("2026-03-25T10:00:00Z"),
    },
  ];

  const medicalRecords: Array<Record<string, unknown>> = [
    {
      _id: new Types.ObjectId(),
      patientId: patientAId,
      title: "Aarti Week 9 Blood Panel",
      category: "blood_test",
      description: "CBC + Thyroid baseline",
      documentDate: new Date("2026-03-12T00:00:00Z"),
      fileName: "cbc-aarti.pdf",
      originalFileName: "cbc-aarti.pdf",
      mimeType: "application/pdf",
      fileSize: 4096,
      storageKey: "records/cbc-aarti.pdf",
      storageProvider: "b2",
      createdAt: new Date("2026-03-12T10:00:00Z"),
      updatedAt: new Date("2026-03-12T10:00:00Z"),
    },
    {
      _id: new Types.ObjectId(),
      patientId: patientBId,
      title: "Bhavna Confidential Scan",
      category: "ultrasound",
      documentDate: new Date("2026-03-14T00:00:00Z"),
      fileName: "usg-bhavna.pdf",
      originalFileName: "usg-bhavna.pdf",
      mimeType: "application/pdf",
      fileSize: 5120,
      storageKey: "records/usg-bhavna.pdf",
      storageProvider: "b2",
      createdAt: new Date("2026-03-14T10:00:00Z"),
      updatedAt: new Date("2026-03-14T10:00:00Z"),
    },
  ];

  const consultationNotes: Array<Record<string, unknown>> = [
    {
      _id: new Types.ObjectId(),
      patientId: patientAId,
      doctorId: doctorAId,
      consultationDate: new Date("2026-03-18T11:00:00Z"),
      summary: "Baseline folic acid assessment for Aarti.",
      visibility: "shared_with_patient",
      createdAt: new Date("2026-03-18T11:00:00Z"),
      updatedAt: new Date("2026-03-18T11:00:00Z"),
    },
    {
      _id: new Types.ObjectId(),
      patientId: patientBId,
      doctorId: doctorAId,
      consultationDate: new Date("2026-03-19T11:00:00Z"),
      summary: "Iron supplement review for Bhavna.",
      visibility: "private",
      createdAt: new Date("2026-03-19T11:00:00Z"),
      updatedAt: new Date("2026-03-19T11:00:00Z"),
    },
  ];

  const prescriptions: Array<Record<string, unknown>> = [
    {
      _id: new Types.ObjectId(),
      patientId: patientAId,
      doctorId: doctorAId,
      prescriptionDate: new Date("2026-03-18T11:30:00Z"),
      medications: [
        {
          medicationName: "Folic Acid 5mg",
          dosage: "5mg",
          frequency: "Once daily",
          duration: "90 days",
        },
      ],
      status: "active",
      visibility: "shared_with_patient",
      createdAt: new Date("2026-03-18T11:30:00Z"),
      updatedAt: new Date("2026-03-18T11:30:00Z"),
    },
  ];

  const followUps: Array<Record<string, unknown>> = [
    {
      _id: new Types.ObjectId(),
      patientId: patientBId,
      doctorId: doctorAId,
      title: "Repeat Hemoglobin Check",
      description: "Recheck Hb after 4 weeks of oral iron.",
      timeframe: "4 weeks",
      status: "pending",
      visibility: "shared_with_patient",
      createdAt: new Date("2026-03-21T09:00:00Z"),
      updatedAt: new Date("2026-03-21T09:00:00Z"),
    },
  ];

  const extractId = (val: unknown): string => {
    if (typeof val === "object" && val !== null && "_id" in val) {
      return String((val as { _id: unknown })._id);
    }
    return String(val ?? "");
  };

  const primaryDoctorRepo = {
    findRequestsForDoctor: async (doctorId: string, status?: string) =>
      relationships.filter(
        (r) =>
          extractId(r.doctorId) === doctorId &&
          (!status || status === "all" || r.status === status)
      ) as unknown as IPrimaryDoctorRelationshipDocument[],
    findActiveRelationshipForDoctorAndPatient: async (
      doctorId: string,
      patientId: string
    ) =>
      (relationships.find(
        (r) =>
          extractId(r.doctorId) === doctorId &&
          extractId(r.patientId) === patientId &&
          r.status === "active"
      ) ?? null) as unknown as IPrimaryDoctorRelationshipDocument | null,
  } as unknown as IPrimaryDoctorRepository;

  const appointmentRepo = {
    findDoctorAppointments: async (doctorId: string) =>
      appointments.filter((a) => extractId(a.doctorId) === doctorId),
  } as unknown as IAppointmentRepository;

  const testRecordRepo = {
    findPaginated: async (filter: {
      page: number;
      limit: number;
      patientId?: string;
      doctorId?: string;
    }) => {
      const matched = tests.filter(
        (t) =>
          (!filter.patientId || extractId(t.patientId) === filter.patientId) &&
          (!filter.doctorId || extractId(t.doctorId) === filter.doctorId)
      );
      return {
        items: matched,
        total: matched.length,
        summary: {
          total: matched.length,
          scheduled: matched.filter((t) => t.status === "scheduled").length,
          completed: matched.filter((t) => t.status === "completed").length,
          resultsAvailable: matched.filter((t) => t.status === "results_available").length,
          cancelled: 0,
        },
      };
    },
  } as unknown as ITestRecordRepository;

  const medicalRecordRepo = {
    findPaginatedByPatient: async (
      patientId: string,
      filter: { page: number; limit: number; category?: string; search?: string }
    ) => {
      let matched = medicalRecords.filter((r) => extractId(r.patientId) === patientId);
      if (filter.category) {
        matched = matched.filter((r) => r.category === filter.category);
      }
      if (filter.search) {
        const s = filter.search.toLowerCase();
        matched = matched.filter((r) => String(r.title).toLowerCase().includes(s));
      }
      return {
        items: matched,
        total: matched.length,
        summary: {
          totalDocuments: matched.length,
          ultrasoundCount: matched.filter((r) => r.category === "ultrasound").length,
          bloodTestCount: matched.filter((r) => r.category === "blood_test").length,
          recentUploadsCount: matched.length,
        },
      };
    },
  } as unknown as IMedicalRecordRepository;

  const careRepo = {
    findConsultationsForDoctor: async (
      doctorId: string,
      filter?: { patientId?: string }
    ) =>
      consultationNotes.filter(
        (n) =>
          extractId(n.doctorId) === doctorId &&
          (!filter?.patientId || extractId(n.patientId) === filter.patientId)
      ),
    findPrescriptionsForDoctor: async (
      doctorId: string,
      filter?: { patientId?: string }
    ) =>
      prescriptions.filter(
        (p) =>
          extractId(p.doctorId) === doctorId &&
          (!filter?.patientId || extractId(p.patientId) === filter.patientId)
      ),
    findFollowUpsForDoctor: async (
      doctorId: string,
      filter?: { patientId?: string }
    ) =>
      followUps.filter(
        (f) =>
          extractId(f.doctorId) === doctorId &&
          (!filter?.patientId || extractId(f.patientId) === filter.patientId)
      ),
  } as unknown as ICareRepository;

  const doctorService = new DoctorService(
    {} as IDoctorRepository,
    {} as IUserRepository,
    appointmentRepo,
    primaryDoctorRepo,
    {} as IDoctorReportRepository,
    {} as IStorageService,
    testRecordRepo,
    medicalRecordRepo,
    careRepo
  );

  return {
    doctorService,
    doctorAId: doctorAId.toString(),
    doctorBId: doctorBId.toString(),
    patientAId: patientAId.toString(),
    patientBId: patientBId.toString(),
    patientCId: patientCId.toString(),
    patientDId: patientDId.toString(),
    relationships,
  };
};

test("1 & 2. Doctor sees only active primary patients and includes patients with zero appointments", async () => {
  const { doctorService, doctorAId, patientAId, patientBId, patientCId, patientDId } =
    makeHarness();

  const res = await doctorService.getMyPrimaryPatients(doctorAId, {
    page: 1,
    limit: 10,
    trimester: "all",
  });

  const ids = res.items.map((item) => item.patientId);
  assert.ok(ids.includes(patientAId), "Patient A with zero appointments must appear");
  assert.ok(ids.includes(patientBId), "Patient B with active relationship must appear");
  assert.ok(!ids.includes(patientCId), "Doctor B's patient must not appear");
  assert.ok(!ids.includes(patientDId), "Pending request must not appear in My Patients");
  assert.equal(res.trimesterCounts.all, 2);

  const aarti = res.items.find((i) => i.patientId === patientAId)!;
  assert.equal(aarti.lastConsultationDate, null);
  assert.equal(aarti.nextAppointment, null);
  assert.equal(aarti.latestReportStatus, "results_available");

  const bhavna = res.items.find((i) => i.patientId === patientBId)!;
  assert.equal(bhavna.pendingInvestigationsCount, 1);
  assert.ok(bhavna.nextAppointment, "Patient B's upcoming appointment should surface");
  assert.equal(bhavna.latestReportStatus, "consent_required");
});

test("3, 4 & 5. Individual patient dashboards are strictly isolated between Patient A and Patient B", async () => {
  const { doctorService, doctorAId, patientAId, patientBId } = makeHarness();

  const overviewA = await doctorService.getMyPatientOverview(doctorAId, patientAId);
  const overviewB = await doctorService.getMyPatientOverview(doctorAId, patientBId);

  assert.equal(overviewA.patient.name, "Aarti Sharma");
  assert.equal(overviewA.stats.totalAppointments, 0);
  assert.equal(overviewA.stats.sharedMedicalRecords, 1);

  assert.equal(overviewB.patient.name, "Bhavna Patel");
  assert.equal(overviewB.stats.totalAppointments, 2);
  assert.equal(overviewB.stats.pendingTests, 1);

  const aptsA = await doctorService.getMyPatientAppointments(doctorAId, patientAId);
  const aptsB = await doctorService.getMyPatientAppointments(doctorAId, patientBId);
  assert.equal(aptsA.length, 0);
  assert.equal(aptsB.length, 2);
  assert.ok(aptsB.every((apt) => apt.patientId === patientBId));

  const careA = await doctorService.getMyPatientConsultations(doctorAId, patientAId);
  const careB = await doctorService.getMyPatientConsultations(doctorAId, patientBId);
  assert.equal(careA.prescriptions.length, 1);
  assert.equal(careA.followUpRecommendations.length, 0);
  assert.equal(careB.prescriptions.length, 0);
  assert.equal(careB.followUpRecommendations.length, 1);
});

test("6. Unauthorized doctor is blocked (403 ForbiddenError) from accessing another doctor's patient", async () => {
  const { doctorService, doctorAId, doctorBId, patientAId, patientCId, patientDId } =
    makeHarness();

  await assert.rejects(
    () => doctorService.getMyPatientOverview(doctorBId, patientAId),
    ForbiddenError
  );
  await assert.rejects(
    () => doctorService.getMyPatientAppointments(doctorBId, patientAId),
    ForbiddenError
  );
  await assert.rejects(
    () =>
      doctorService.getMyPatientMedicalRecords(
        doctorBId,
        patientAId,
        medicalRecordQuerySchema.parse({})
      ),
    ForbiddenError
  );
  await assert.rejects(
    () => doctorService.getMyPatientConsultations(doctorAId, patientCId),
    ForbiddenError
  );
  await assert.rejects(
    () => doctorService.getMyPatientCareTimeline(doctorAId, patientDId),
    ForbiddenError
  );
});

test("7. Consent flags gate medical records and pregnancy details", async () => {
  const { doctorService, doctorAId, patientAId, patientBId, relationships } =
    makeHarness();

  const recordsA = await doctorService.getMyPatientMedicalRecords(
    doctorAId,
    patientAId,
    medicalRecordQuerySchema.parse({})
  );
  assert.equal(recordsA.consentGranted, true);
  assert.equal(recordsA.records?.items.length, 1);
  assert.equal(recordsA.records?.items[0].title, "Aarti Week 9 Blood Panel");

  const recordsB = await doctorService.getMyPatientMedicalRecords(
    doctorAId,
    patientBId,
    medicalRecordQuerySchema.parse({})
  );
  assert.equal(recordsB.consentGranted, false);
  assert.equal(recordsB.records, null);

  // Revoke sharePregnancyDetails on Patient A
  relationships[0].sharePregnancyDetails = false;
  const overviewNoPreg = await doctorService.getMyPatientOverview(doctorAId, patientAId);
  assert.equal(overviewNoPreg.patient.sharePregnancyDetails, false);
  assert.equal(overviewNoPreg.patient.pregnancyWeek, undefined);
  assert.equal(overviewNoPreg.patient.trimester, undefined);
  assert.equal(overviewNoPreg.patient.edd, undefined);
});

test("8. Search, trimester filters, and pagination work across My Patients", async () => {
  const { doctorService, doctorAId, patientAId, patientBId } = makeHarness();

  const searchRes = await doctorService.getMyPrimaryPatients(doctorAId, {
    page: 1,
    limit: 10,
    search: "bhavna",
    trimester: "all",
  });
  assert.equal(searchRes.items.length, 1);
  assert.equal(searchRes.items[0].patientId, patientBId);

  const trimester1Res = await doctorService.getMyPrimaryPatients(doctorAId, {
    page: 1,
    limit: 10,
    trimester: "1",
  });
  assert.equal(trimester1Res.items.length, 1);
  assert.equal(trimester1Res.items[0].patientId, patientAId);
  assert.equal(trimester1Res.trimesterCounts.trimester1, 1);
  assert.equal(trimester1Res.trimesterCounts.trimester2, 1);

  const pagedRes = await doctorService.getMyPrimaryPatients(doctorAId, {
    page: 2,
    limit: 1,
    trimester: "all",
  });
  assert.equal(pagedRes.items.length, 1);
  assert.equal(pagedRes.pagination.total, 2);
  assert.equal(pagedRes.pagination.totalPages, 2);
  assert.equal(pagedRes.pagination.hasPrevPage, true);
  assert.equal(pagedRes.pagination.hasNextPage, false);
});

test("9. Care timeline builds persisted patient-isolated chronology newest-first", async () => {
  const { doctorService, doctorAId, patientAId, patientBId } = makeHarness();

  const timelineA = await doctorService.getMyPatientCareTimeline(doctorAId, patientAId);
  assert.ok(timelineA.some((e) => e.eventType === "relationship"));
  assert.ok(timelineA.some((e) => e.eventType === "test_results"));
  assert.ok(timelineA.some((e) => e.eventType === "medical_record"));
  assert.ok(timelineA.some((e) => e.eventType === "prescription"));
  assert.ok(!timelineA.some((e) => e.title.includes("Oral GTT")));

  for (let i = 1; i < timelineA.length; i++) {
    assert.ok(
      new Date(timelineA[i - 1].date).getTime() >= new Date(timelineA[i].date).getTime(),
      "Timeline must be sorted newest first"
    );
  }

  // Patient B has consent false, so medical_record events must not appear in B's timeline
  const timelineB = await doctorService.getMyPatientCareTimeline(doctorAId, patientBId);
  assert.ok(!timelineB.some((e) => e.eventType === "medical_record"));
  assert.ok(timelineB.some((e) => e.eventType === "follow_up"));
  assert.ok(timelineB.some((e) => e.eventType === "appointment"));
});

test("10. Express route authentication, role guard, and patientId ObjectId validation", async () => {
  const app = express();
  app.use(express.json());
  app.use("/api/doctor", doctorRoutes);
  app.use(errorMiddleware);

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, resolve));

  try {
    const addr = server.address() as { port: number };
    const baseUrl = `http://127.0.0.1:${addr.port}/api/doctor`;

    // Unauthenticated
    const unauthRes = await fetch(`${baseUrl}/patients`);
    assert.equal(unauthRes.status, 401);

    // Patient role forbidden from doctor endpoints
    const patientToken = generateAccessToken(new Types.ObjectId().toString(), "user");
    const wrongRoleRes = await fetch(`${baseUrl}/patients`, {
      headers: { Authorization: `Bearer ${patientToken}` },
    });
    assert.equal(wrongRoleRes.status, 403);

    // Doctor with invalid patientId ObjectId gets 400
    const doctorToken = generateAccessToken(new Types.ObjectId().toString(), "doctor");
    const badIdRes = await fetch(`${baseUrl}/patients/not-a-valid-id`, {
      headers: { Authorization: `Bearer ${doctorToken}` },
    });
    assert.equal(badIdRes.status, 400);
  } finally {
    await new Promise<void>((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve()))
    );
  }
});
