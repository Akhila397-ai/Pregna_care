import test from "node:test";
import assert from "node:assert/strict";
import { Types } from "mongoose";
import express from "express";
import http from "node:http";

import type { IAppointmentDocument } from "../src/models/appointment.model.js";
import type { IConsultationNoteDocument } from "../src/models/consultationNote.model.js";
import type { IFollowUpRecommendationDocument } from "../src/models/followUpRecommendation.model.js";
import type { IMedicalRecordDocument } from "../src/models/medicalRecord.model.js";
import type { IPrescriptionDocument } from "../src/models/prescription.model.js";
import type { IPrimaryDoctorRelationshipDocument } from "../src/models/primaryDoctorRelationship.model.js";
import type { ITestRecordDocument } from "../src/models/testRecord.model.js";
import type { ITestRequestDocument } from "../src/models/testRequest.model.js";
import { buildUnifiedCareTimeline } from "../src/services/care/implementation/careTimeline.helper.js";
import { buildPregnancyMilestones, calculatePregnancyDetails } from "../src/utils/pregnancyCalculator.js";
import { CareService } from "../src/services/care/implementation/care.service.js";
import { generateAccessToken } from "../src/utils/jwt.js";
import { errorMiddleware } from "../src/middleware/error.middleware.js";
import patientCareRoutes from "../src/routes/patientCare.routes.js";
import doctorCareRoutes from "../src/routes/doctorCare.routes.js";
import { ForbiddenError } from "../src/shared/errors/AppError.js";
import type { ICareRepository } from "../src/repositories/care/interface/ICare.repository.js";
import type { IPrimaryDoctorRepository } from "../src/repositories/primaryDoctor/interface/IPrimaryDoctor.repository.js";
import type { IAppointmentRepository } from "../src/repositories/appointment/interface/IAppointment.repository.js";
import type { IDoctorRepository } from "../src/repositories/doctor/interface/IDoctor.repository.js";
import type { ITestRecordRepository } from "../src/repositories/testRecord/interface/ITestRecord.repository.js";
import type { ITestRequestRepository } from "../src/repositories/testRequest/interface/ITestRequest.repository.js";
import type { IMedicalRecordRepository } from "../src/repositories/medicalRecord/interface/IMedicalRecord.repository.js";
import type { IScheduleRepository } from "../src/repositories/schedule/interface/ISchedule.repository.js";
import type { IUserRepository } from "../src/repositories/auth/interface/IUser.repository.js";
import type { IStorageService } from "../src/services/storage/interface/IStorage.service.js";

const NOW = new Date("2026-12-14T10:00:00.000Z");

const createRichCareData = () => {
  const patientId = new Types.ObjectId();
  const primaryDoctorId = new Types.ObjectId();
  const previousDoctorId = new Types.ObjectId();
  const unauthorizedDoctorId = new Types.ObjectId();
  const docAppId = new Types.ObjectId();

  // 20 weeks ago from NOW -> gestational week 20
  const lmpDate = new Date("2026-07-27T00:00:00.000Z");

  const relationships = [
    {
      _id: new Types.ObjectId(),
      patientId,
      doctorId: { _id: previousDoctorId, name: "Dr. Old Provider" },
      doctorApplicationId: {
        fullName: "Dr. Old Provider",
        specialization: "General Gynecology",
      },
      status: "ended",
      requestedAt: new Date("2026-08-01T09:00:00.000Z"),
      respondedAt: new Date("2026-08-02T09:00:00.000Z"),
      endedAt: new Date("2026-09-15T09:00:00.000Z"),
      sharePregnancyDetails: true,
      shareMedicalRecordsConsent: false,
      history: [
        {
          event: "PRIMARY_ACCEPTED",
          timestamp: new Date("2026-08-02T09:00:00.000Z"),
          note: "Connected with previous OB-GYN.",
        },
        {
          event: "PRIMARY_ENDED",
          timestamp: new Date("2026-09-15T09:00:00.000Z"),
          note: "Patient switched primary provider.",
        },
      ],
      createdAt: new Date("2026-08-01T09:00:00.000Z"),
    } as unknown as IPrimaryDoctorRelationshipDocument,
    {
      _id: new Types.ObjectId(),
      patientId,
      doctorId: { _id: primaryDoctorId, name: "Dr. Elena Carter" },
      doctorApplicationId: {
        _id: docAppId,
        fullName: "Dr. Elena Carter",
        specialization: "OB-GYN & Fetal Medicine",
      },
      status: "active",
      requestedAt: new Date("2026-09-16T09:00:00.000Z"),
      respondedAt: new Date("2026-09-17T09:00:00.000Z"),
      sharePregnancyDetails: true,
      shareMedicalRecordsConsent: true,
      history: [
        {
          event: "PRIMARY_CHANGED",
          timestamp: new Date("2026-09-17T09:00:00.000Z"),
          note: "Switched primary care provider.",
        },
        {
          event: "PRIMARY_ACCEPTED",
          timestamp: new Date("2026-09-17T10:00:00.000Z"),
          note: "Dr. Elena Carter became primary doctor.",
        },
      ],
      createdAt: new Date("2026-09-16T09:00:00.000Z"),
    } as unknown as IPrimaryDoctorRelationshipDocument,
  ];

  const appointments: IAppointmentDocument[] = [
    {
      _id: new Types.ObjectId(),
      patientId,
      doctorId: { _id: primaryDoctorId, name: "Dr. Elena Carter" },
      doctorApplicationId: { fullName: "Dr. Elena Carter", specialization: "OB-GYN" },
      appointmentDate: new Date("2026-10-05T00:00:00.000Z"),
      timeSlot: "10:00 AM",
      appointmentType: "antenatal_checkup",
      consultationMode: "in_person",
      status: "completed",
      completedAt: new Date("2026-10-05T11:00:00.000Z"),
      consultationNotes: "Private doctor note inside apt record.",
      consultationVisibility: "private",
      createdAt: new Date("2026-10-01T08:00:00.000Z"),
    } as unknown as IAppointmentDocument,
    {
      _id: new Types.ObjectId(),
      patientId,
      doctorId: { _id: primaryDoctorId, name: "Dr. Elena Carter" },
      doctorApplicationId: { fullName: "Dr. Elena Carter", specialization: "OB-GYN" },
      appointmentDate: new Date("2026-11-10T00:00:00.000Z"),
      timeSlot: "03:00 PM",
      status: "cancelled",
      cancelledAt: new Date("2026-11-09T12:00:00.000Z"),
      cancelReason: "Rescheduled by clinic availability",
      createdAt: new Date("2026-11-01T08:00:00.000Z"),
    } as unknown as IAppointmentDocument,
    {
      _id: new Types.ObjectId(),
      patientId,
      doctorId: { _id: primaryDoctorId, name: "Dr. Elena Carter" },
      doctorApplicationId: { fullName: "Dr. Elena Carter", specialization: "OB-GYN" },
      appointmentDate: new Date("2026-12-22T00:00:00.000Z"),
      timeSlot: "11:30 AM",
      appointmentType: "follow_up",
      status: "rescheduled",
      rescheduledAt: new Date("2026-12-13T12:00:00.000Z"),
      rescheduleHistory: [
        {
          previousAppointmentDate: new Date("2026-12-18T00:00:00.000Z"),
          previousTimeSlot: "09:30 AM",
          reason: "Patient travel conflict",
          changedBy: "doctor",
          changedAt: new Date("2026-12-13T12:00:00.000Z"),
        },
      ],
      createdAt: new Date("2026-12-01T08:00:00.000Z"),
    } as unknown as IAppointmentDocument,
  ];

  const consultations: IConsultationNoteDocument[] = [
    {
      _id: new Types.ObjectId(),
      patientId,
      doctorId: { _id: primaryDoctorId, name: "Dr. Elena Carter" },
      doctorApplicationId: { fullName: "Dr. Elena Carter", specialization: "OB-GYN" },
      consultationDate: new Date("2026-10-05T11:30:00.000Z"),
      consultationType: "routine_antenatal",
      summary: "Shared second-trimester antenatal summary.",
      diagnosis: "Healthy pregnancy progression",
      privateNotes: "CONFIDENTIAL INTERNAL NOTE — MUST NEVER REACH PATIENT",
      status: "finalized",
      visibility: "shared_with_patient",
      sharedAt: new Date("2026-10-05T12:00:00.000Z"),
      createdAt: new Date("2026-10-05T11:30:00.000Z"),
    } as unknown as IConsultationNoteDocument,
    {
      _id: new Types.ObjectId(),
      patientId,
      doctorId: { _id: primaryDoctorId, name: "Dr. Elena Carter" },
      doctorApplicationId: { fullName: "Dr. Elena Carter", specialization: "OB-GYN" },
      consultationDate: new Date("2026-10-20T11:30:00.000Z"),
      consultationType: "follow_up",
      summary: "INTERNAL UNSHARED CONSULTATION DRAFT",
      privateNotes: "Private draft observations",
      status: "draft",
      visibility: "private",
      createdAt: new Date("2026-10-20T11:30:00.000Z"),
    } as unknown as IConsultationNoteDocument,
  ];

  const linkedMedRecordId = new Types.ObjectId();
  const independentMedRecordId = new Types.ObjectId();
  const testRequestId = new Types.ObjectId();

  const testRequests: ITestRequestDocument[] = [
    {
      _id: testRequestId,
      patientId,
      doctorId: { _id: primaryDoctorId, name: "Dr. Elena Carter" },
      testName: "Anomaly Scan (TIFFA)",
      category: "ultrasound_scan",
      priority: "routine",
      fastingRequired: false,
      requestedDate: new Date("2026-12-05T00:00:00.000Z"),
      dueDate: new Date("2026-12-20T00:00:00.000Z"),
      status: "REVIEWED",
      submittedReports: [
        {
          medicalRecordId: linkedMedRecordId,
          fileName: "anomaly.pdf",
          originalFileName: "anomaly-scan-week20.pdf",
          mimeType: "application/pdf",
          fileSize: 2048,
          reportDate: new Date("2026-12-10T00:00:00.000Z"),
          uploadedAt: new Date("2026-12-10T14:00:00.000Z"),
          patientNotes: "Scanned at Apollo Diagnostics",
        },
      ],
      review: {
        reviewStatus: "reviewed",
        clinicalObservations: "PRIVATE CLINICAL OBSERVATION UNSHARED",
        sharedWithPatient: false,
        reviewedBy: primaryDoctorId,
        reviewedAt: new Date("2026-12-11T10:00:00.000Z"),
        additionalTestsRequired: false,
        followUpRecommended: false,
      },
      createdAt: new Date("2026-12-05T09:00:00.000Z"),
      updatedAt: new Date("2026-12-11T10:00:00.000Z"),
    } as unknown as ITestRequestDocument,
  ];

  const medicalRecords: IMedicalRecordDocument[] = [
    // Already represented by TestRequest.submittedReports -> must NOT duplicate upload event
    {
      _id: linkedMedRecordId,
      patientId,
      testRequestId,
      title: "Anomaly Scan Report",
      category: "ultrasound",
      originalFileName: "anomaly-scan-week20.pdf",
      documentDate: new Date("2026-12-10T00:00:00.000Z"),
      createdAt: new Date("2026-12-10T14:00:00.000Z"),
    } as unknown as IMedicalRecordDocument,
    // Independent patient medical document -> appears once
    {
      _id: independentMedRecordId,
      patientId,
      title: "External Thyroid Panel",
      category: "blood_test",
      originalFileName: "tsh-report.pdf",
      documentDate: new Date("2026-11-25T09:00:00.000Z"),
      createdAt: new Date("2026-11-25T09:00:00.000Z"),
    } as unknown as IMedicalRecordDocument,
  ];

  const prescriptions: IPrescriptionDocument[] = [
    {
      _id: new Types.ObjectId(),
      patientId,
      doctorId: { _id: primaryDoctorId, name: "Dr. Elena Carter" },
      doctorApplicationId: { fullName: "Dr. Elena Carter", specialization: "OB-GYN" },
      prescriptionDate: new Date("2026-12-06T09:00:00.000Z"),
      medications: [
        {
          medicationName: "Ferrous Ascorbate",
          dosage: "100 mg",
          frequency: "OD",
          duration: "30 days",
        },
      ],
      status: "cancelled",
      discontinueReason: "Gastric discomfort — switched formulation",
      discontinuedAt: new Date("2026-12-12T09:00:00.000Z"),
      visibility: "shared_with_patient",
      auditHistory: [
        {
          action: "discontinued",
          actorId: primaryDoctorId,
          actorName: "Dr. Elena Carter",
          timestamp: new Date("2026-12-12T09:00:00.000Z"),
          reason: "Gastric discomfort — switched formulation",
        },
      ],
      createdAt: new Date("2026-12-06T09:00:00.000Z"),
      updatedAt: new Date("2026-12-12T09:00:00.000Z"),
    } as unknown as IPrescriptionDocument,
    {
      _id: new Types.ObjectId(),
      patientId,
      doctorId: { _id: primaryDoctorId, name: "Dr. Elena Carter" },
      doctorApplicationId: { fullName: "Dr. Elena Carter", specialization: "OB-GYN" },
      prescriptionDate: new Date("2026-12-08T09:00:00.000Z"),
      medications: [
        {
          medicationName: "SECRET DRAFT MED",
          dosage: "50 mg",
          frequency: "OD",
          duration: "7 days",
        },
      ],
      status: "draft",
      visibility: "private",
      auditHistory: [],
      createdAt: new Date("2026-12-08T09:00:00.000Z"),
      updatedAt: new Date("2026-12-08T09:00:00.000Z"),
    } as unknown as IPrescriptionDocument,
  ];

  const followUps: IFollowUpRecommendationDocument[] = [
    {
      _id: new Types.ObjectId(),
      patientId,
      doctorId: { _id: primaryDoctorId, name: "Dr. Elena Carter" },
      doctorApplicationId: { fullName: "Dr. Elena Carter", specialization: "OB-GYN" },
      title: "Glucose Tolerance Screening Follow-Up",
      description: "Schedule GTT checkup between weeks 24-28",
      recommendedDate: new Date("2026-12-28T00:00:00.000Z"),
      status: "scheduled",
      visibility: "shared_with_patient",
      scheduleItemId: new Types.ObjectId(),
      createdAt: new Date("2026-12-07T09:00:00.000Z"),
    } as unknown as IFollowUpRecommendationDocument,
  ];

  return {
    patientId: patientId.toString(),
    primaryDoctorId: primaryDoctorId.toString(),
    unauthorizedDoctorId: unauthorizedDoctorId.toString(),
    lmpDate,
    relationships,
    appointments,
    consultations,
    testRequests,
    testRecords: [] as ITestRecordDocument[],
    medicalRecords,
    prescriptions,
    followUps,
  };
};

test("Step 7 (1-16): Shared timeline calculator reuses LMP engine cleanly without fabricating milestones", () => {
  const lmp = new Date("2026-07-27T00:00:00.000Z");
  const details = calculatePregnancyDetails(lmp, NOW);
  assert.equal(details.weeks, 20);
  assert.equal(details.trimester, 2);

  const milestones = buildPregnancyMilestones(lmp, NOW);
  const week20 = milestones.find((m) => m.week === 20);
  const week40 = milestones.find((m) => m.week === 40);
  assert.equal(week20?.status, "reached");
  assert.equal(week40?.status, "upcoming");
  assert.equal(week40?.isUpcoming, true);
});

test("Step 7 (1-16): Patient vs Doctor timeline privacy, consent, sorting, filters, pagination, and zero duplicate events", () => {
  const data = createRichCareData();

  // Patient Timeline Query (all events, newest first, page 1 limit 50)
  const patientRes = buildUnifiedCareTimeline(
    {
      viewer: "patient",
      patientId: data.patientId,
      lmpDate: data.lmpDate,
      sharePregnancyDetails: true,
      shareMedicalRecordsConsent: true,
      relationships: data.relationships,
      appointments: data.appointments,
      consultations: data.consultations.filter(
        (c) => c.visibility === "shared_with_patient"
      ),
      testRequests: data.testRequests,
      testRecords: data.testRecords,
      medicalRecords: data.medicalRecords,
      prescriptions: data.prescriptions.filter(
        (p) => p.visibility === "shared_with_patient" && p.status !== "draft"
      ),
      followUps: data.followUps.filter(
        (f) => f.visibility === "shared_with_patient"
      ),
      now: NOW,
    },
    { category: "all", sort: "newest", page: 1, limit: 50 }
  );

  // Deduplication check
  const patientIds = patientRes.items.map((i) => i.id);
  assert.equal(new Set(patientIds).size, patientIds.length);

  // Required categories appear
  assert.ok(patientRes.items.some((e) => e.eventType === "relationship_established"));
  assert.ok(patientRes.items.some((e) => e.eventType === "relationship_ended"));
  assert.ok(patientRes.items.some((e) => e.eventType === "relationship_changed"));
  assert.ok(patientRes.items.some((e) => e.eventType === "appointment_completed"));
  assert.ok(patientRes.items.some((e) => e.eventType === "appointment_cancelled"));
  assert.ok(patientRes.items.some((e) => e.eventType === "appointment_rescheduled"));
  assert.ok(patientRes.items.some((e) => e.eventType === "consultation_completed"));
  assert.ok(patientRes.items.some((e) => e.eventType === "test_requested"));
  assert.ok(patientRes.items.some((e) => e.eventType === "report_uploaded"));
  assert.ok(patientRes.items.some((e) => e.eventType === "report_reviewed"));
  assert.ok(patientRes.items.some((e) => e.eventType === "prescription_created"));
  assert.ok(patientRes.items.some((e) => e.eventType === "prescription_discontinued"));
  assert.ok(patientRes.items.some((e) => e.eventType === "follow_up_scheduled"));
  assert.ok(patientRes.items.some((e) => e.eventType === "pregnancy_milestone"));

  // Privacy assertions: unshared notes, draft prescriptions, unshared test review findings & privateNotes stripped!
  const serialized = JSON.stringify(patientRes);
  assert.equal(serialized.includes("CONFIDENTIAL INTERNAL NOTE"), false);
  assert.equal(serialized.includes("INTERNAL UNSHARED CONSULTATION DRAFT"), false);
  assert.equal(serialized.includes("PRIVATE CLINICAL OBSERVATION UNSHARED"), false);
  assert.equal(serialized.includes("SECRET DRAFT MED"), false);
  assert.equal(serialized.includes("Private doctor note inside apt record."), false);

  // Verify linked TestRequest report was NOT duplicated from MedicalRecords
  const anomalyUploads = patientRes.items.filter(
    (e) =>
      e.eventType === "report_uploaded" &&
      e.description.includes("anomaly-scan-week20.pdf")
  );
  assert.equal(anomalyUploads.length, 1);

  // Verify sorting (newest -> oldest descending)
  for (let i = 1; i < patientRes.items.length; i++) {
    assert.ok(
      new Date(patientRes.items[i - 1].timestamp).getTime() >=
        new Date(patientRes.items[i].timestamp).getTime()
    );
  }

  // Oldest sort & category filter & pagination
  const pagedAppointments = buildUnifiedCareTimeline(
    {
      viewer: "patient",
      patientId: data.patientId,
      lmpDate: data.lmpDate,
      sharePregnancyDetails: true,
      shareMedicalRecordsConsent: true,
      relationships: data.relationships,
      appointments: data.appointments,
      consultations: [],
      testRequests: [],
      testRecords: [],
      medicalRecords: [],
      prescriptions: [],
      followUps: [],
      now: NOW,
    },
    { category: "appointments", sort: "oldest", page: 1, limit: 2 }
  );
  assert.equal(pagedAppointments.items.length, 2);
  assert.equal(pagedAppointments.pagination.hasNextPage, true);
  assert.ok(
    new Date(pagedAppointments.items[0].timestamp).getTime() <=
      new Date(pagedAppointments.items[1].timestamp).getTime()
  );

  // Doctor consent revocation test: no MedicalRecord or pregnancy milestones when consent false
  const doctorConsentRestricted = buildUnifiedCareTimeline(
    {
      viewer: "doctor",
      patientId: data.patientId,
      lmpDate: data.lmpDate,
      sharePregnancyDetails: false,
      shareMedicalRecordsConsent: false,
      relationships: [data.relationships[1]],
      appointments: data.appointments,
      consultations: data.consultations,
      testRequests: data.testRequests,
      testRecords: data.testRecords,
      medicalRecords: data.medicalRecords,
      prescriptions: data.prescriptions,
      followUps: data.followUps,
      now: NOW,
    },
    { category: "all", sort: "newest", page: 1, limit: 50 }
  );

  assert.equal(doctorConsentRestricted.pregnancySummary.shared, false);
  assert.equal(
    doctorConsentRestricted.items.some((e) => e.category === "pregnancy_milestones"),
    false
  );
  assert.equal(
    doctorConsentRestricted.items.some((e) => e.sourceModule === "medical_record"),
    false
  );
  // Doctor sees authorized unshared clinical observations
  assert.equal(
    JSON.stringify(doctorConsentRestricted).includes("PRIVATE CLINICAL OBSERVATION UNSHARED"),
    true
  );
});

test("Step 7 Service & Express RBAC: authorizes patient/primary doctor, blocks unrelated doctor, and rejects bad query params", async () => {
  const data = createRichCareData();

  const careService = new CareService(
    {
      findConsultationsForPatientShared: async () =>
        data.consultations.filter((c) => c.visibility === "shared_with_patient"),
      findConsultationsForDoctor: async () => data.consultations,
      findPrescriptionsForPatientShared: async () =>
        data.prescriptions.filter(
          (p) => p.visibility === "shared_with_patient" && p.status !== "draft"
        ),
      findPrescriptionsForDoctor: async () => data.prescriptions,
      findFollowUpsForPatientShared: async () => data.followUps,
      findFollowUpsForDoctor: async () => data.followUps,
    } as unknown as ICareRepository,
    {
      findPatientRelationshipHistory: async () => data.relationships,
      findActiveRelationshipForDoctorAndPatient: async (did: string, pid: string) =>
        did === data.primaryDoctorId && pid === data.patientId
          ? data.relationships[1]
          : null,
    } as unknown as IPrimaryDoctorRepository,
    {
      findPatientAppointments: async () => data.appointments,
      findDoctorAppointments: async () => data.appointments,
    } as unknown as IAppointmentRepository,
    {} as unknown as IDoctorRepository,
    {
      findPaginated: async () => ({ items: [] }),
    } as unknown as ITestRecordRepository,
    {} as unknown as IScheduleRepository,
    {
      findById: async (id: string) =>
        id === data.patientId
          ? { _id: new Types.ObjectId(data.patientId), lmpDate: data.lmpDate }
          : null,
    } as unknown as IUserRepository,
    {} as unknown as IStorageService,
    undefined,
    {
      findPaginated: async () => ({ items: data.testRequests }),
    } as unknown as ITestRequestRepository,
    {
      findPaginatedByPatient: async () => ({ items: data.medicalRecords }),
    } as unknown as IMedicalRecordRepository
  );

  const patientTimeline = await careService.getPatientPregnancyCareTimeline(
    data.patientId,
    { category: "all", sort: "newest", page: 1, limit: 20 }
  );
  assert.ok(patientTimeline.items.length > 0);
  assert.equal(patientTimeline.pregnancySummary.shared, true);

  await assert.rejects(
    () =>
      careService.getDoctorPatientCareTimeline(
        data.unauthorizedDoctorId,
        data.patientId,
        { category: "all", sort: "newest", page: 1, limit: 20 }
      ),
    (err: unknown) => err instanceof ForbiddenError
  );

  // Express RBAC & query validation check
  const app = express();
  app.use(express.json());
  app.use("/api/patient/care-overview", patientCareRoutes);
  app.use("/api/doctor/care", doctorCareRoutes);
  app.use(errorMiddleware);

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, resolve));
  const addr = server.address();
  const port = typeof addr === "object" && addr ? addr.port : 0;

  const patientToken = generateAccessToken(data.patientId, "user");
  const doctorToken = generateAccessToken(data.primaryDoctorId, "doctor");

  try {
    // Patient blocked from doctor timeline endpoint
    assert.equal(
      (
        await fetch(
          `http://127.0.0.1:${port}/api/doctor/care/patients/${data.patientId}/timeline`,
          { headers: { Authorization: `Bearer ${patientToken}` } }
        )
      ).status,
      403
    );

    // Doctor blocked from patient timeline endpoint
    assert.equal(
      (
        await fetch(
          `http://127.0.0.1:${port}/api/patient/care-overview/timeline`,
          { headers: { Authorization: `Bearer ${doctorToken}` } }
        )
      ).status,
      403
    );

    // Inverted date range returns 400
    assert.equal(
      (
        await fetch(
          `http://127.0.0.1:${port}/api/patient/care-overview/timeline?startDate=2026-12-20&endDate=2026-12-01`,
          { headers: { Authorization: `Bearer ${patientToken}` } }
        )
      ).status,
      400
    );
  } finally {
    await new Promise<void>((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve()))
    );
  }
});
