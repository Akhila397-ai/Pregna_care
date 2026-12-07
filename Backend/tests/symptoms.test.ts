import test from "node:test";
import assert from "node:assert/strict";
import { Types } from "mongoose";
import express from "express";
import http from "node:http";

import SymptomModel, { ISymptomDocument } from "../src/models/symptom.model.js";
import { SymptomRepository } from "../src/repositories/symptom/implementation/symptom.repository.js";
import { SymptomService } from "../src/services/symptom/implementation/symptom.service.js";
import {
  createSymptomSchema,
  symptomIdParamSchema,
  symptomListQuerySchema,
  updateSymptomSchema,
} from "../src/validators/symptom.validator.js";
import { evaluateSymptomSafety } from "../src/mapper/symptom.mapper.js";
import { NotFoundError, ValidationError } from "../src/shared/errors/AppError.js";
import { generateAccessToken } from "../src/utils/jwt.js";
import symptomRoutes from "../src/routes/symptom.routes.js";
import { errorMiddleware } from "../src/middleware/error.middleware.js";
import type { ISymptomRepository } from "../src/repositories/symptom/interface/ISymptom.repository.js";

const makeSymptomDoc = (
  overrides: Partial<{
    _id: Types.ObjectId;
    patientId: Types.ObjectId;
    symptomName: string;
    category: ISymptomDocument["category"];
    severity: ISymptomDocument["severity"];
    date: Date;
    time: string;
    notes?: string;
    deletedAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
  }> = {}
): ISymptomDocument =>
  ({
    _id: overrides._id ?? new Types.ObjectId(),
    patientId: overrides.patientId ?? new Types.ObjectId(),
    symptomName: overrides.symptomName ?? "Nausea",
    category: overrides.category ?? "digestive",
    severity: overrides.severity ?? "mild",
    date: overrides.date ?? new Date("2026-12-07T00:00:00.000Z"),
    time: overrides.time ?? "09:00",
    notes: overrides.notes,
    deletedAt: overrides.deletedAt ?? null,
    createdAt: overrides.createdAt ?? new Date("2026-12-07T03:30:00.000Z"),
    updatedAt: overrides.updatedAt ?? new Date("2026-12-07T03:30:00.000Z"),
  }) as unknown as ISymptomDocument;

test("evaluateSymptomSafety flags concerning symptoms and very severe entries", () => {
  assert.equal(evaluateSymptomSafety("Nausea", "mild").isUrgentWarning, false);
  assert.equal(evaluateSymptomSafety("Headache", "mild").isUrgentWarning, false);
  assert.equal(evaluateSymptomSafety("Headache", "severe").isUrgentWarning, true);
  assert.equal(evaluateSymptomSafety("Vaginal Bleeding", "mild").isUrgentWarning, true);
  assert.equal(evaluateSymptomSafety("Back Pain", "very_severe").isUrgentWarning, true);
});

test("Symptom validators reject invalid inputs and accept valid symptom payloads", () => {
  const valid = createSymptomSchema.safeParse({
    symptomName: "Heartburn",
    category: "digestive",
    severity: "moderate",
    date: "2026-12-07",
    time: "14:30",
    notes: "After lunch",
  });
  assert.equal(valid.success, true);

  const invalidDate = createSymptomSchema.safeParse({
    symptomName: "Heartburn",
    category: "digestive",
    severity: "moderate",
    date: "2026-02-30",
    time: "14:30",
  });
  assert.equal(invalidDate.success, false);

  const emptyUpdate = updateSymptomSchema.safeParse({});
  assert.equal(emptyUpdate.success, false);

  const badRange = symptomListQuerySchema.safeParse({
    startDate: "2026-12-10",
    endDate: "2026-12-05",
  });
  assert.equal(badRange.success, false);

  const badId = symptomIdParamSchema.safeParse({ id: "not-an-objectid" });
  assert.equal(badId.success, false);
});

test("SymptomService CRUD operations map DTOs and enforce ownership", async () => {
  const patientA = new Types.ObjectId().toString();
  const patientB = new Types.ObjectId().toString();
  const symptomId = new Types.ObjectId().toString();

  const store = new Map<string, ISymptomDocument>();

  const mockRepo: ISymptomRepository = {
    createSymptom: async (data) => {
      const doc = makeSymptomDoc({
        _id: new Types.ObjectId(symptomId),
        patientId: new Types.ObjectId(data.patientId),
        symptomName: data.symptomName,
        category: data.category,
        severity: data.severity,
        date: data.date,
        time: data.time,
        notes: data.notes,
      });
      store.set(doc._id.toString(), doc);
      return doc;
    },
    findByIdForPatient: async (id, pid) => {
      const doc = store.get(id);
      if (!doc || doc.patientId.toString() !== pid || doc.deletedAt) return null;
      return doc;
    },
    findPaginatedByPatient: async (pid, filter) => {
      const all = Array.from(store.values()).filter((doc) => {
        if (doc.patientId.toString() !== pid || doc.deletedAt) return false;
        if (filter.category && doc.category !== filter.category) return false;
        if (filter.severity && doc.severity !== filter.severity) return false;
        return true;
      });
      return { items: all, total: all.length };
    },
    findForAnalytics: async (pid) =>
      Array.from(store.values()).filter(
        (doc) => doc.patientId.toString() === pid && !doc.deletedAt
      ),
    updateForPatient: async (id, pid, data) => {
      const doc = store.get(id);
      if (!doc || doc.patientId.toString() !== pid || doc.deletedAt) return null;
      if (data.symptomName !== undefined) doc.symptomName = data.symptomName;
      if (data.severity !== undefined) doc.severity = data.severity;
      if (data.notes === null) doc.notes = undefined;
      else if (data.notes !== undefined) doc.notes = data.notes;
      return doc;
    },
    deleteForPatient: async (id, pid) => {
      const doc = store.get(id);
      if (!doc || doc.patientId.toString() !== pid || doc.deletedAt) return false;
      doc.deletedAt = new Date();
      return true;
    },
  };

  const service = new SymptomService(mockRepo);

  // Create for patient A
  const created = await service.createSymptom(patientA, {
    symptomName: "Headache",
    category: "physical",
    severity: "severe",
    date: "2026-12-07",
    time: "10:15",
    notes: "Throbbing pain",
  });
  assert.equal(created.id, symptomId);
  assert.equal(created.isUrgentWarning, true);

  // Patient B cannot read, update, or delete Patient A's record
  await assert.rejects(
    () => service.getSymptomById(patientB, symptomId),
    NotFoundError
  );
  await assert.rejects(
    () => service.updateSymptom(patientB, symptomId, { severity: "mild" }),
    NotFoundError
  );
  await assert.rejects(
    () => service.deleteSymptom(patientB, symptomId),
    NotFoundError
  );

  // Patient A can update and clear notes
  const updated = await service.updateSymptom(patientA, symptomId, {
    severity: "mild",
    notes: null,
  });
  assert.equal(updated.severity, "mild");
  assert.equal(updated.notes, undefined);
  assert.equal(updated.isUrgentWarning, false);

  // Patient A paginated history
  const history = await service.getSymptoms(patientA, {
    page: 1,
    limit: 10,
    sort: "newest",
  });
  assert.equal(history.items.length, 1);
  assert.equal(history.pagination.total, 1);

  // Delete for Patient A, then retrieval fails with NotFoundError
  await service.deleteSymptom(patientA, symptomId);
  await assert.rejects(
    () => service.getSymptomById(patientA, symptomId),
    NotFoundError
  );
});

test("SymptomService.getSymptoms validates date range ordering", async () => {
  const service = new SymptomService({} as ISymptomRepository);
  await assert.rejects(
    () =>
      service.getSymptoms(new Types.ObjectId().toString(), {
        page: 1,
        limit: 10,
        startDate: "2026-12-10",
        endDate: "2026-12-01",
        sort: "newest",
      }),
    ValidationError
  );
});

test("SymptomService.getAnalytics computes empty and populated analytics accurately", async () => {
  const patientId = new Types.ObjectId().toString();
  let dataset: ISymptomDocument[] = [];

  const mockRepo = {
    findForAnalytics: async () => dataset,
  } as unknown as ISymptomRepository;

  const service = new SymptomService(mockRepo);
  const now = new Date("2026-12-07T06:00:00.000Z"); // 2026-12-07 11:30 IST

  const empty = await service.getAnalytics(patientId, undefined, now);
  assert.equal(empty.totalSymptoms, 0);
  assert.equal(empty.symptomsThisWeek, 0);
  assert.equal(empty.mostFrequentSymptom, null);
  assert.equal(empty.averageSeverity, 0);
  assert.equal(empty.averageSeverityLabel, null);
  assert.equal(empty.highSeverityCount, 0);

  dataset = [
    makeSymptomDoc({
      symptomName: "Nausea",
      category: "digestive",
      severity: "mild",
      date: new Date("2026-11-20T00:00:00.000Z"), // outside 7-day window
      time: "08:00",
    }),
    makeSymptomDoc({
      symptomName: "nausea",
      category: "digestive",
      severity: "moderate",
      date: new Date("2026-12-06T00:00:00.000Z"), // within 7-day window
      time: "09:00",
    }),
    makeSymptomDoc({
      symptomName: "Back Pain",
      category: "physical",
      severity: "severe",
      date: new Date("2026-12-06T00:00:00.000Z"),
      time: "18:00",
    }),
    makeSymptomDoc({
      symptomName: "Swelling",
      category: "physical",
      severity: "very_severe",
      date: new Date("2026-12-07T00:00:00.000Z"),
      time: "10:00",
    }),
  ];

  const analytics = await service.getAnalytics(patientId, undefined, now);
  assert.equal(analytics.totalSymptoms, 4);
  assert.equal(analytics.symptomsThisWeek, 3);
  assert.deepEqual(analytics.mostFrequentSymptom, { name: "Nausea", count: 2 });
  // (1 + 2 + 3 + 4) / 4 = 2.5 => severe (>=2.5)
  assert.equal(analytics.averageSeverity, 2.5);
  assert.equal(analytics.averageSeverityLabel, "severe");
  assert.equal(analytics.highSeverityCount, 2);
  assert.deepEqual(analytics.frequencyOverTime, [
    { date: "2026-11-20", count: 1, averageSeverity: 1 },
    { date: "2026-12-06", count: 2, averageSeverity: 2.5 },
    { date: "2026-12-07", count: 1, averageSeverity: 4 },
  ]);
  assert.deepEqual(
    analytics.severityDistribution.map((s) => ({
      severity: s.severity,
      count: s.count,
      percentage: s.percentage,
    })),
    [
      { severity: "mild", count: 1, percentage: 25 },
      { severity: "moderate", count: 1, percentage: 25 },
      { severity: "severe", count: 1, percentage: 25 },
      { severity: "very_severe", count: 1, percentage: 25 },
    ]
  );
});

test("SymptomRepository scopes paginated queries and filters to patientId and deletedAt: null", async () => {
  const repo = new SymptomRepository();
  const originalFind = SymptomModel.find;
  const originalCount = SymptomModel.countDocuments;
  let capturedFilter: Record<string, unknown> | null = null;
  let capturedSort: Record<string, unknown> | null = null;

  SymptomModel.find = ((filter: Record<string, unknown>) => {
    capturedFilter = filter;
    return {
      sort: (s: Record<string, unknown>) => {
        capturedSort = s;
        return {
          skip: () => ({
            limit: async () => [],
          }),
        };
      },
    };
  }) as unknown as typeof SymptomModel.find;

  SymptomModel.countDocuments = (async () => 0) as unknown as typeof SymptomModel.countDocuments;

  try {
    const pid = new Types.ObjectId().toString();
    await repo.findPaginatedByPatient(pid, {
      page: 2,
      limit: 8,
      category: "physical",
      severity: "severe",
      startDate: new Date("2026-12-01T00:00:00.000Z"),
      endDate: new Date("2026-12-07T23:59:59.999Z"),
      sort: "oldest",
    });

    assert.ok(capturedFilter);
    assert.ok((capturedFilter as Record<string, unknown>).patientId instanceof Types.ObjectId);
    assert.equal((capturedFilter as Record<string, unknown>).deletedAt, null);
    assert.equal((capturedFilter as Record<string, unknown>).category, "physical");
    assert.equal((capturedFilter as Record<string, unknown>).severity, "severe");
    assert.deepEqual(capturedSort, { date: 1, time: 1, createdAt: 1 });
  } finally {
    SymptomModel.find = originalFind;
    SymptomModel.countDocuments = originalCount;
  }
});

test("Symptom routes enforce patient role authorization and route ordering", async () => {
  const app = express();
  app.use(express.json());
  app.use("/api/symptoms", symptomRoutes);
  app.use(errorMiddleware);

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, resolve));
  const address = server.address();
  const port = typeof address === "object" && address ? address.port : 0;
  const baseUrl = `http://127.0.0.1:${port}/api/symptoms`;

  try {
    // Unauthenticated request -> 401
    const unauth = await fetch(baseUrl);
    assert.equal(unauth.status, 401);

    // Doctor token -> 403
    const doctorToken = generateAccessToken(
      new Types.ObjectId().toString(),
      "doctor"
    );
    const doctorRes = await fetch(baseUrl, {
      headers: { Authorization: `Bearer ${doctorToken}` },
    });
    assert.equal(doctorRes.status, 403);

    // Patient token with invalid body -> 400 validation error
    const patientToken = generateAccessToken(
      new Types.ObjectId().toString(),
      "user"
    );
    const badPost = await fetch(baseUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${patientToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ symptomName: "" }),
    });
    assert.equal(badPost.status, 400);

    // Patient token requesting invalid :id -> 400 (and not confused with /analytics)
    const badGet = await fetch(`${baseUrl}/not-valid-id`, {
      headers: { Authorization: `Bearer ${patientToken}` },
    });
    assert.equal(badGet.status, 400);
  } finally {
    await new Promise<void>((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve()))
    );
  }
});
