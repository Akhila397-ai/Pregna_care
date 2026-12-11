import test from "node:test";
import assert from "node:assert/strict";
import { Types } from "mongoose";
import express from "express";
import http from "node:http";
import { Readable } from "node:stream";

import {
  ITestRecordDocument,
  ITestReport,
} from "../src/models/testRecord.model.js";
import { IScheduleItemDocument } from "../src/models/scheduleItem.model.js";
import { TestRecordService } from "../src/services/testRecord/implementation/testRecord.service.js";
import {
  createTestRecordSchema,
  testIdParamSchema,
  testListQuerySchema,
  updateTestRecordSchema,
  updateTestStatusSchema,
} from "../src/validators/testRecord.validator.js";
import { generateAccessToken } from "../src/utils/jwt.js";
import { errorMiddleware } from "../src/middleware/error.middleware.js";
import testRecordRoutes from "../src/routes/testRecord.routes.js";
import {
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from "../src/shared/errors/AppError.js";
import type { ITestRecordRepository } from "../src/repositories/testRecord/interface/ITestRecord.repository.js";
import type { IPrimaryDoctorRepository } from "../src/repositories/primaryDoctor/interface/IPrimaryDoctor.repository.js";
import type { IAppointmentRepository } from "../src/repositories/appointment/interface/IAppointment.repository.js";
import type { IScheduleRepository } from "../src/repositories/schedule/interface/ISchedule.repository.js";
import type { IUserRepository } from "../src/repositories/auth/interface/IUser.repository.js";
import type { IStorageService } from "../src/services/storage/interface/IStorage.service.js";

const PDF_BUFFER = Buffer.from("%PDF-1.4\n1 0 obj\n<<>>\nendobj\n%%EOF");
const PNG_BUFFER = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
]);

const makeTestDoc = (
  overrides: Partial<{
    _id: Types.ObjectId;
    patientId: Types.ObjectId | { _id: Types.ObjectId; name: string; fullName?: string; email?: string };
    doctorId: Types.ObjectId | { _id: Types.ObjectId; name: string; specialization?: string };
    appointmentId: Types.ObjectId | null;
    scheduleItemId: Types.ObjectId | null;
    testName: string;
    testType: ITestRecordDocument["testType"];
    testDate: Date;
    testTime: string;
    hospitalName: string;
    description: string;
    instructions: string;
    resultsSummary: string;
    status: ITestRecordDocument["status"];
    report: ITestReport | null;
    reminder: { enabled: boolean; reminderTime?: string };
    notes: string;
    deletedAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
  }> = {}
): ITestRecordDocument =>
  ({
    _id: overrides._id ?? new Types.ObjectId(),
    patientId: overrides.patientId ?? new Types.ObjectId(),
    doctorId: overrides.doctorId ?? new Types.ObjectId(),
    appointmentId: overrides.appointmentId ?? null,
    scheduleItemId: overrides.scheduleItemId ?? null,
    testName: overrides.testName ?? "Anomaly Scan (Level II)",
    testType: overrides.testType ?? "anomaly_scan",
    testDate: overrides.testDate ?? new Date("2026-12-18T00:00:00.000Z"),
    testTime: overrides.testTime ?? "10:30",
    hospitalName: overrides.hospitalName ?? "Apollo Fetal Care Center",
    description: overrides.description ?? "Detailed second-trimester organ scan",
    instructions: overrides.instructions ?? "Arrive 15 minutes early with full bladder",
    resultsSummary: overrides.resultsSummary,
    status: overrides.status ?? "scheduled",
    report: overrides.report ?? null,
    reminder: overrides.reminder ?? { enabled: true, reminderTime: "08:00" },
    notes: overrides.notes ?? "Routine 20-week scan",
    deletedAt: overrides.deletedAt ?? null,
    createdAt: overrides.createdAt ?? new Date("2026-12-08T06:00:00.000Z"),
    updatedAt: overrides.updatedAt ?? new Date("2026-12-08T06:00:00.000Z"),
  }) as unknown as ITestRecordDocument;

const makeHarness = (options?: {
  doctorAuthorized?: boolean;
  authorizedViaAppointment?: boolean;
}) => {
  const doctorId = new Types.ObjectId();
  const otherDoctorId = new Types.ObjectId();
  const patientId = new Types.ObjectId();
  const otherPatientId = new Types.ObjectId();

  const store = new Map<string, ITestRecordDocument>();
  const scheduleCreates: Array<Record<string, unknown>> = [];
  const scheduleUpdates: Array<{ itemId: string; userId: string; data: Record<string, unknown> }> = [];
  const scheduleCompletions: Array<{ itemId: string; userId: string; isCompleted: boolean }> = [];
  const scheduleDeletes: Array<{ itemId: string; userId: string }> = [];
  const uploadedObjects: Array<{ key: string; mimeType: string; size: number }> = [];
  const deletedObjects: Array<{ key: string; provider?: string }> = [];

  let failSetReport = false;

  const testRecordRepository: ITestRecordRepository = {
    async createTest(data) {
      const doc = makeTestDoc({
        patientId: new Types.ObjectId(data.patientId),
        doctorId: new Types.ObjectId(data.doctorId),
        appointmentId: data.appointmentId ? new Types.ObjectId(data.appointmentId) : null,
        scheduleItemId: data.scheduleItemId ? new Types.ObjectId(data.scheduleItemId) : null,
        testName: data.testName,
        testType: data.testType,
        testDate: data.testDate,
        testTime: data.testTime,
        hospitalName: data.hospitalName,
        description: data.description,
        instructions: data.instructions,
        resultsSummary: data.resultsSummary,
        status: data.status,
        reminder: data.reminder,
        notes: data.notes,
      });
      store.set(doc._id.toString(), doc);
      return doc;
    },
    async findById(testId) {
      const doc = store.get(testId);
      if (!doc || doc.deletedAt) return null;
      return doc;
    },
    async findPaginated(filter) {
      const all = Array.from(store.values()).filter((d) => !d.deletedAt);
      const filtered = all.filter((d) => {
        if (filter.patientId && String(d.patientId) !== filter.patientId) return false;
        if (filter.doctorId && String(d.doctorId) !== filter.doctorId) return false;
        if (filter.testType && d.testType !== filter.testType) return false;
        if (filter.status && d.status !== filter.status) return false;
        return true;
      });
      return {
        items: filtered,
        total: filtered.length,
        summary: {
          total: filtered.length,
          scheduled: filtered.filter((d) => d.status === "scheduled").length,
          completed: filtered.filter((d) => d.status === "completed").length,
          resultsAvailable: filtered.filter((d) => d.status === "results_available").length,
          cancelled: filtered.filter((d) => d.status === "cancelled").length,
        },
      };
    },
    async updateById(testId, data) {
      const doc = store.get(testId);
      if (!doc || doc.deletedAt) return null;
      const mut = doc as unknown as Record<string, unknown>;
      if (data.testName !== undefined) mut.testName = data.testName;
      if (data.testType !== undefined) mut.testType = data.testType;
      if (data.testDate !== undefined) mut.testDate = data.testDate;
      if (data.testTime !== undefined) mut.testTime = data.testTime ?? undefined;
      if (data.hospitalName !== undefined) mut.hospitalName = data.hospitalName;
      if (data.description !== undefined) mut.description = data.description ?? undefined;
      if (data.instructions !== undefined) mut.instructions = data.instructions ?? undefined;
      if (data.resultsSummary !== undefined) mut.resultsSummary = data.resultsSummary ?? undefined;
      if (data.status !== undefined) mut.status = data.status;
      if (data.scheduleItemId !== undefined) {
        mut.scheduleItemId = data.scheduleItemId ? new Types.ObjectId(data.scheduleItemId) : null;
      }
      if (data.reminder !== undefined) mut.reminder = data.reminder;
      if (data.notes !== undefined) mut.notes = data.notes ?? undefined;
      return doc;
    },
    async setReport(testId, report) {
      if (failSetReport) {
        throw new Error("Simulated DB failure during setReport");
      }
      const doc = store.get(testId);
      if (!doc || doc.deletedAt) return null;
      (doc as unknown as { report: ITestReport }).report = report;
      return doc;
    },
    async softDeleteById(testId) {
      const doc = store.get(testId);
      if (!doc || doc.deletedAt) return false;
      (doc as unknown as { deletedAt: Date }).deletedAt = new Date();
      return true;
    },
    async getAdminOverview() {
      const all = Array.from(store.values()).filter((d) => !d.deletedAt);
      const countMap = new Map<ITestRecordDocument["testType"], number>();
      for (const item of all) {
        countMap.set(item.testType, (countMap.get(item.testType) ?? 0) + 1);
      }
      return {
        summary: {
          total: all.length,
          scheduled: all.filter((d) => d.status === "scheduled").length,
          completed: all.filter((d) => d.status === "completed").length,
          resultsAvailable: all.filter((d) => d.status === "results_available").length,
          cancelled: all.filter((d) => d.status === "cancelled").length,
        },
        byType: Array.from(countMap.entries()).map(([testType, count]) => ({
          testType,
          count,
        })),
        recentRecords: all,
      };
    },
  };

  const primaryDoctorRepository = {
    async findActiveRelationship(pid: string) {
      if (options?.doctorAuthorized === false) return null;
      if (pid !== patientId.toString()) return null;
      return { doctorId, patientId, status: "active" };
    },
    async findRequestsForDoctor() {
      return [];
    },
  } as unknown as IPrimaryDoctorRepository;

  const appointmentRepository = {
    async findDoctorAppointments(did: string) {
      if (!options?.authorizedViaAppointment) return [];
      if (did !== doctorId.toString()) return [];
      return [{ patientId, doctorId, status: "scheduled" }];
    },
  } as unknown as IAppointmentRepository;

  const scheduleRepository = {
    async createitem(data: Record<string, unknown>) {
      scheduleCreates.push(data);
      return { _id: new Types.ObjectId() } as unknown as IScheduleItemDocument;
    },
    async updateItem(itemId: string, userId: string, data: Record<string, unknown>) {
      scheduleUpdates.push({ itemId, userId, data });
      return { _id: new Types.ObjectId(itemId) } as unknown as IScheduleItemDocument;
    },
    async setCompleted(itemId: string, userId: string, isCompleted: boolean) {
      scheduleCompletions.push({ itemId, userId, isCompleted });
      return { _id: new Types.ObjectId(itemId), isCompleted } as unknown as IScheduleItemDocument;
    },
    async deleteItem(itemId: string, userId: string) {
      scheduleDeletes.push({ itemId, userId });
      return true;
    },
  } as unknown as IScheduleRepository;

  const userRepository = {
    async findById(id: string) {
      if (id === patientId.toString()) {
        return { _id: patientId, name: "Jane Patient", role: "user" };
      }
      if (id === otherPatientId.toString()) {
        return { _id: otherPatientId, name: "Other Patient", role: "user" };
      }
      return null;
    },
  } as unknown as IUserRepository;

  const storageService: IStorageService = {
    async uploadPrivateObject(buffer, key, mimeType) {
      uploadedObjects.push({ key, mimeType, size: buffer.length });
      return "b2";
    },
    async getPrivateObjectStream() {
      return {
        stream: Readable.from(PDF_BUFFER),
        contentType: "application/pdf",
        contentLength: PDF_BUFFER.length,
      };
    },
    async getSignedUrl(
      key: string,
      opts?: { contentDisposition?: string; expiresIn?: number; contentType?: string }
    ) {
      return `https://signed.example.com/${encodeURIComponent(key)}?cd=${encodeURIComponent(opts?.contentDisposition ?? "")}`;
    },
    async deleteObjectStrict(key, provider) {
      deletedObjects.push({ key, provider });
    },
    async checkConnectivity() {
      return { ok: true, provider: "b2" };
    },
  };

  const service = new TestRecordService(
    testRecordRepository,
    primaryDoctorRepository,
    appointmentRepository,
    scheduleRepository,
    userRepository,
    storageService
  );

  return {
    doctorId: doctorId.toString(),
    otherDoctorId: otherDoctorId.toString(),
    patientId: patientId.toString(),
    otherPatientId: otherPatientId.toString(),
    service,
    store,
    scheduleCreates,
    scheduleUpdates,
    scheduleCompletions,
    scheduleDeletes,
    uploadedObjects,
    deletedObjects,
    setFailSetReport: (flag: boolean) => {
      failSetReport = flag;
    },
  };
};

test("TestRecord Zod validators enforce dates, times, reminder rules, and IDs", () => {
  const validCreate = createTestRecordSchema.safeParse({
    patientId: new Types.ObjectId().toString(),
    testName: "Oral Glucose Tolerance Test",
    testType: "gtt",
    testDate: "2026-12-22",
    testTime: "08:30",
    hospitalName: "City Maternity Lab",
    reminder: { enabled: true, reminderTime: "07:00" },
  });
  assert.equal(validCreate.success, true);

  const missingReminderTime = createTestRecordSchema.safeParse({
    patientId: new Types.ObjectId().toString(),
    testName: "CBC",
    testType: "blood_test",
    testDate: "2026-12-22",
    hospitalName: "City Lab",
    reminder: { enabled: true },
  });
  assert.equal(missingReminderTime.success, false);

  const badDate = createTestRecordSchema.safeParse({
    patientId: new Types.ObjectId().toString(),
    testName: "CBC",
    testType: "blood_test",
    testDate: "2026-02-30",
    hospitalName: "City Lab",
  });
  assert.equal(badDate.success, false);

  const emptyUpdate = updateTestRecordSchema.safeParse({});
  assert.equal(emptyUpdate.success, false);

  const validStatus = updateTestStatusSchema.safeParse({
    status: "results_available",
    resultsSummary: "Fasting glucose 84 mg/dL — normal range.",
  });
  assert.equal(validStatus.success, true);

  assert.equal(testIdParamSchema.safeParse({ testId: "not-an-object-id" }).success, false);
  assert.equal(
    testListQuerySchema.safeParse({ startDate: "2026-12-20", endDate: "2026-12-10" }).success,
    false
  );
});

test("TestRecordService creates scheduled test without resultsSummary, syncs ScheduleItem, reschedules, completes, and cancels", async () => {
  const h = makeHarness();

  // Create test without resultsSummary
  const created = await h.service.createTest(h.doctorId, {
    patientId: h.patientId,
    testName: "NT Scan",
    testType: "nt_scan",
    testDate: "2026-12-20",
    testTime: "09:15",
    hospitalName: "Sunrise Imaging",
    instructions: "Drink 500ml water 30 mins prior",
    reminder: { enabled: true, reminderTime: "07:30" },
  });

  assert.equal(created.status, "scheduled");
  assert.equal(created.resultsSummary, undefined);
  assert.ok(created.scheduleItemId);
  assert.equal(h.scheduleCreates.length, 1);
  assert.equal(h.scheduleCreates[0].category, "test_scan");
  assert.equal(h.scheduleCreates[0].source, "doctor");
  assert.equal(h.scheduleCreates[0].date, "2026-12-20");

  // Reschedule test -> resets reminder delivery on linked ScheduleItem
  const rescheduled = await h.service.updateTest(h.doctorId, created.id, {
    testDate: "2026-12-24",
    reminder: { enabled: true, reminderTime: "08:00" },
  });
  assert.equal(rescheduled.testDate.slice(0, 10), "2026-12-24");
  assert.equal(h.scheduleUpdates.length, 1);
  assert.equal(h.scheduleUpdates[0].data.date, "2026-12-24");
  assert.equal(h.scheduleUpdates[0].data.resetReminderDelivery, true);

  // Mark results available -> marks ScheduleItem completed
  const completed = await h.service.updateTestStatus(h.doctorId, created.id, {
    status: "results_available",
    resultsSummary: "Nuchal translucency 1.4 mm, normal low-risk screen.",
  });
  assert.equal(completed.status, "results_available");
  assert.match(completed.resultsSummary ?? "", /1\.4 mm/);
  assert.equal(h.scheduleCompletions.length, 1);
  assert.equal(h.scheduleCompletions[0].isCompleted, true);

  // Cancel test -> deletes ScheduleItem reminder but preserves TestRecord
  const cancelled = await h.service.updateTestStatus(h.doctorId, created.id, {
    status: "cancelled",
  });
  assert.equal(cancelled.status, "cancelled");
  assert.equal(cancelled.reminder.enabled, false);
  assert.equal(cancelled.scheduleItemId, undefined);
  assert.equal(h.scheduleDeletes.length, 1);
});

test("TestRecordService enforces RBAC across patient, unauthorized doctor, and privacy-safe admin", async () => {
  const h = makeHarness();

  await assert.rejects(
    () =>
      h.service.createTest(h.otherDoctorId, {
        patientId: h.patientId,
        testName: "Thyroid Panel",
        testType: "thyroid_test",
        testDate: "2026-12-19",
        hospitalName: "Central Diagnostics",
      }),
    ForbiddenError
  );

  const created = await h.service.createTest(h.doctorId, {
    patientId: h.patientId,
    testName: "Thyroid Profile",
    testType: "thyroid_test",
    testDate: "2026-12-19",
    hospitalName: "Central Diagnostics",
    resultsSummary: "TSH 2.1 mIU/L",
    status: "results_available",
    instructions: "Morning fasting preferred",
  });

  // Patient owner can view
  const own = await h.service.getTestById(
    { userId: h.patientId, role: "user" },
    created.id
  );
  assert.equal(own.id, created.id);
  assert.equal(own.resultsSummary, "TSH 2.1 mIU/L");

  // Other patient receives NotFoundError
  await assert.rejects(
    () => h.service.getTestById({ userId: h.otherPatientId, role: "user" }, created.id),
    NotFoundError
  );

  // Unassigned doctor receives ForbiddenError
  await assert.rejects(
    () => h.service.getTestById({ userId: h.otherDoctorId, role: "doctor" }, created.id),
    ForbiddenError
  );

  // Admin overview exposes non-sensitive monitoring fields only
  const adminOverview = await h.service.getAdminOverview();
  assert.equal(adminOverview.summary.total, 1);
  assert.equal(adminOverview.recentRecords.length, 1);
  const rec = adminOverview.recentRecords[0] as unknown as Record<string, unknown>;
  assert.equal("resultsSummary" in rec, false);
  assert.equal("instructions" in rec, false);
  assert.equal("notes" in rec, false);
  assert.equal("report" in rec, false);
});

test("TestRecordService report upload validates files, replaces safely, rolls back on DB failure, and cleans up on delete", async () => {
  const h = makeHarness();

  const created = await h.service.createTest(h.doctorId, {
    patientId: h.patientId,
    testName: "Growth Scan",
    testType: "growth_scan",
    testDate: "2026-12-28",
    hospitalName: "Care Scan Clinic",
  });

  // Reject executable masquerading as PDF
  await assert.rejects(
    () =>
      h.service.uploadReport(h.doctorId, created.id, {
        originalname: "fake.pdf",
        mimetype: "application/pdf",
        size: 16,
        buffer: Buffer.from("MZ-NOT-A-PDF-FILE"),
      }),
    ValidationError
  );

  // Upload valid PDF report
  const withPdf = await h.service.uploadReport(h.doctorId, created.id, {
    originalname: "growth-scan-report.pdf",
    mimetype: "application/pdf",
    size: PDF_BUFFER.length,
    buffer: PDF_BUFFER,
  });
  assert.ok(withPdf.report);
  assert.equal(withPdf.report?.mimeType, "application/pdf");
  const firstKey = h.uploadedObjects[0].key;
  assert.match(firstKey, new RegExp(`^test-reports/${h.patientId}/`));

  // Replace with PNG -> deletes old PDF object
  const withPng = await h.service.uploadReport(h.doctorId, created.id, {
    originalname: "growth-scan.png",
    mimetype: "image/png",
    size: PNG_BUFFER.length,
    buffer: PNG_BUFFER,
  });
  assert.equal(withPng.report?.mimeType, "image/png");
  assert.equal(h.deletedObjects.some((d) => d.key === firstKey), true);
  const secondKey = h.uploadedObjects[1].key;

  // Patient can stream report & generate signed URL
  const streamResult = await h.service.getReportFile(
    { userId: h.patientId, role: "user" },
    created.id
  );
  assert.equal(streamResult.mimeType, "image/png");
  const signed = await h.service.getReportSignedUrl(
    { userId: h.patientId, role: "user" },
    created.id,
    "attachment"
  );
  assert.match(decodeURIComponent(signed.url), /cd=attachment;/);

  // Simulate DB write failure during upload -> newly uploaded storage object is rolled back
  h.setFailSetReport(true);
  await assert.rejects(
    () =>
      h.service.uploadReport(h.doctorId, created.id, {
        originalname: "retry.pdf",
        mimetype: "application/pdf",
        size: PDF_BUFFER.length,
        buffer: PDF_BUFFER,
      }),
    /Simulated DB failure/
  );
  const rolledBackKey = h.uploadedObjects[2].key;
  assert.equal(h.deletedObjects.some((d) => d.key === rolledBackKey), true);
  h.setFailSetReport(false);

  // Soft delete removes storage object and linked ScheduleItem
  await h.service.deleteTest(h.doctorId, created.id);
  assert.equal(h.deletedObjects.some((d) => d.key === secondKey), true);
  assert.equal(h.scheduleDeletes.length, 1);
  assert.equal(await h.service.getTestById({ userId: h.doctorId, role: "doctor" }, created.id).catch(() => null), null);
});

test("TestRecord routes enforce RBAC across Patient, Doctor, Admin and validate requests", async () => {
  const app = express();
  app.use(express.json());
  app.use("/api/tests", testRecordRoutes);
  app.use(errorMiddleware);

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, resolve));
  const address = server.address();
  const port = typeof address === "object" && address ? address.port : 0;
  const baseUrl = `http://127.0.0.1:${port}/api/tests`;

  const patientToken = generateAccessToken(new Types.ObjectId().toString(), "user");
  const doctorToken = generateAccessToken(new Types.ObjectId().toString(), "doctor");
  const adminToken = generateAccessToken(new Types.ObjectId().toString(), "admin");
  const fakeTestId = new Types.ObjectId().toString();

  try {
    // Unauthenticated
    const unauth = await fetch(baseUrl);
    assert.equal(unauth.status, 401);

    // Patient cannot create, update status, upload report, delete, or view admin overview
    const patientCreate = await fetch(baseUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${patientToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({}),
    });
    assert.equal(patientCreate.status, 403);

    const patientStatus = await fetch(`${baseUrl}/${fakeTestId}/status`, {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${patientToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ status: "completed" }),
    });
    assert.equal(patientStatus.status, 403);

    const patientUpload = await fetch(`${baseUrl}/${fakeTestId}/report`, {
      method: "POST",
      headers: { Authorization: `Bearer ${patientToken}` },
    });
    assert.equal(patientUpload.status, 403);

    const patientDelete = await fetch(`${baseUrl}/${fakeTestId}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${patientToken}` },
    });
    assert.equal(patientDelete.status, 403);

    const patientAdminOverview = await fetch(`${baseUrl}/admin/overview`, {
      headers: { Authorization: `Bearer ${patientToken}` },
    });
    assert.equal(patientAdminOverview.status, 403);

    // Admin cannot access clinical patient/doctor test list or reports
    const adminList = await fetch(baseUrl, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(adminList.status, 403);

    const adminReport = await fetch(`${baseUrl}/${fakeTestId}/report`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(adminReport.status, 403);

    // Doctor cannot access admin overview
    const doctorAdminOverview = await fetch(`${baseUrl}/admin/overview`, {
      headers: { Authorization: `Bearer ${doctorToken}` },
    });
    assert.equal(doctorAdminOverview.status, 403);

    // Invalid ID param -> 400
    const invalidParam = await fetch(`${baseUrl}/bad-id`, {
      headers: { Authorization: `Bearer ${patientToken}` },
    });
    assert.equal(invalidParam.status, 400);

    // Doctor uploading unsupported file type -> 400
    const form = new FormData();
    form.append(
      "file",
      new Blob(["<script>alert(1)</script>"], { type: "text/html" }),
      "report.html"
    );
    const badUpload = await fetch(`${baseUrl}/${fakeTestId}/report`, {
      method: "POST",
      headers: { Authorization: `Bearer ${doctorToken}` },
      body: form,
    });
    assert.equal(badUpload.status, 400);
  } finally {
    await new Promise<void>((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve()))
    );
  }
});
