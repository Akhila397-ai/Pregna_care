import test from "node:test";
import assert from "node:assert/strict";
import { Types } from "mongoose";
import express from "express";
import http from "node:http";
import { Readable } from "node:stream";

import MedicalRecordModel, {
  IMedicalRecordDocument,
} from "../src/models/medicalRecord.model.js";
import { MedicalRecordRepository } from "../src/repositories/medicalRecord/implementation/medicalRecord.repository.js";
import { MedicalRecordService } from "../src/services/medicalRecord/implementation/medicalRecord.service.js";
import {
  MEDICAL_RECORD_MAX_FILE_SIZE,
  resolvePrivateLocalPath,
  sanitizeFileName,
  StorageProvider,
  validateMedicalRecordFile,
} from "../src/utils/s3Upload.js";
import { generateAccessToken } from "../src/utils/jwt.js";
import { errorMiddleware } from "../src/middleware/error.middleware.js";
import medicalRecordRoutes from "../src/routes/medicalRecord.routes.js";
import {
  AppError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from "../src/shared/errors/AppError.js";
import type { IMedicalRecordRepository } from "../src/repositories/medicalRecord/interface/IMedicalRecord.repository.js";
import type { IPrimaryDoctorRepository } from "../src/repositories/primaryDoctor/interface/IPrimaryDoctor.repository.js";
import type { IAppointmentRepository } from "../src/repositories/appointment/interface/IAppointment.repository.js";
import { B2StorageService } from "../src/services/storage/implementation/b2Storage.service.js";

const PDF_BUFFER = Buffer.from("%PDF-1.4\n1 0 obj\n<<>>\nendobj\n%%EOF");
const PNG_BUFFER = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
]);
const JPEG_BUFFER = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);

const makeRecordDoc = (
  overrides: Partial<{
    _id: Types.ObjectId;
    patientId: Types.ObjectId;
    title: string;
    category: IMedicalRecordDocument["category"];
    description?: string;
    documentDate: Date;
    fileName: string;
    originalFileName: string;
    mimeType: IMedicalRecordDocument["mimeType"];
    fileSize: number;
    storageKey: string;
    storageProvider: StorageProvider;
    createdAt: Date;
    updatedAt: Date;
  }> = {}
): IMedicalRecordDocument =>
  ({
    _id: overrides._id ?? new Types.ObjectId(),
    patientId: overrides.patientId ?? new Types.ObjectId(),
    title: overrides.title ?? "20 Week Ultrasound",
    category: overrides.category ?? "ultrasound",
    description: overrides.description,
    documentDate: overrides.documentDate ?? new Date("2026-12-01T00:00:00.000Z"),
    fileName: overrides.fileName ?? "abc.pdf",
    originalFileName: overrides.originalFileName ?? "anatomy-scan.pdf",
    mimeType: overrides.mimeType ?? "application/pdf",
    fileSize: overrides.fileSize ?? PDF_BUFFER.length,
    storageKey: overrides.storageKey ?? "medical-records/patient1/abc.pdf",
    storageProvider: overrides.storageProvider ?? "s3",
    createdAt: overrides.createdAt ?? new Date("2026-12-07T04:00:00.000Z"),
    updatedAt: overrides.updatedAt ?? new Date("2026-12-07T04:00:00.000Z"),
  }) as unknown as IMedicalRecordDocument;

class TestableMedicalRecordService extends MedicalRecordService {
  public uploadedKeys: string[] = [];
  public deletedKeys: string[] = [];
  public failStorageDelete = false;
  public failStreamRead = false;
  public mockFileContent: Buffer = PDF_BUFFER;

  protected override async uploadObject(
    _buffer: Buffer,
    key: string
  ): Promise<StorageProvider> {
    this.uploadedKeys.push(key);
    return "s3";
  }

  protected override async getObjectStream() {
    if (this.failStreamRead) {
      throw new Error("NoSuchKey");
    }
    return {
      stream: Readable.from(this.mockFileContent),
      contentType: "application/pdf",
      contentLength: this.mockFileContent.length,
    };
  }

  protected override async deleteObjectStrict(key: string): Promise<void> {
    if (this.failStorageDelete) {
      throw new Error("S3 DeleteObject failed");
    }
    this.deletedKeys.push(key);
  }
}

test("validateMedicalRecordFile checks magic bytes, MIME types, size limit, and sanitizes filenames", () => {
  const validPdf = validateMedicalRecordFile({
    buffer: PDF_BUFFER,
    mimetype: "application/pdf",
    size: PDF_BUFFER.length,
    originalname: "../../my scan (1).pdf",
  });
  assert.equal(validPdf.valid, true);
  assert.equal(validPdf.normalizedMimeType, "application/pdf");
  assert.equal(validPdf.sanitizedFileName, "my_scan_1_.pdf");

  const validJpg = validateMedicalRecordFile({
    buffer: JPEG_BUFFER,
    mimetype: "image/jpg",
    size: JPEG_BUFFER.length,
    originalname: "blood-panel.jpg",
  });
  assert.equal(validJpg.valid, true);
  assert.equal(validJpg.normalizedMimeType, "image/jpeg");

  const validPng = validateMedicalRecordFile({
    buffer: PNG_BUFFER,
    mimetype: "image/png",
    size: PNG_BUFFER.length,
    originalname: "rx.png",
  });
  assert.equal(validPng.valid, true);

  // Spoofed executable disguised as PDF
  const spoofedPdf = validateMedicalRecordFile({
    buffer: Buffer.from("<html><script>alert(1)</script></html>"),
    mimetype: "application/pdf",
    size: 40,
    originalname: "evil.pdf",
  });
  assert.equal(spoofedPdf.valid, false);

  // Unsupported MIME
  const unsupported = validateMedicalRecordFile({
    buffer: Buffer.from("MZ..."),
    mimetype: "application/x-msdownload",
    size: 5,
    originalname: "malware.exe",
  });
  assert.equal(unsupported.valid, false);

  // Oversized file (>10MB)
  const oversized = validateMedicalRecordFile({
    buffer: PDF_BUFFER,
    mimetype: "application/pdf",
    size: MEDICAL_RECORD_MAX_FILE_SIZE + 1,
    originalname: "huge.pdf",
  });
  assert.equal(oversized.valid, false);

  // Empty file
  const empty = validateMedicalRecordFile({
    buffer: Buffer.alloc(0),
    mimetype: "application/pdf",
    size: 0,
    originalname: "empty.pdf",
  });
  assert.equal(empty.valid, false);

  // Path traversal guard
  assert.throws(() => resolvePrivateLocalPath("../../etc/passwd"));
  assert.equal(sanitizeFileName("../..//.hidden.pdf"), "hidden.pdf");
});

test("MedicalRecordService rolls back storage upload if MongoDB creation fails", async () => {
  const patientId = new Types.ObjectId().toString();
  const mockRepo = {
    createRecord: async () => {
      throw new Error("MongoDB write error");
    },
  } as unknown as IMedicalRecordRepository;

  const service = new TestableMedicalRecordService(
    mockRepo,
    {} as IPrimaryDoctorRepository,
    {} as IAppointmentRepository,
    new B2StorageService()
  );

  await assert.rejects(
    () =>
      service.uploadRecord(
        patientId,
        {
          title: "Blood Panel",
          category: "blood_test",
          documentDate: "2026-12-07",
        },
        {
          buffer: JPEG_BUFFER,
          mimetype: "image/jpeg",
          size: JPEG_BUFFER.length,
          originalname: "blood-panel.jpg",
        }
      ),
    /MongoDB write error/
  );

  assert.equal(service.uploadedKeys.length, 1);
  assert.deepEqual(service.deletedKeys, service.uploadedKeys);
});

test("MedicalRecordService enforces patient ownership, clinical doctor access, and strict deletion", async () => {
  const patientA = new Types.ObjectId().toString();
  const patientB = new Types.ObjectId().toString();
  const authorizedDoctor = new Types.ObjectId().toString();
  const unauthorizedDoctor = new Types.ObjectId().toString();
  const recordId = new Types.ObjectId().toString();

  const stored = makeRecordDoc({
    _id: new Types.ObjectId(recordId),
    patientId: new Types.ObjectId(patientA),
    storageKey: `medical-records/${patientA}/scan.pdf`,
  });

  let deletedFromDb = false;

  const mockRepo: IMedicalRecordRepository = {
    createRecord: async () => stored,
    findById: async (id) => (id === recordId && !deletedFromDb ? stored : null),
    findByIdForPatient: async (id, pid) =>
      id === recordId && pid === patientA && !deletedFromDb ? stored : null,
    findPaginatedByPatient: async () => ({
      items: [stored],
      total: 1,
      summary: {
        totalDocuments: 1,
        ultrasoundCount: 1,
        bloodTestCount: 0,
        recentUploadsCount: 1,
      },
    }),
    deleteByIdForPatient: async (id, pid) => {
      if (id === recordId && pid === patientA && !deletedFromDb) {
        deletedFromDb = true;
        return stored;
      }
      return null;
    },
  };

  const mockPrimaryRepo = {
    findActiveRelationship: async (pid: string) =>
      pid === patientA
        ? { doctorId: new Types.ObjectId(authorizedDoctor), status: "active" }
        : null,
  } as unknown as IPrimaryDoctorRepository;

  const mockAptRepo = {
    findDoctorAppointments: async () => [],
  } as unknown as IAppointmentRepository;

  const service = new TestableMedicalRecordService(
    mockRepo,
    mockPrimaryRepo,
    mockAptRepo,
    new B2StorageService()
  );

  // Patient A can access metadata & stream file
  const meta = await service.getRecordById(
    { userId: patientA, role: "user" },
    recordId
  );
  assert.equal(meta.id, recordId);
  assert.equal("storageKey" in meta, false);

  const file = await service.getRecordFile(
    { userId: patientA, role: "user" },
    recordId
  );
  assert.equal(file.mimeType, "application/pdf");
  assert.equal(file.fileName, "anatomy-scan.pdf");

  // Patient B cannot access or delete Patient A's record
  await assert.rejects(
    () => service.getRecordById({ userId: patientB, role: "user" }, recordId),
    NotFoundError
  );
  await assert.rejects(
    () => service.deleteRecord(patientB, recordId),
    NotFoundError
  );

  // Authorized doctor can read, unauthorized doctor & admin are rejected
  const doctorView = await service.getRecordById(
    { userId: authorizedDoctor, role: "doctor" },
    recordId
  );
  assert.equal(doctorView.id, recordId);

  await assert.rejects(
    () =>
      service.getRecordById(
        { userId: unauthorizedDoctor, role: "doctor" },
        recordId
      ),
    ForbiddenError
  );
  await assert.rejects(
    () =>
      service.getRecordById(
        { userId: new Types.ObjectId().toString(), role: "admin" },
        recordId
      ),
    ForbiddenError
  );

  // Missing storage file returns NotFoundError cleanly
  service.failStreamRead = true;
  await assert.rejects(
    () => service.getRecordFile({ userId: patientA, role: "user" }, recordId),
    NotFoundError
  );
  service.failStreamRead = false;

  // Storage delete failure aborts DB deletion
  service.failStorageDelete = true;
  await assert.rejects(
    () => service.deleteRecord(patientA, recordId),
    AppError
  );
  assert.equal(deletedFromDb, false);

  // Succeeding storage delete removes DB record
  service.failStorageDelete = false;
  await service.deleteRecord(patientA, recordId);
  assert.equal(deletedFromDb, true);
  assert.deepEqual(service.deletedKeys, [stored.storageKey]);
});

test("MedicalRecordService validates date ranges on list query", async () => {
  const service = new TestableMedicalRecordService(
    {} as IMedicalRecordRepository,
    {} as IPrimaryDoctorRepository,
    {} as IAppointmentRepository,
    new B2StorageService()
  );

  await assert.rejects(
    () =>
      service.getPatientRecords(new Types.ObjectId().toString(), {
        page: 1,
        limit: 10,
        startDate: "2026-12-10",
        endDate: "2026-12-01",
        sort: "newest",
      }),
    ValidationError
  );
});

test("MedicalRecordRepository builds filtered, regex-escaped search and sorted queries", async () => {
  const repo = new MedicalRecordRepository();
  const originalFind = MedicalRecordModel.find;
  const originalCount = MedicalRecordModel.countDocuments;
  let capturedFilter: Record<string, unknown> | null = null;
  let capturedSort: Record<string, unknown> | null = null;

  MedicalRecordModel.find = ((filter: Record<string, unknown>) => {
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
  }) as unknown as typeof MedicalRecordModel.find;

  MedicalRecordModel.countDocuments = (async () =>
    0) as unknown as typeof MedicalRecordModel.countDocuments;

  try {
    const pid = new Types.ObjectId().toString();
    await repo.findPaginatedByPatient(pid, {
      page: 1,
      limit: 10,
      category: "blood_test",
      startDate: new Date("2026-12-01T00:00:00.000Z"),
      endDate: new Date("2026-12-07T23:59:59.999Z"),
      search: "CBC (Panel)+",
      sort: "upload_newest",
    });

    assert.ok(capturedFilter);
    assert.ok(
      (capturedFilter as Record<string, unknown>).patientId instanceof Types.ObjectId
    );
    assert.equal(
      (capturedFilter as Record<string, unknown>).category,
      "blood_test"
    );
    assert.deepEqual((capturedFilter as Record<string, unknown>).title, {
      $regex: "CBC \\(Panel\\)\\+",
      $options: "i",
    });
    assert.deepEqual(capturedSort, { createdAt: -1 });
  } finally {
    MedicalRecordModel.find = originalFind;
    MedicalRecordModel.countDocuments = originalCount;
  }
});

test("MedicalRecord routes enforce role auth, reject unsupported upload MIME, and validate params", async () => {
  const app = express();
  app.use(express.json());
  app.use("/api/medical-records", medicalRecordRoutes);
  app.use(errorMiddleware);

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, resolve));
  const address = server.address();
  const port = typeof address === "object" && address ? address.port : 0;
  const baseUrl = `http://127.0.0.1:${port}/api/medical-records`;

  try {
    // Unauthenticated
    const unauth = await fetch(baseUrl);
    assert.equal(unauth.status, 401);

    // Doctor cannot call patient-only upload or delete routes
    const doctorToken = generateAccessToken(
      new Types.ObjectId().toString(),
      "doctor"
    );
    const docUpload = await fetch(baseUrl, {
      method: "POST",
      headers: { Authorization: `Bearer ${doctorToken}` },
    });
    assert.equal(docUpload.status, 403);

    const docDelete = await fetch(
      `${baseUrl}/${new Types.ObjectId().toString()}`,
      {
        method: "DELETE",
        headers: { Authorization: `Bearer ${doctorToken}` },
      }
    );
    assert.equal(docDelete.status, 403);

    // Patient uploading unsupported file type -> 400
    const patientToken = generateAccessToken(
      new Types.ObjectId().toString(),
      "user"
    );
    const form = new FormData();
    form.append("title", "Bad Upload");
    form.append("category", "other");
    form.append("documentDate", "2026-12-07");
    form.append(
      "file",
      new Blob(["<script>alert(1)</script>"], { type: "text/html" }),
      "bad.html"
    );

    const badUpload = await fetch(baseUrl, {
      method: "POST",
      headers: { Authorization: `Bearer ${patientToken}` },
      body: form,
    });
    assert.equal(badUpload.status, 400);

    // Invalid ID param -> 400
    const badView = await fetch(`${baseUrl}/invalid-id/view`, {
      headers: { Authorization: `Bearer ${patientToken}` },
    });
    assert.equal(badView.status, 400);
  } finally {
    await new Promise<void>((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve()))
    );
  }
});
