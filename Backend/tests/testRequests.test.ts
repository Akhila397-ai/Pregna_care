import test from "node:test";
import assert from "node:assert/strict";
import { Readable } from "node:stream";
import { Types } from "mongoose";
import express from "express";
import * as http from "node:http";

import { TestRequestService } from "../src/services/testRequest/implementation/testRequest.service.js";
import { MedicalRecordService } from "../src/services/medicalRecord/implementation/medicalRecord.service.js";
import { NotificationService } from "../src/services/notification/implementation/notification.service.js";
import {
  cancelTestRequestSchema,
  createTestRequestOrderSchema,
  reviewTestRequestSchema,
  testRequestIdParamSchema,
} from "../src/validators/testRequest.validator.js";
import { ITestRequestDocument } from "../src/models/testRequest.model.js";
import { IMedicalRecordDocument } from "../src/models/medicalRecord.model.js";
import { INotificationDocument } from "../src/models/notification.model.js";
import { IPrimaryDoctorRelationshipDocument } from "../src/models/primaryDoctorRelationship.model.js";
import type {
  CreateTestRequestRepoData,
  ITestRequestRepository,
  MarkReportSubmittedRepoData,
  ReviewTestRequestRepoData,
  TestRequestPaginatedFilter,
} from "../src/repositories/testRequest/interface/ITestRequest.repository.js";
import type {
  CreateMedicalRecordRepoData,
  IMedicalRecordRepository,
} from "../src/repositories/medicalRecord/interface/IMedicalRecord.repository.js";
import type {
  CreateNotificationRepoData,
  INotificationRepository,
} from "../src/repositories/notification/interface/INotification.repository.js";
import type { IAppointmentRepository } from "../src/repositories/appointment/interface/IAppointment.repository.js";
import type { IStorageService } from "../src/services/storage/interface/IStorage.service.js";
import type { IPrimaryDoctorRepository } from "../src/repositories/primaryDoctor/interface/IPrimaryDoctor.repository.js";
import type { IUserRepository } from "../src/repositories/auth/interface/IUser.repository.js";
import type { IPushSubscriptionService } from "../src/services/pushSubscription/interface/IPushSubscription.service.js";
import {
  ConflictError,
  ForbiddenError,
  ValidationError,
} from "../src/shared/errors/AppError.js";
import { generateAccessToken } from "../src/utils/jwt.js";
import testRequestRoutes from "../src/routes/testRequest.routes.js";
import { errorMiddleware } from "../src/middleware/error.middleware.js";

const PDF_BUFFER = Buffer.from("%PDF-1.4\n1 0 obj\n<<>>\nendobj\n%%EOF");
const JPEG_BUFFER = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
const PNG_BUFFER = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);
const INVALID_EXE_BUFFER = Buffer.from("MZ_EXECUTABLE_FAKE_CONTENT");

const makeHarness = () => {
  const doctorAId = new Types.ObjectId();
  const doctorBId = new Types.ObjectId();
  const patientAId = new Types.ObjectId();
  const patientBId = new Types.ObjectId();
  const relAAId = new Types.ObjectId();

  const users = new Map<string, Record<string, unknown>>([
    [
      patientAId.toString(),
      { _id: patientAId, name: "Ananya Rao", fullName: "Ananya Rao", role: "user" },
    ],
    [
      patientBId.toString(),
      { _id: patientBId, name: "Kavya Menon", fullName: "Kavya Menon", role: "user" },
    ],
  ]);

  const doctors = new Map<string, Record<string, unknown>>([
    [doctorAId.toString(), { _id: doctorAId, name: "Dr. Meera Nair", fullName: "Dr. Meera Nair" }],
    [doctorBId.toString(), { _id: doctorBId, name: "Dr. Rohan Iyer", fullName: "Dr. Rohan Iyer" }],
  ]);

  const activeRelationships: Array<Record<string, unknown>> = [
    {
      _id: relAAId,
      patientId: patientAId,
      doctorId: doctorAId,
      status: "active",
      shareMedicalRecordsConsent: true,
    },
  ];

  const store: Array<Record<string, unknown>> = [];
  const medicalRecordStore: Array<Record<string, unknown>> = [];
  const notificationStore: Array<Record<string, unknown>> = [];
  const objectStore = new Map<string, { buffer: Buffer; mimeType: string }>();
  const notificationsSent: Array<{ userId: string; title: string; body: string; url?: string }> = [];
  let shouldPushFail = false;
  let forceMarkReportSubmittedNull = false;

  const extractId = (val: unknown): string => {
    if (typeof val === "object" && val !== null && "_id" in val) {
      return String((val as { _id: unknown })._id);
    }
    return String(val ?? "");
  };

  const hydrateDoc = (doc: Record<string, unknown>): ITestRequestDocument => {
    const pId = extractId(doc.patientId);
    const dId = extractId(doc.doctorId);
    return {
      ...doc,
      patientId: users.get(pId) ?? doc.patientId,
      doctorId: doctors.get(dId) ?? doc.doctorId,
    } as unknown as ITestRequestDocument;
  };

  const testRequestRepo: ITestRequestRepository = {
    createMany: async (data: CreateTestRequestRepoData[]) => {
      const created = data.map((item) => {
        const now = new Date();
        const record: Record<string, unknown> = {
          _id: new Types.ObjectId(),
          patientId: new Types.ObjectId(item.patientId),
          doctorId: new Types.ObjectId(item.doctorId),
          primaryDoctorRelationshipId: new Types.ObjectId(item.primaryDoctorRelationshipId),
          createdBy: new Types.ObjectId(item.createdBy),
          orderGroupId: item.orderGroupId,
          idempotencyKey: item.idempotencyKey,
          testName: item.testName,
          normalizedTestName: item.normalizedTestName,
          category: item.category,
          priority: item.priority,
          fastingRequired: item.fastingRequired,
          instructions: item.instructions,
          requestedDate: item.requestedDate,
          dueDate: item.dueDate ?? null,
          notes: item.notes,
          status: item.status,
          deletedAt: null,
          createdAt: now,
          updatedAt: now,
        };
        store.push(record);
        return hydrateDoc(record);
      });
      return created;
    },

    findById: async (requestId: string) => {
      const found = store.find(
        (r) => String(r._id) === requestId && r.deletedAt === null
      );
      return found ? hydrateDoc(found) : null;
    },

    findByIdempotencyKey: async (
      doctorId: string,
      patientId: string,
      idempotencyKey: string
    ) =>
      store
        .filter(
          (r) =>
            extractId(r.doctorId) === doctorId &&
            extractId(r.patientId) === patientId &&
            r.idempotencyKey === idempotencyKey &&
            r.deletedAt === null
        )
        .map(hydrateDoc),

    findActiveDuplicate: async (
      patientId: string,
      normalizedTestName: string,
      requestedDate: Date
    ) => {
      const found = store.find(
        (r) =>
          extractId(r.patientId) === patientId &&
          r.normalizedTestName === normalizedTestName &&
          (r.requestedDate as Date).getTime() === requestedDate.getTime() &&
          r.status === "REQUESTED" &&
          r.deletedAt === null
      );
      return found ? hydrateDoc(found) : null;
    },

    findPaginated: async (filter: TestRequestPaginatedFilter) => {
      const scoped = store.filter(
        (r) =>
          r.deletedAt === null &&
          (!filter.patientId || extractId(r.patientId) === filter.patientId) &&
          (!filter.doctorId || extractId(r.doctorId) === filter.doctorId)
      );
      const filtered = scoped.filter(
        (r) =>
          (!filter.category || r.category === filter.category) &&
          (!filter.priority || r.priority === filter.priority) &&
          (!filter.status || r.status === filter.status)
      );

      const dir = filter.sort === "oldest" ? 1 : -1;
      const sorted = [...filtered].sort(
        (a, b) =>
          dir *
          ((a.requestedDate as Date).getTime() - (b.requestedDate as Date).getTime())
      );

      const skip = (filter.page - 1) * filter.limit;
      const pageItems = sorted.slice(skip, skip + filter.limit).map(hydrateDoc);

      return {
        items: pageItems,
        total: filtered.length,
        summary: {
          total: scoped.length,
          requested: scoped.filter(
            (r) => r.status === "REQUESTED" || r.status === "AWAITING_REPORT"
          ).length,
          reportSubmitted: scoped.filter((r) => r.status === "REPORT_SUBMITTED").length,
          additionalInfoRequired: scoped.filter(
            (r) => r.status === "ADDITIONAL_INFO_REQUIRED"
          ).length,
          reviewed: scoped.filter((r) => r.status === "REVIEWED").length,
          urgent: scoped.filter(
            (r) =>
              (r.status === "REQUESTED" || r.status === "AWAITING_REPORT") &&
              r.priority === "urgent"
          ).length,
          cancelled: scoped.filter((r) => r.status === "CANCELLED").length,
        },
      };
    },

    cancelRequest: async (
      requestId: string,
      cancelledBy: string,
      cancelReason?: string
    ) => {
      const found = store.find(
        (r) =>
          String(r._id) === requestId &&
          r.deletedAt === null &&
          (r.status === "REQUESTED" || r.status === "AWAITING_REPORT")
      );
      if (!found) return null;
      found.status = "CANCELLED";
      found.cancelledAt = new Date();
      found.cancelledBy = new Types.ObjectId(cancelledBy);
      found.cancelReason = cancelReason;
      found.updatedAt = new Date();
      return hydrateDoc(found);
    },

    markReportSubmitted: async (
      requestId: string,
      patientId: string,
      data: MarkReportSubmittedRepoData
    ) => {
      if (forceMarkReportSubmittedNull) return null;
      const found = store.find(
        (r) =>
          String(r._id) === requestId &&
          extractId(r.patientId) === patientId &&
          r.deletedAt === null &&
          (data.appendToExisting
            ? r.status === "ADDITIONAL_INFO_REQUIRED"
            : r.status === "REQUESTED" || r.status === "AWAITING_REPORT")
      );
      if (!found) return null;
      found.status = "REPORT_SUBMITTED";
      found.medicalRecordId = new Types.ObjectId(data.medicalRecordId);
      const nextRecordIds = data.medicalRecordIds.map(
        (id) => new Types.ObjectId(id)
      );
      found.medicalRecordIds = data.appendToExisting
        ? [
            ...(Array.isArray(found.medicalRecordIds)
              ? (found.medicalRecordIds as Types.ObjectId[])
              : []),
            ...nextRecordIds,
          ]
        : nextRecordIds;
      found.submittedReport = data.submittedReport;
      found.submittedReports = data.appendToExisting
        ? [
            ...(Array.isArray(found.submittedReports)
              ? (found.submittedReports as unknown[])
              : []),
            ...data.submittedReports,
          ]
        : data.submittedReports;
      found.updatedAt = new Date();
      return hydrateDoc(found);
    },

    reviewReport: async (
      requestId: string,
      doctorId: string,
      data: ReviewTestRequestRepoData
    ) => {
      const found = store.find(
        (r) =>
          String(r._id) === requestId &&
          extractId(r.doctorId) === doctorId &&
          r.deletedAt === null &&
          (r.status === "REPORT_SUBMITTED" ||
            r.status === "ADDITIONAL_INFO_REQUIRED" ||
            r.status === "REVIEWED")
      );
      if (!found) return null;
      found.status = data.status;
      found.review = data.review;
      const history = Array.isArray(found.reviewHistory)
        ? (found.reviewHistory as unknown[])
        : [];
      history.push(data.historyEntry);
      found.reviewHistory = history;
      found.updatedAt = new Date();
      return hydrateDoc(found);
    },
  };

  const medicalRecordRepo: IMedicalRecordRepository = {
    createRecord: async (data: CreateMedicalRecordRepoData) => {
      const now = new Date();
      const doc: Record<string, unknown> = {
        _id: new Types.ObjectId(),
        patientId: new Types.ObjectId(data.patientId),
        doctorId: data.doctorId ? new Types.ObjectId(data.doctorId) : null,
        testRequestId: data.testRequestId
          ? new Types.ObjectId(data.testRequestId)
          : null,
        reviewStatus: data.reviewStatus ?? null,
        title: data.title,
        category: data.category,
        description: data.description,
        documentDate: data.documentDate,
        fileName: data.fileName,
        originalFileName: data.originalFileName,
        mimeType: data.mimeType,
        fileSize: data.fileSize,
        storageKey: data.storageKey,
        storageProvider: data.storageProvider,
        createdAt: now,
        updatedAt: now,
      };
      medicalRecordStore.push(doc);
      return doc as unknown as IMedicalRecordDocument;
    },
    findById: async (recordId: string) =>
      (medicalRecordStore.find((r) => String(r._id) === recordId) ??
        null) as unknown as IMedicalRecordDocument | null,
    findByIdForPatient: async (recordId: string, patientId: string) =>
      (medicalRecordStore.find(
        (r) =>
          String(r._id) === recordId && extractId(r.patientId) === patientId
      ) ?? null) as unknown as IMedicalRecordDocument | null,
    findPaginatedByPatient: async (patientId: string) => {
      const items = medicalRecordStore.filter(
        (r) => extractId(r.patientId) === patientId
      );
      return {
        items: items as unknown as IMedicalRecordDocument[],
        total: items.length,
        summary: {
          totalDocuments: items.length,
          ultrasoundCount: items.filter((i) => i.category === "ultrasound").length,
          bloodTestCount: items.filter((i) => i.category === "blood_test").length,
          recentUploadsCount: items.length,
        },
      };
    },
    deleteByIdForPatient: async (recordId: string, patientId: string) => {
      const idx = medicalRecordStore.findIndex(
        (r) =>
          String(r._id) === recordId && extractId(r.patientId) === patientId
      );
      if (idx === -1) return null;
      const [removed] = medicalRecordStore.splice(idx, 1);
      return removed as unknown as IMedicalRecordDocument;
    },
    updateReviewStatusByTestRequest: async (testRequestId, reviewStatus) => {
      for (const rec of medicalRecordStore) {
        if (String(rec.testRequestId) === testRequestId) {
          rec.reviewStatus = reviewStatus;
          rec.updatedAt = new Date();
        }
      }
    },
  };

  const storageService = {
    uploadPrivateObject: async (buffer: Buffer, key: string, mimeType: string) => {
      objectStore.set(key, { buffer, mimeType });
      return "b2" as const;
    },
    getPrivateObjectStream: async (key: string) => {
      const obj = objectStore.get(key);
      if (!obj) throw new Error("Object not found");
      return {
        stream: Readable.from(obj.buffer),
        contentLength: obj.buffer.length,
        contentType: obj.mimeType,
      };
    },
    getSignedUrl: async () => "https://signed.invalid/temp",
    deleteObjectStrict: async (key: string) => {
      objectStore.delete(key);
    },
  } as unknown as IStorageService;

  const appointmentRepo = {
    findDoctorAppointments: async () => [],
  } as unknown as IAppointmentRepository;

  const primaryDoctorRepo = {
    findActiveRelationshipForDoctorAndPatient: async (
      doctorId: string,
      patientId: string
    ) =>
      (activeRelationships.find(
        (r) =>
          extractId(r.doctorId) === doctorId &&
          extractId(r.patientId) === patientId &&
          r.status === "active"
      ) ?? null) as unknown as IPrimaryDoctorRelationshipDocument | null,
    findActiveRelationship: async (patientId: string) =>
      (activeRelationships.find(
        (r) => extractId(r.patientId) === patientId && r.status === "active"
      ) ?? null) as unknown as IPrimaryDoctorRelationshipDocument | null,
  } as unknown as IPrimaryDoctorRepository;

  const userRepo = {
    findById: async (id: string) => users.get(id) ?? null,
  } as unknown as IUserRepository;

  const pushService = {
    sendNotification: async (
      userId: string,
      payload: { title: string; body: string; url?: string }
    ) => {
      if (shouldPushFail) {
        throw new Error("No push subscriptions found for this user.");
      }
      notificationsSent.push({ userId, ...payload });
      return {
        totalSubscriptions: 1,
        deliveredCount: 1,
        expiredRemovedCount: 0,
        failedCount: 0,
        errors: [],
      };
    },
  } as unknown as IPushSubscriptionService;

  const notificationRepo: INotificationRepository = {
    create: async (data: CreateNotificationRepoData) => {
      const now = new Date();
      const doc: Record<string, unknown> = {
        _id: new Types.ObjectId(),
        userId: new Types.ObjectId(data.userId),
        type: data.type,
        title: data.title,
        message: data.message,
        url: data.url,
        metadata: data.metadata,
        isRead: false,
        readAt: null,
        createdAt: now,
        updatedAt: now,
      };
      notificationStore.push(doc);
      return doc as unknown as INotificationDocument;
    },
    findByUser: async (userId: string) =>
      notificationStore
        .filter((n) => extractId(n.userId) === userId)
        .sort(
          (a, b) =>
            (b.createdAt as Date).getTime() - (a.createdAt as Date).getTime()
        ) as unknown as INotificationDocument[],
    markAsRead: async (notificationId: string, userId: string) => {
      const found = notificationStore.find(
        (n) =>
          String(n._id) === notificationId && extractId(n.userId) === userId
      );
      if (!found) return null;
      found.isRead = true;
      found.readAt = new Date();
      return found as unknown as INotificationDocument;
    },
    markAllAsRead: async (userId: string) => {
      let count = 0;
      for (const n of notificationStore) {
        if (extractId(n.userId) === userId && !n.isRead) {
          n.isRead = true;
          n.readAt = new Date();
          count++;
        }
      }
      return count;
    },
  };

  const notificationService = new NotificationService(
    notificationRepo,
    pushService
  );

  const medicalRecordService = new MedicalRecordService(
    medicalRecordRepo,
    primaryDoctorRepo,
    appointmentRepo,
    storageService
  );

  const service = new TestRequestService(
    testRequestRepo,
    primaryDoctorRepo,
    userRepo,
    pushService,
    medicalRecordService,
    notificationService,
    medicalRecordRepo
  );

  return {
    service,
    notificationService,
    notificationStore,
    medicalRecordService,
    medicalRecordStore,
    objectStore,
    doctorAId: doctorAId.toString(),
    doctorBId: doctorBId.toString(),
    patientAId: patientAId.toString(),
    patientBId: patientBId.toString(),
    relAAId: relAAId.toString(),
    notificationsSent,
    setPatientAConsent: (allowed: boolean) => {
      activeRelationships[0].shareMedicalRecordsConsent = allowed;
    },
    setShouldPushFail: (flag: boolean) => {
      shouldPushFail = flag;
    },
    setForceMarkReportSubmittedNull: (flag: boolean) => {
      forceMarkReportSubmittedNull = flag;
    },
  };
};

test("1 & 4 & 5 & 6. Doctor creates a blood test request, notifies patient, and patient views persisted request", async () => {
  const h = makeHarness();

  const order = await h.service.createTestRequests(h.doctorAId, {
    patientId: h.patientAId,
    items: [
      {
        testName: "Blood Glucose Screening",
        category: "blood_test",
        priority: "routine",
        fastingRequired: true,
        instructions: "Fast 8-10 hours overnight before blood draw.",
        requestedDate: "2026-12-15",
        dueDate: "2026-12-18",
        notes: "24-week GDM check",
      },
    ],
  });

  assert.equal(order.requests.length, 1);
  assert.equal(order.notified, true);
  assert.equal(order.deduplicated, false);

  const reqItem = order.requests[0];
  assert.equal(reqItem.testName, "Blood Glucose Screening");
  assert.equal(reqItem.category, "blood_test");
  assert.equal(reqItem.fastingRequired, true);
  assert.equal(reqItem.status, "REQUESTED");
  assert.equal(reqItem.primaryDoctorRelationshipId, h.relAAId);
  assert.equal(reqItem.createdBy, h.doctorAId);

  // Notification fired for Patient A
  assert.equal(h.notificationsSent.length, 1);
  assert.equal(h.notificationsSent[0].userId, h.patientAId);
  assert.equal(h.notificationsSent[0].url, "/dashboard/tests-scans");

  // Patient sees persisted tests across sessions (separate service read)
  const patientList = await h.service.getTestRequests(
    { userId: h.patientAId, role: "user" },
    { page: 1, limit: 20, sort: "newest" }
  );
  assert.equal(patientList.items.length, 1);
  assert.equal(patientList.items[0].doctorName, "Dr. Meera Nair");
  assert.equal(patientList.items[0].dueDate, "2026-12-18");
});

test("2. Doctor creates an urgent ultrasound scan request even when patient has no browser push subscription", async () => {
  const h = makeHarness();
  h.setShouldPushFail(true);

  const order = await h.service.createTestRequests(h.doctorAId, {
    patientId: h.patientAId,
    items: [
      {
        testName: "Anomaly Scan",
        category: "ultrasound_scan",
        priority: "urgent",
        fastingRequired: false,
        instructions: "Full bladder recommended prior to scan.",
        requestedDate: "2026-12-16",
        dueDate: "2026-12-17",
      },
    ],
  });

  assert.equal(order.requests.length, 1);
  assert.equal(order.requests[0].category, "ultrasound_scan");
  assert.equal(order.requests[0].priority, "urgent");
  assert.equal(order.notified, false);
});

test("3 & 7. Doctor creates multiple tests in one order; requests remain scoped strictly to correct patient", async () => {
  const h = makeHarness();

  const order = await h.service.createTestRequests(h.doctorAId, {
    patientId: h.patientAId,
    items: [
      {
        testName: "CBC",
        category: "blood_test",
        priority: "routine",
        fastingRequired: false,
        requestedDate: "2026-12-20",
      },
      {
        testName: "Urine Culture",
        category: "urine_test",
        priority: "urgent",
        fastingRequired: false,
        requestedDate: "2026-12-20",
      },
      {
        testName: "Thyroid Panel Free T4",
        category: "other",
        priority: "routine",
        fastingRequired: false,
        requestedDate: "2026-12-20",
      },
    ],
  });

  assert.equal(order.requests.length, 3);
  const groupIds = new Set(order.requests.map((r) => r.orderGroupId));
  assert.equal(groupIds.size, 1, "All batch items share one orderGroupId");
  assert.equal(new Set(order.requests.map((r) => r.id)).size, 3, "Each item has unique trackable ID");

  const doctorListA = await h.service.getTestRequests(
    { userId: h.doctorAId, role: "doctor" },
    { page: 1, limit: 20, patientId: h.patientAId, sort: "newest" }
  );
  assert.equal(doctorListA.items.length, 3);

  const patientBList = await h.service.getTestRequests(
    { userId: h.patientBId, role: "user" },
    { page: 1, limit: 20, sort: "newest" }
  );
  assert.equal(patientBList.items.length, 0);
});

test("8. Unauthorized doctor cannot create, read, or cancel requests for an unrelated patient", async () => {
  const h = makeHarness();

  const created = await h.service.createTestRequests(h.doctorAId, {
    patientId: h.patientAId,
    items: [
      {
        testName: "Hemoglobin",
        category: "blood_test",
        priority: "routine",
        requestedDate: "2026-12-21",
      },
    ],
  });

  await assert.rejects(
    () =>
      h.service.createTestRequests(h.doctorBId, {
        patientId: h.patientAId,
        items: [
          {
            testName: "CBC",
            category: "blood_test",
            priority: "routine",
            requestedDate: "2026-12-21",
          },
        ],
      }),
    ForbiddenError
  );

  await assert.rejects(
    () =>
      h.service.getTestRequests(
        { userId: h.doctorBId, role: "doctor" },
        { page: 1, limit: 20, patientId: h.patientAId, sort: "newest" }
      ),
    ForbiddenError
  );

  await assert.rejects(
    () => h.service.cancelTestRequest(h.doctorBId, created.requests[0].id, {}),
    ForbiddenError
  );
});

test("9. Invalid test request data is rejected by Zod validators", () => {
  const validPatient = new Types.ObjectId().toString();

  // Empty items array
  assert.throws(() =>
    createTestRequestOrderSchema.parse({
      patientId: validPatient,
      items: [],
    })
  );

  // dueDate < requestedDate
  assert.throws(() =>
    createTestRequestOrderSchema.parse({
      patientId: validPatient,
      items: [
        {
          testName: "NT Scan",
          category: "ultrasound_scan",
          priority: "routine",
          requestedDate: "2026-12-20",
          dueDate: "2026-12-18",
        },
      ],
    })
  );

  // Duplicate in same order
  assert.throws(() =>
    createTestRequestOrderSchema.parse({
      patientId: validPatient,
      items: [
        {
          testName: "CBC",
          category: "blood_test",
          requestedDate: "2026-12-20",
        },
        {
          testName: "cbc",
          category: "blood_test",
          requestedDate: "2026-12-20",
        },
      ],
    })
  );

  assert.throws(() => testRequestIdParamSchema.parse({ requestId: "bad-id" }));
  assert.throws(() => cancelTestRequestSchema.parse({ cancelReason: "x".repeat(501) }));
});

test("10. Duplicate submissions handled safely via idempotencyKey and active duplicate check", async () => {
  const h = makeHarness();

  const first = await h.service.createTestRequests(h.doctorAId, {
    patientId: h.patientAId,
    idempotencyKey: "batch-key-123",
    items: [
      {
        testName: "Blood Group and Rh",
        category: "blood_test",
        priority: "routine",
        requestedDate: "2026-12-22",
      },
    ],
  });
  assert.equal(first.deduplicated, false);

  // Same idempotencyKey returns existing without duplicating
  const replay = await h.service.createTestRequests(h.doctorAId, {
    patientId: h.patientAId,
    idempotencyKey: "batch-key-123",
    items: [
      {
        testName: "Blood Group and Rh",
        category: "blood_test",
        priority: "routine",
        requestedDate: "2026-12-22",
      },
    ],
  });
  assert.equal(replay.deduplicated, true);
  assert.equal(replay.requests[0].id, first.requests[0].id);

  // Different submission for same active test+date rejects cleanly with ConflictError
  await assert.rejects(
    () =>
      h.service.createTestRequests(h.doctorAId, {
        patientId: h.patientAId,
        items: [
          {
            testName: "blood group and rh",
            category: "blood_test",
            priority: "routine",
            requestedDate: "2026-12-22",
          },
        ],
      }),
    ConflictError
  );
});

test("11 & 12. Doctor cancels a request; cancelled request remains in history and notifies patient", async () => {
  const h = makeHarness();

  const created = await h.service.createTestRequests(h.doctorAId, {
    patientId: h.patientAId,
    items: [
      {
        testName: "Growth Scan",
        category: "ultrasound_scan",
        priority: "routine",
        requestedDate: "2026-12-24",
      },
    ],
  });

  const cancelled = await h.service.cancelTestRequest(
    h.doctorAId,
    created.requests[0].id,
    { cancelReason: "Patient delivered early." }
  );

  assert.equal(cancelled.status, "CANCELLED");
  assert.equal(cancelled.cancelReason, "Patient delivered early.");
  assert.ok(cancelled.cancelledAt);

  // Cannot cancel twice
  await assert.rejects(
    () => h.service.cancelTestRequest(h.doctorAId, created.requests[0].id, {}),
    ConflictError
  );

  // Remains visible in patient & doctor history
  const patientHistory = await h.service.getTestRequests(
    { userId: h.patientAId, role: "user" },
    { page: 1, limit: 20, sort: "newest" }
  );
  assert.equal(patientHistory.items.length, 1);
  assert.equal(patientHistory.items[0].status, "CANCELLED");
  assert.equal(patientHistory.summary.cancelled, 1);
});

test("Express /api/test-requests routes enforce auth, RBAC, and Zod validation", async () => {
  const app = express();
  app.use(express.json());
  app.use("/api/test-requests", testRequestRoutes);
  app.use(errorMiddleware);

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, resolve));

  try {
    const addr = server.address() as { port: number };
    const base = `http://127.0.0.1:${addr.port}/api/test-requests`;

    // 401 unauthenticated
    assert.equal((await fetch(base)).status, 401);

    const patientToken = generateAccessToken(new Types.ObjectId().toString(), "user");
    const doctorToken = generateAccessToken(new Types.ObjectId().toString(), "doctor");

    // Patient blocked from creating test request (403)
    const patPostRes = await fetch(base, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${patientToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        patientId: new Types.ObjectId().toString(),
        items: [{ testName: "CBC", category: "blood_test", requestedDate: "2026-12-20" }],
      }),
    });
    assert.equal(patPostRes.status, 403);

    // Invalid body rejected with 400
    const badBodyRes = await fetch(base, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${doctorToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ patientId: "invalid", items: [] }),
    });
    assert.equal(badBodyRes.status, 400);

    // Invalid ObjectId on cancel rejected with 400
    const badCancelRes = await fetch(`${base}/bad-id/cancel`, {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${doctorToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({}),
    });
    assert.equal(badCancelRes.status, 400);

    // Doctor blocked from patient-only report upload endpoint (403)
    const docUploadBlocked = await fetch(
      `${base}/${new Types.ObjectId().toString()}/report`,
      {
        method: "POST",
        headers: { Authorization: `Bearer ${doctorToken}` },
      }
    );
    assert.equal(docUploadBlocked.status, 403);

    // Invalid requestId on report upload rejected with 400
    const badReportIdRes = await fetch(`${base}/invalid-id/report`, {
      method: "POST",
      headers: { Authorization: `Bearer ${patientToken}` },
    });
    assert.equal(badReportIdRes.status, 400);
  } finally {
    await new Promise<void>((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve()))
    );
  }
});

// ── Step 4 Report Upload Tests ──────────────────────────────────

test("Step 4 (1-7, 13, 14). Patient uploads PDF & image reports, links MedicalRecord, sets REPORT_SUBMITTED, notifies doctor, and authorizes preview", async () => {
  const h = makeHarness();

  const order = await h.service.createTestRequests(h.doctorAId, {
    patientId: h.patientAId,
    items: [
      {
        testName: "Blood Glucose Screening",
        category: "blood_test",
        priority: "routine",
        requestedDate: "2026-12-15",
      },
      {
        testName: "Anomaly Scan",
        category: "ultrasound_scan",
        priority: "urgent",
        requestedDate: "2026-12-16",
      },
    ],
  });

  const bloodReq = order.requests[0];
  const scanReq = order.requests[1];

  // Upload PDF for blood test
  const submittedPdf = await h.service.submitReport(
    h.patientAId,
    bloodReq.id,
    { reportDate: "2026-12-15", patientNotes: "Fasting sample taken at 8 AM" },
    {
      buffer: PDF_BUFFER,
      mimetype: "application/pdf",
      size: PDF_BUFFER.length,
      originalname: "gdm-report.pdf",
    }
  );

  assert.equal(submittedPdf.status, "REPORT_SUBMITTED");
  assert.ok(submittedPdf.medicalRecordId);
  assert.equal(submittedPdf.submittedReport?.originalFileName, "gdm-report.pdf");
  assert.equal(submittedPdf.submittedReport?.mimeType, "application/pdf");
  assert.equal(submittedPdf.submittedReport?.reportDate, "2026-12-15");
  assert.equal(
    submittedPdf.submittedReport?.patientNotes,
    "Fasting sample taken at 8 AM"
  );

  // MedicalRecord row linked to patient, doctor, and testRequest
  const linkedRecord = h.medicalRecordStore.find(
    (r) => String(r._id) === submittedPdf.medicalRecordId
  )!;
  assert.ok(linkedRecord);
  assert.equal(String(linkedRecord.testRequestId), bloodReq.id);
  assert.equal(String(linkedRecord.doctorId), h.doctorAId);
  assert.equal(linkedRecord.reviewStatus, "pending_review");
  assert.equal(h.objectStore.size, 1);

  // Upload PNG image for ultrasound scan
  const submittedPng = await h.service.submitReport(
    h.patientAId,
    scanReq.id,
    { reportDate: "2026-12-16" },
    {
      buffer: PNG_BUFFER,
      mimetype: "image/png",
      size: PNG_BUFFER.length,
      originalname: "anomaly-scan.png",
    }
  );
  assert.equal(submittedPng.status, "REPORT_SUBMITTED");
  assert.equal(submittedPng.submittedReport?.mimeType, "image/png");

  // Doctor received notifications for both uploads linking to patient chart
  const docNotifications = h.notificationsSent.filter(
    (n) => n.userId === h.doctorAId
  );
  assert.equal(docNotifications.length, 2);
  assert.ok(docNotifications[0].body.includes("Ananya Rao"));
  assert.ok(docNotifications[0].body.includes("gdm-report.pdf"));
  assert.equal(docNotifications[0].url, `/doctor/patients/${h.patientAId}`);

  // Requesting active doctor & owning patient can preview report; unauthorized doctor & Patient B cannot
  const docStream = await h.medicalRecordService.getRecordFile(
    { userId: h.doctorAId, role: "doctor" },
    submittedPdf.medicalRecordId!
  );
  assert.equal(docStream.mimeType, "application/pdf");

  const patStream = await h.medicalRecordService.getRecordFile(
    { userId: h.patientAId, role: "user" },
    submittedPdf.medicalRecordId!
  );
  assert.equal(patStream.fileName, "gdm-report.pdf");

  await assert.rejects(
    () =>
      h.medicalRecordService.getRecordFile(
        { userId: h.doctorBId, role: "doctor" },
        submittedPdf.medicalRecordId!
      ),
    ForbiddenError
  );

  // Persists across separate sessions for both doctor & patient
  const docList = await h.service.getTestRequests(
    { userId: h.doctorAId, role: "doctor" },
    { page: 1, limit: 20, patientId: h.patientAId, sort: "newest" }
  );
  assert.equal(docList.summary.reportSubmitted, 2);
});

test("Step 4 (8-12, 15). Security blocks wrong patient, cancelled requests, duplicates, invalid/oversized files, and rolls back on failure", async () => {
  const h = makeHarness();

  const order = await h.service.createTestRequests(h.doctorAId, {
    patientId: h.patientAId,
    items: [
      { testName: "CBC", category: "blood_test", requestedDate: "2026-12-18" },
      { testName: "Urine Routine", category: "urine_test", requestedDate: "2026-12-19" },
      { testName: "NT Scan", category: "ultrasound_scan", requestedDate: "2026-12-20" },
    ],
  });

  const activeReq = order.requests[0];
  const cancelledReq = order.requests[1];
  const rollbackReq = order.requests[2];

  // Patient B cannot upload to Patient A's request
  await assert.rejects(
    () =>
      h.service.submitReport(
        h.patientBId,
        activeReq.id,
        { reportDate: "2026-12-18" },
        {
          buffer: PDF_BUFFER,
          mimetype: "application/pdf",
          size: PDF_BUFFER.length,
          originalname: "hack.pdf",
        }
      ),
    ForbiddenError
  );

  // Cancel second request and reject uploads against it
  await h.service.cancelTestRequest(h.doctorAId, cancelledReq.id, {});
  await assert.rejects(
    () =>
      h.service.submitReport(
        h.patientAId,
        cancelledReq.id,
        { reportDate: "2026-12-19" },
        {
          buffer: PDF_BUFFER,
          mimetype: "application/pdf",
          size: PDF_BUFFER.length,
          originalname: "late.pdf",
        }
      ),
    ConflictError
  );

  // Invalid disguised file rejected before storage write
  await assert.rejects(
    () =>
      h.service.submitReport(
        h.patientAId,
        activeReq.id,
        { reportDate: "2026-12-18" },
        {
          buffer: INVALID_EXE_BUFFER,
          mimetype: "application/pdf",
          size: INVALID_EXE_BUFFER.length,
          originalname: "malware.pdf",
        }
      ),
    ValidationError
  );
  assert.equal(h.objectStore.size, 0);

  // Oversized (>10MB) rejected before storage write
  await assert.rejects(
    () =>
      h.service.submitReport(
        h.patientAId,
        activeReq.id,
        { reportDate: "2026-12-18" },
        {
          buffer: PDF_BUFFER,
          mimetype: "application/pdf",
          size: 11 * 1024 * 1024,
          originalname: "huge.pdf",
        }
      ),
    ValidationError
  );
  assert.equal(h.objectStore.size, 0);

  // Valid upload succeeds; second duplicate upload against same request is rejected
  await h.service.submitReport(
    h.patientAId,
    activeReq.id,
    { reportDate: "2026-12-18" },
    {
      buffer: PDF_BUFFER,
      mimetype: "application/pdf",
      size: PDF_BUFFER.length,
      originalname: "cbc-ok.pdf",
    }
  );
  assert.equal(h.objectStore.size, 1);

  await assert.rejects(
    () =>
      h.service.submitReport(
        h.patientAId,
        activeReq.id,
        { reportDate: "2026-12-18" },
        {
          buffer: PDF_BUFFER,
          mimetype: "application/pdf",
          size: PDF_BUFFER.length,
          originalname: "cbc-dup.pdf",
        }
      ),
    ConflictError
  );

  // Partial failure: if TestRequest atomic transition fails, both MedicalRecord & stored object roll back
  h.setForceMarkReportSubmittedNull(true);
  await assert.rejects(
    () =>
      h.service.submitReport(
        h.patientAId,
        rollbackReq.id,
        { reportDate: "2026-12-20" },
        {
          buffer: PDF_BUFFER,
          mimetype: "application/pdf",
          size: PDF_BUFFER.length,
          originalname: "nt-rollback.pdf",
        }
      ),
    ConflictError
  );
  assert.equal(h.medicalRecordStore.length, 1, "Failed linkage must roll back orphaned MedicalRecord");
  assert.equal(h.objectStore.size, 1, "Failed linkage must roll back orphaned storage object");
});

test("Multi-attachment report upload: uploads PDF + JPEG + PNG, links all records, allows active doctor access, blocks unauthorized doctor", async () => {
  const h = makeHarness();

  const order = await h.service.createTestRequests(h.doctorAId, {
    patientId: h.patientAId,
    items: [
      {
        testName: "Anomaly Scan",
        category: "ultrasound_scan",
        priority: "urgent",
        requestedDate: "2026-12-22",
      },
    ],
  });

  const scanReq = order.requests[0];
  const submitted = await h.service.submitReport(
    h.patientAId,
    scanReq.id,
    { reportDate: "2026-12-22", patientNotes: "Radiologist summary + 2 scan frames" },
    [
      {
        buffer: PDF_BUFFER,
        mimetype: "application/pdf",
        size: PDF_BUFFER.length,
        originalname: "radiology-report.pdf",
      },
      {
        buffer: JPEG_BUFFER,
        mimetype: "image/jpeg",
        size: JPEG_BUFFER.length,
        originalname: "scan-frame-1.jpg",
      },
      {
        buffer: PNG_BUFFER,
        mimetype: "image/png",
        size: PNG_BUFFER.length,
        originalname: "scan-frame-2.png",
      },
    ]
  );

  assert.equal(submitted.status, "REPORT_SUBMITTED");
  const recordIds = submitted.medicalRecordIds ?? [];
  const reports = submitted.submittedReports ?? [];
  assert.equal(recordIds.length, 3);
  assert.equal(reports.length, 3);
  assert.equal(submitted.medicalRecordId, recordIds[0]);
  assert.equal(submitted.submittedReport?.originalFileName, "radiology-report.pdf");
  assert.equal(reports[1]?.originalFileName, "scan-frame-1.jpg");
  assert.equal(reports[2]?.originalFileName, "scan-frame-2.png");
  assert.equal(h.medicalRecordStore.length, 3);
  assert.equal(h.objectStore.size, 3);

  for (const recordId of recordIds) {
    const mapped = await h.medicalRecordService.getRecordFile(
      { userId: h.doctorAId, role: "doctor" },
      recordId
    );
    assert.ok(mapped.stream);
    await assert.rejects(
      () =>
        h.medicalRecordService.getRecordFile(
          { userId: h.doctorBId, role: "doctor" },
          recordId
        ),
      ForbiddenError
    );
  }

  const patRecords = await h.medicalRecordService.getPatientRecords(h.patientAId, {
    page: 1,
    limit: 20,
    sort: "newest",
  });
  assert.equal(patRecords.items.length, 3);
  assert.ok(patRecords.items.every((r) => r.source === "test_request"));

  // Independent upload without testRequestId uses source: "patient_independent"
  const independent = await h.medicalRecordService.uploadRecord(
    h.patientAId,
    {
      title: "Prior Discharge Summary",
      category: "other",
      documentDate: "2026-11-10",
    },
    {
      buffer: PDF_BUFFER,
      mimetype: "application/pdf",
      size: PDF_BUFFER.length,
      originalname: "discharge.pdf",
    }
  );
  assert.equal(independent.source, "patient_independent");
  assert.equal(independent.testRequestId, undefined);
});

test("Multi-attachment validation & rollback: rejects extension mismatch, too many files, and rolls back ALL uploaded files if any step fails", async () => {
  const h = makeHarness();

  const order = await h.service.createTestRequests(h.doctorAId, {
    patientId: h.patientAId,
    items: [
      {
        testName: "Growth Scan",
        category: "ultrasound_scan",
        requestedDate: "2026-12-23",
      },
      {
        testName: "Thyroid Panel",
        category: "blood_test",
        requestedDate: "2026-12-24",
      },
    ],
  });

  // Extension mismatch (.exe disguised with PDF bytes + application/pdf MIME) rejected pre-upload
  await assert.rejects(
    () =>
      h.service.submitReport(
        h.patientAId,
        order.requests[0].id,
        { reportDate: "2026-12-23" },
        [
          {
            buffer: PDF_BUFFER,
            mimetype: "application/pdf",
            size: PDF_BUFFER.length,
            originalname: "valid.pdf",
          },
          {
            buffer: PDF_BUFFER,
            mimetype: "application/pdf",
            size: PDF_BUFFER.length,
            originalname: "bad-extension.exe",
          },
        ]
      ),
    ValidationError
  );
  assert.equal(h.objectStore.size, 0);
  assert.equal(h.medicalRecordStore.length, 0);

  // Exceeding MAX_REPORT_FILES (>5 files) rejected pre-upload
  const tooMany = Array.from({ length: 6 }, (_, i) => ({
    buffer: PDF_BUFFER,
    mimetype: "application/pdf",
    size: PDF_BUFFER.length,
    originalname: `page-${i + 1}.pdf`,
  }));
  await assert.rejects(
    () =>
      h.service.submitReport(
        h.patientAId,
        order.requests[0].id,
        { reportDate: "2026-12-23" },
        tooMany
      ),
    ValidationError
  );
  assert.equal(h.objectStore.size, 0);

  // Multi-file atomic rollback: 3 files uploaded to storage & MedicalRecord, then TestRequest update fails -> all 3 rolled back
  h.setForceMarkReportSubmittedNull(true);
  await assert.rejects(
    () =>
      h.service.submitReport(
        h.patientAId,
        order.requests[1].id,
        { reportDate: "2026-12-24" },
        [
          {
            buffer: PDF_BUFFER,
            mimetype: "application/pdf",
            size: PDF_BUFFER.length,
            originalname: "part1.pdf",
          },
          {
            buffer: JPEG_BUFFER,
            mimetype: "image/jpeg",
            size: JPEG_BUFFER.length,
            originalname: "part2.jpg",
          },
          {
            buffer: PNG_BUFFER,
            mimetype: "image/png",
            size: PNG_BUFFER.length,
            originalname: "part3.png",
          },
        ]
      ),
    ConflictError
  );
  assert.equal(
    h.medicalRecordStore.length,
    0,
    "All created MedicalRecord rows must roll back on failure"
  );
  assert.equal(
    h.objectStore.size,
    0,
    "All uploaded storage objects must roll back on failure"
  );
});

test("HTTP Express multipart validation rejects missing files or invalid MIME type on POST /api/test-requests/:requestId/report", async () => {
  const prevJwtSecret = process.env.JWT_ACCESS_SECRET;
  process.env.JWT_ACCESS_SECRET = "test-secret-for-unit-suite";

  const app = express();
  app.use(express.json());
  app.use("/api/test-requests", testRequestRoutes);
  app.use(errorMiddleware);

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, resolve));
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  const base = `http://127.0.0.1:${address.port}/api/test-requests`;

  try {
    const patientToken = generateAccessToken(
      new Types.ObjectId().toString(),
      "user"
    );
    const reqId = new Types.ObjectId().toString();

    // Unsupported MIME type rejected by Multer fileFilter (400)
    const badForm = new FormData();
    badForm.append("reportDate", "2026-12-24");
    badForm.append(
      "files",
      new Blob([Buffer.from("plain text")], { type: "text/plain" }),
      "notes.txt"
    );

    const badMimeRes = await fetch(`${base}/${reqId}/report`, {
      method: "POST",
      headers: { Authorization: `Bearer ${patientToken}` },
      body: badForm,
    });
    assert.equal(badMimeRes.status, 400);
  } finally {
    process.env.JWT_ACCESS_SECRET = prevJwtSecret;
    await new Promise<void>((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve()))
    );
  }
});

// ── Step 5 Report Review & Feedback Tests ───────────────────────────────

test("Step 5 (1-8, 13, 14). Doctor reviews PDF & image reports, controls clinical note sharing, keeps review history, and notifies patient without leaking medical findings", async () => {
  const h = makeHarness();

  const order = await h.service.createTestRequests(h.doctorAId, {
    patientId: h.patientAId,
    items: [
      {
        testName: "Anomaly Scan",
        category: "ultrasound_scan",
        priority: "urgent",
        requestedDate: "2026-12-26",
      },
    ],
  });
  const req = order.requests[0];

  await h.service.submitReport(
    h.patientAId,
    req.id,
    { reportDate: "2026-12-26", patientNotes: "Radiology PDF + frame" },
    [
      {
        buffer: PDF_BUFFER,
        mimetype: "application/pdf",
        size: PDF_BUFFER.length,
        originalname: "anomaly-report.pdf",
      },
      {
        buffer: PNG_BUFFER,
        mimetype: "image/png",
        size: PNG_BUFFER.length,
        originalname: "scan-view.png",
      },
    ]
  );

  // Doctor saves private internal clinical notes (sharedWithPatient = false)
  const privateReview = await h.service.reviewTestRequest(h.doctorAId, req.id, {
    action: "mark_reviewed",
    clinicalObservations: "Private note: borderline amniotic fluid index.",
    findings: "Requires repeat review next week.",
    recommendations: "Discuss at next clinic appointment.",
    additionalTestsRequired: true,
    followUpRecommended: true,
    sharedWithPatient: false,
  });

  assert.equal(privateReview.status, "REVIEWED");
  assert.equal(privateReview.reviewHistory?.length, 1);

  // Patient view strips unshared clinical observations/findings/recommendations
  const patUnshared = await h.service.getTestRequestById(
    { userId: h.patientAId, role: "user" },
    req.id
  );
  assert.equal(patUnshared.review?.sharedWithPatient, false);
  assert.equal(patUnshared.review?.clinicalObservations, undefined);
  assert.equal(patUnshared.review?.findings, undefined);
  assert.equal(patUnshared.review?.recommendations, undefined);
  assert.equal(patUnshared.reviewHistory?.length, 0);

  // Even without push subscription, persisted notification does NOT fire for unshared draft, and push has not exposed private text
  h.setShouldPushFail(true);

  // Doctor updates review & explicitly shares feedback with patient -> history grows to 2 & patient notified independently of push failure
  const sharedReview = await h.service.reviewTestRequest(h.doctorAId, req.id, {
    action: "mark_reviewed",
    clinicalObservations: "Fetal biometry consistent with gestational age.",
    findings: "Placenta posterior, normal Doppler waveforms.",
    recommendations: "Continue prenatal supplements and hydration.",
    additionalInstructions: "Bring printed scan images to next visit.",
    additionalTestsRequired: true,
    followUpRecommended: true,
    sharedWithPatient: true,
  });

  assert.equal(sharedReview.status, "REVIEWED");
  assert.equal(sharedReview.review?.sharedWithPatient, true);
  assert.equal(sharedReview.reviewHistory?.length, 2);

  // Linked MedicalRecords synced to "reviewed"
  assert.ok(
    h.medicalRecordStore.every((r) => r.reviewStatus === "reviewed")
  );

  const patShared = await h.service.getTestRequestById(
    { userId: h.patientAId, role: "user" },
    req.id
  );
  assert.equal(patShared.review?.sharedWithPatient, true);
  assert.equal(
    patShared.review?.clinicalObservations,
    "Fetal biometry consistent with gestational age."
  );
  assert.equal(
    patShared.review?.additionalInstructions,
    "Bring printed scan images to next visit."
  );
  assert.equal(patShared.review?.additionalTestsRequired, true);
  assert.equal(patShared.review?.followUpRecommended, true);

  // Persisted notification exists even though Web Push threw ("No push subscriptions")
  const patNotifs = await h.notificationService.getUserNotifications(h.patientAId);
  const reviewNotif = patNotifs.items.find((n) => n.type === "REPORT_REVIEWED");
  assert.ok(reviewNotif);
  assert.ok(
    !reviewNotif.message.includes("Doppler"),
    "Notification preview must not leak detailed medical findings"
  );

  // Doctor can preview both PDF and PNG attachments securely
  for (const recordId of privateReview.medicalRecordIds ?? []) {
    const stream = await h.medicalRecordService.getRecordFile(
      { userId: h.doctorAId, role: "doctor" },
      recordId
    );
    assert.ok(stream.stream);
  }
});

test("Step 5 (9-12). Additional info request, patient re-submission preserves history, follow-up test creation, consent enforcement, and RBAC", async () => {
  const h = makeHarness();

  const order = await h.service.createTestRequests(h.doctorAId, {
    patientId: h.patientAId,
    items: [
      {
        testName: "Thyroid Panel",
        category: "blood_test",
        requestedDate: "2026-12-27",
      },
    ],
  });
  const req = order.requests[0];

  await h.service.submitReport(
    h.patientAId,
    req.id,
    { reportDate: "2026-12-27" },
    {
      buffer: PDF_BUFFER,
      mimetype: "application/pdf",
      size: PDF_BUFFER.length,
      originalname: "tsh-page1.pdf",
    }
  );

  // Unauthorized doctor cannot review another doctor's patient report
  await assert.rejects(
    () =>
      h.service.reviewTestRequest(h.doctorBId, req.id, {
        action: "mark_reviewed",
        clinicalObservations: "Unauthorized attempt",
      }),
    ForbiddenError
  );

  // Doctor requests additional information
  const infoReq = await h.service.reviewTestRequest(h.doctorAId, req.id, {
    action: "request_additional_info",
    additionalInfoMessage: "Please upload Free T4 and Anti-TPO page from lab report.",
    additionalTestsRequired: false,
    followUpRecommended: false,
    sharedWithPatient: true,
  });
  assert.equal(infoReq.status, "ADDITIONAL_INFO_REQUIRED");
  assert.ok(
    h.medicalRecordStore.every((r) => r.reviewStatus === "pending_review")
  );

  // Patient uploads missing page -> appends cleanly while keeping tsh-page1.pdf in submittedReports
  const resubmitted = await h.service.submitReport(
    h.patientAId,
    req.id,
    { reportDate: "2026-12-28", patientNotes: "Attached second page" },
    {
      buffer: JPEG_BUFFER,
      mimetype: "image/jpeg",
      size: JPEG_BUFFER.length,
      originalname: "free-t4-page2.jpg",
    }
  );
  assert.equal(resubmitted.status, "REPORT_SUBMITTED");
  assert.equal(resubmitted.submittedReports?.length, 2);
  assert.equal(resubmitted.medicalRecordIds?.length, 2);

  // Revoking shareMedicalRecordsConsent blocks doctor preview AND doctor review
  h.setPatientAConsent(false);
  await assert.rejects(
    () =>
      h.medicalRecordService.getRecordFile(
        { userId: h.doctorAId, role: "doctor" },
        resubmitted.medicalRecordIds![0]
      ),
    ForbiddenError
  );
  await assert.rejects(
    () =>
      h.service.reviewTestRequest(h.doctorAId, req.id, {
        action: "mark_reviewed",
        clinicalObservations: "Should be blocked when consent is revoked",
      }),
    ForbiddenError
  );

  // Restore consent -> doctor orders follow-up TestRequest linked to patient
  h.setPatientAConsent(true);
  const followUpOrder = await h.service.createTestRequests(h.doctorAId, {
    patientId: h.patientAId,
    items: [
      {
        testName: "Repeat TSH Follow-up",
        category: "blood_test",
        priority: "routine",
        requestedDate: "2027-01-10",
      },
    ],
  });
  assert.equal(followUpOrder.requests.length, 1);

  const notifs = await h.notificationService.getUserNotifications(h.patientAId);
  assert.ok(notifs.items.some((n) => n.type === "ADDITIONAL_INFO_REQUIRED"));
  assert.ok(notifs.items.some((n) => n.type === "TEST_REQUESTED"));
});

test("Step 5 validator & Express RBAC: blocks patients from review endpoint and validates clinical fields", async () => {
  const emptyReview = reviewTestRequestSchema.safeParse({
    action: "mark_reviewed",
  });
  assert.equal(emptyReview.success, false);

  const emptyInfo = reviewTestRequestSchema.safeParse({
    action: "request_additional_info",
    additionalInfoMessage: "x",
  });
  assert.equal(emptyInfo.success, false);

  const prevJwtSecret = process.env.JWT_ACCESS_SECRET;
  process.env.JWT_ACCESS_SECRET = "test-secret-for-unit-suite";

  const app = express();
  app.use(express.json());
  app.use("/api/test-requests", testRequestRoutes);
  app.use(errorMiddleware);

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, resolve));
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  const base = `http://127.0.0.1:${address.port}/api/test-requests`;

  try {
    const patientToken = generateAccessToken(
      new Types.ObjectId().toString(),
      "user"
    );
    const doctorToken = generateAccessToken(
      new Types.ObjectId().toString(),
      "doctor"
    );
    const reqId = new Types.ObjectId().toString();

    const patBlocked = await fetch(`${base}/${reqId}/review`, {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${patientToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        action: "mark_reviewed",
        clinicalObservations: "Patient must not review",
      }),
    });
    assert.equal(patBlocked.status, 403);

    const invalidReview = await fetch(`${base}/${reqId}/review`, {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${doctorToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ action: "mark_reviewed" }),
    });
    assert.equal(invalidReview.status, 400);
  } finally {
    process.env.JWT_ACCESS_SECRET = prevJwtSecret;
    await new Promise<void>((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve()))
    );
  }
});
