import test, { mock } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { Readable } from 'node:stream';
import express from 'express';
import { Types } from 'mongoose';

import { AdminController } from '../src/controllers/admin/implementation/admin.controller.js';
import { AdminService } from '../src/services/admin/implementation/admin.service.js';
import { MedicalRecordService } from '../src/services/medicalRecord/implementation/medicalRecord.service.js';
import { isAdmin } from '../src/middleware/auth.middleware.js';
import { validateParams, validateQuery } from '../src/middleware/validate.middleware.js';
import {
  adminTestRequestIdParamSchema,
  adminTestRequestQuerySchema,
  adminTestRequestReportParamSchema,
} from '../src/validators/admin.validator.js';
import { errorMiddleware } from '../src/middleware/error.middleware.js';
import { container } from '../src/container/index.js';
import { TYPES } from '../src/container/types.js';
import { generateAccessToken } from '../src/utils/jwt.js';
import type { IAdminRepository } from '../src/repositories/admin/interface/IAdmin.repository.js';
import type { IStorageService } from '../src/services/storage/interface/IStorage.service.js';
import type {
  AdminTestRequestPaginatedFilter,
  ITestRequestRepository,
} from '../src/repositories/testRequest/interface/ITestRequest.repository.js';
import type { IMedicalRecordRepository } from '../src/repositories/medicalRecord/interface/IMedicalRecord.repository.js';
import type { IUserRepository } from '../src/repositories/auth/interface/IUser.repository.js';
import type { IDoctorRepository } from '../src/repositories/doctor/interface/IDoctor.repository.js';
import type { IPrimaryDoctorRepository } from '../src/repositories/primaryDoctor/interface/IPrimaryDoctor.repository.js';
import type { IAppointmentRepository } from '../src/repositories/appointment/interface/IAppointment.repository.js';
import type { ITestRequestDocument } from '../src/models/testRequest.model.js';
import type { IMedicalRecordDocument } from '../src/models/medicalRecord.model.js';
import type { DoctorApplicationWithUser } from '../src/types/doctor.js';
import type { userData } from '../src/types/user.js';

type StoredUser = userData & { _id: Types.ObjectId };

const createMonitoringHarness = () => {
  const adminId = new Types.ObjectId();
  const patientAId = new Types.ObjectId();
  const patientBId = new Types.ObjectId();
  const doctorUserId = new Types.ObjectId();
  const doctorAppId = new Types.ObjectId();
  const relationshipId = new Types.ObjectId();

  const req1Id = new Types.ObjectId();
  const req2Id = new Types.ObjectId();
  const req3Id = new Types.ObjectId();

  const linkedRecordId = new Types.ObjectId();
  const unrelatedRecordId = new Types.ObjectId();

  const users = new Map<string, StoredUser>([
    [
      adminId.toString(),
      {
        _id: adminId,
        name: 'Admin Monitor',
        fullName: 'Admin Monitor',
        email: 'admin@pregnacare.test',
        password: 'hash',
        role: 'admin',
        isBlocked: false,
        isVerified: true,
        isDeleted: false,
        createdAt: new Date(),
        updatedAt: new Date(),
        imageUrl: '',
        onboardingType: null,
        isOnboarded: true,
      },
    ],
    [
      patientAId.toString(),
      {
        _id: patientAId,
        name: 'Ananya Sharma',
        fullName: 'Ananya Sharma',
        email: 'ananya@pregnacare.test',
        password: 'hash',
        role: 'user',
        isBlocked: false,
        isVerified: true,
        isDeleted: false,
        createdAt: new Date(),
        updatedAt: new Date(),
        imageUrl: '',
        onboardingType: 'pregnant',
        isOnboarded: true,
      },
    ],
    [
      patientBId.toString(),
      {
        _id: patientBId,
        name: 'Meera Menon',
        fullName: 'Meera Menon',
        email: 'meera@pregnacare.test',
        password: 'hash',
        role: 'user',
        isBlocked: false,
        isVerified: true,
        isDeleted: false,
        createdAt: new Date(),
        updatedAt: new Date(),
        imageUrl: '',
        onboardingType: 'pregnant',
        isOnboarded: true,
      },
    ],
    [
      doctorUserId.toString(),
      {
        _id: doctorUserId,
        name: 'Dr. Ritu Verma',
        fullName: 'Dr. Ritu Verma',
        email: 'ritu@pregnacare.test',
        password: 'hash',
        role: 'doctor',
        isBlocked: false,
        isVerified: true,
        isDeleted: false,
        createdAt: new Date(),
        updatedAt: new Date(),
        imageUrl: '',
        onboardingType: null,
        isOnboarded: true,
      },
    ],
  ]);

  const doctorEntry: DoctorApplicationWithUser = {
    application: {
      _id: doctorAppId,
      userId: doctorUserId,
      fullName: 'Dr. Ritu Verma',
      specialization: 'OB-GYN',
      qualification: 'MD',
      experience: 10,
      registrationNumber: 'REG-101',
      consultationFee: 800,
      clinicName: 'Care Clinic',
      clinicAddress: 'Kochi',
      availability: { days: ['Monday'], startTime: '09:00', endTime: '17:00' },
      profileImage: 'doctor-profiles/ritu.jpg',
      degreeCertificateUrl: 'doctor-docs/deg.pdf',
      registrationCertificateUrl: 'doctor-docs/reg.pdf',
      governmentIdUrl: 'doctor-docs/gov.pdf',
      status: 'approved',
      isBlocked: false,
      isDeleted: false,
    },
    user: {
      _id: doctorUserId,
      name: 'Dr. Ritu Verma',
      fullName: 'Dr. Ritu Verma',
      email: 'ritu@pregnacare.test',
      isBlocked: false,
      isVerified: true,
      isDeleted: false,
    },
  };

  const makePopulatedUser = (id: Types.ObjectId) => {
    const u = users.get(id.toString())!;
    return { _id: u._id, name: u.name, fullName: u.fullName, email: u.email };
  };

  const requests = [
    {
      _id: req1Id,
      patientId: makePopulatedUser(patientAId),
      doctorId: makePopulatedUser(doctorUserId),
      primaryDoctorRelationshipId: relationshipId,
      createdBy: doctorUserId,
      orderGroupId: 'grp-1',
      testName: 'Complete Blood Count (CBC)',
      normalizedTestName: 'complete blood count (cbc)',
      category: 'blood_test',
      priority: 'routine',
      fastingRequired: false,
      instructions: 'Morning sample preferred',
      requestedDate: new Date('2026-12-01T00:00:00.000Z'),
      dueDate: new Date('2026-12-03T00:00:00.000Z'),
      status: 'REVIEWED',
      medicalRecordId: linkedRecordId,
      medicalRecordIds: [linkedRecordId],
      submittedReports: [
        {
          medicalRecordId: linkedRecordId,
          fileName: 'cbc-report.pdf',
          originalFileName: 'Ananya_CBC_Lab.pdf',
          mimeType: 'application/pdf',
          fileSize: 20480,
          reportDate: new Date('2026-12-02T00:00:00.000Z'),
          uploadedAt: new Date('2026-12-02T10:30:00.000Z'),
        },
      ],
      review: {
        reviewStatus: 'reviewed',
        clinicalObservations: 'Hemoglobin within normal range',
        additionalTestsRequired: false,
        followUpRecommended: false,
        sharedWithPatient: true,
        sharedAt: new Date('2026-12-02T12:00:00.000Z'),
        reviewedBy: doctorUserId,
        reviewedAt: new Date('2026-12-02T12:00:00.000Z'),
      },
      reviewHistory: [
        {
          reviewStatus: 'reviewed',
          clinicalObservations: 'Hemoglobin within normal range',
          additionalTestsRequired: false,
          followUpRecommended: false,
          sharedWithPatient: true,
          sharedAt: new Date('2026-12-02T12:00:00.000Z'),
          reviewedBy: doctorUserId,
          reviewedAt: new Date('2026-12-02T12:00:00.000Z'),
          medicalRecordIds: [linkedRecordId],
        },
      ],
      deletedAt: null,
      createdAt: new Date('2026-12-01T08:00:00.000Z'),
      updatedAt: new Date('2026-12-02T12:00:00.000Z'),
    },
    {
      _id: req2Id,
      patientId: makePopulatedUser(patientBId),
      doctorId: makePopulatedUser(doctorUserId),
      primaryDoctorRelationshipId: relationshipId,
      createdBy: doctorUserId,
      orderGroupId: 'grp-2',
      testName: 'Anomaly Scan',
      normalizedTestName: 'anomaly scan',
      category: 'ultrasound_scan',
      priority: 'urgent',
      fastingRequired: false,
      requestedDate: new Date('2026-12-10T00:00:00.000Z'),
      status: 'REPORT_SUBMITTED',
      medicalRecordId: linkedRecordId,
      medicalRecordIds: [linkedRecordId],
      submittedReports: [
        {
          medicalRecordId: linkedRecordId,
          fileName: 'anomaly.pdf',
          originalFileName: 'Meera_Anomaly.pdf',
          mimeType: 'application/pdf',
          fileSize: 40960,
          reportDate: new Date('2026-12-11T00:00:00.000Z'),
          uploadedAt: new Date('2026-12-11T09:00:00.000Z'),
        },
      ],
      review: null,
      reviewHistory: [],
      deletedAt: null,
      createdAt: new Date('2026-12-10T08:00:00.000Z'),
      updatedAt: new Date('2026-12-11T09:00:00.000Z'),
    },
    {
      _id: req3Id,
      patientId: makePopulatedUser(patientAId),
      doctorId: makePopulatedUser(doctorUserId),
      primaryDoctorRelationshipId: relationshipId,
      createdBy: doctorUserId,
      orderGroupId: 'grp-3',
      testName: 'Thyroid Profile (TSH)',
      normalizedTestName: 'thyroid profile (tsh)',
      category: 'blood_test',
      priority: 'routine',
      fastingRequired: true,
      requestedDate: new Date('2026-12-15T00:00:00.000Z'),
      status: 'REQUESTED',
      submittedReports: [],
      review: null,
      reviewHistory: [],
      deletedAt: null,
      createdAt: new Date('2026-12-15T08:00:00.000Z'),
      updatedAt: new Date('2026-12-15T08:00:00.000Z'),
    },
  ] as unknown as ITestRequestDocument[];

  const records = new Map<string, IMedicalRecordDocument>([
    [
      linkedRecordId.toString(),
      {
        _id: linkedRecordId,
        patientId: patientAId,
        title: 'Ananya CBC Report',
        category: 'blood_test',
        recordDate: new Date('2026-12-02T00:00:00.000Z'),
        fileName: 'cbc-report.pdf',
        originalFileName: 'Ananya_CBC_Lab.pdf',
        mimeType: 'application/pdf',
        fileSize: 20480,
        storageKey: 'medical-records/private-cbc-secret-key.pdf',
        storageProvider: 'local',
        isDeleted: false,
      } as unknown as IMedicalRecordDocument,
    ],
    [
      unrelatedRecordId.toString(),
      {
        _id: unrelatedRecordId,
        patientId: patientBId,
        title: 'Unrelated Private Record',
        category: 'prescription',
        recordDate: new Date('2026-12-05T00:00:00.000Z'),
        fileName: 'private.pdf',
        originalFileName: 'Private_Rx.pdf',
        mimeType: 'application/pdf',
        fileSize: 10240,
        storageKey: 'medical-records/unrelated-secret.pdf',
        storageProvider: 'local',
        isDeleted: false,
      } as unknown as IMedicalRecordDocument,
    ],
  ]);

  const testRequestRepository: ITestRequestRepository = {
    async createMany() {
      return [];
    },
    async findById(requestId: string) {
      return requests.find((r) => String(r._id) === requestId) ?? null;
    },
    async findByIdempotencyKey() {
      return [];
    },
    async findActiveDuplicate() {
      return null;
    },
    async findPaginated() {
      return {
        items: requests,
        total: requests.length,
        summary: {
          total: 3,
          requested: 1,
          reportSubmitted: 1,
          additionalInfoRequired: 0,
          reviewed: 1,
          urgent: 0,
          cancelled: 0,
        },
      };
    },
    async findPaginatedForAdmin(filter: AdminTestRequestPaginatedFilter) {
      let filtered = [...requests];

      if (filter.status) {
        filtered = filtered.filter((r) => r.status === filter.status);
      }

      if (filter.reportStatus === 'uploaded') {
        filtered = filtered.filter(
          (r) => (r.submittedReports?.length ?? 0) > 0 || Boolean(r.medicalRecordId)
        );
      } else if (filter.reportStatus === 'not_uploaded') {
        filtered = filtered.filter(
          (r) => (r.submittedReports?.length ?? 0) === 0 && !r.medicalRecordId
        );
      } else if (filter.reportStatus === 'awaiting_review') {
        filtered = filtered.filter((r) => r.status === 'REPORT_SUBMITTED');
      } else if (filter.reportStatus === 'reviewed') {
        filtered = filtered.filter((r) => r.review?.reviewStatus === 'reviewed');
      } else if (filter.reportStatus === 'additional_info_required') {
        filtered = filtered.filter(
          (r) => r.review?.reviewStatus === 'additional_info_required'
        );
      }

      if (filter.search?.trim()) {
        const q = filter.search.trim().toLowerCase();
        filtered = filtered.filter((r) => {
          const p = r.patientId as unknown as { fullName?: string; name?: string };
          const d = r.doctorId as unknown as { fullName?: string; name?: string };
          return (
            r.testName.toLowerCase().includes(q) ||
            (p.fullName || p.name || '').toLowerCase().includes(q) ||
            (d.fullName || d.name || '').toLowerCase().includes(q)
          );
        });
      }

      filtered.sort((a, b) => {
        const diff =
          new Date(a.requestedDate).getTime() - new Date(b.requestedDate).getTime();
        return filter.sort === 'oldest' ? diff : -diff;
      });

      const start = (filter.page - 1) * filter.limit;
      const items = filtered.slice(start, start + filter.limit);

      return {
        items,
        total: filtered.length,
        summary: {
          total: 3,
          requested: 1,
          reportSubmitted: 1,
          additionalInfoRequired: 0,
          reviewed: 1,
          urgent: 0,
          cancelled: 0,
        },
      };
    },
    async cancelRequest() {
      return null;
    },
    async markReportSubmitted() {
      return null;
    },
  };

  const medicalRecordRepository = {
    async findById(id: string) {
      return records.get(id) ?? null;
    },
  } as unknown as IMedicalRecordRepository;

  const storageService = {
    isCloudConfigured: () => false,
    generateObjectKey: (folder: string) => `${folder}/mock.pdf`,
    uploadPublicOrManagedObject: async (_b: Buffer, key: string) => key,
    uploadPrivateObject: async () => 'local' as const,
    getPrivateObjectStream: async (key: string) => {
      const content = Buffer.from(`%PDF-MOCK:${key}`);
      return {
        stream: Readable.from([content]),
        contentType: 'application/pdf',
        contentLength: content.length,
      };
    },
    getSignedUrl: async () => '',
    deleteObjectStrict: async () => {},
    deleteObject: async () => {},
  } as unknown as IStorageService;

  const adminRepository = {} as unknown as IAdminRepository;
  const userRepository = {
    async findById(id: string) {
      return users.get(id) ?? null;
    },
  } as unknown as IUserRepository;
  const doctorRepository = {
    async findApplicationByUserId(userId: string) {
      return userId === doctorUserId.toString() ? doctorEntry : null;
    },
  } as unknown as IDoctorRepository;

  const primaryDoctorRepository = {
    async findActiveRelationship() {
      return null;
    },
  } as unknown as IPrimaryDoctorRepository;
  const appointmentRepository = {
    async findDoctorAppointments() {
      return [];
    },
  } as unknown as IAppointmentRepository;

  const adminService = new AdminService(
    adminRepository,
    storageService,
    testRequestRepository,
    medicalRecordRepository
  );
  const adminController = new AdminController(adminService);
  const medicalRecordService = new MedicalRecordService(
    medicalRecordRepository,
    primaryDoctorRepository,
    appointmentRepository,
    storageService
  );

  const app = express();
  app.use(express.json());
  app.get(
    '/api/admin/test-requests',
    ...isAdmin,
    validateQuery(adminTestRequestQuerySchema),
    adminController.getTestRequests
  );
  app.get(
    '/api/admin/test-requests/:requestId',
    ...isAdmin,
    validateParams(adminTestRequestIdParamSchema),
    adminController.getTestRequestById
  );
  app.get(
    '/api/admin/test-requests/:requestId/reports/:recordId/file',
    ...isAdmin,
    validateParams(adminTestRequestReportParamSchema),
    adminController.getTestRequestReportFile
  );
  app.use(errorMiddleware);

  return {
    app,
    adminToken: generateAccessToken(adminId.toString(), 'admin'),
    patientToken: generateAccessToken(patientAId.toString(), 'user'),
    doctorToken: generateAccessToken(doctorUserId.toString(), 'doctor'),
    adminId,
    patientAId,
    doctorUserId,
    req1Id,
    req2Id,
    req3Id,
    linkedRecordId,
    unrelatedRecordId,
    userRepository,
    doctorRepository,
    medicalRecordService,
  };
};

async function withServer(
  app: express.Express,
  fn: (baseUrl: string) => Promise<void>
): Promise<void> {
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  if (!address || typeof address === 'string') {
    throw new Error('Failed to bind test server');
  }
  const baseUrl = `http://127.0.0.1:${address.port}`;
  try {
    await fn(baseUrl);
  } finally {
    await new Promise<void>((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve()))
    );
  }
}

test('Admin TestRequest Monitoring: enforces admin-only RBAC, pagination, search, filters, and sorting', async () => {
  const harness = createMonitoringHarness();
  const originalGet = container.get.bind(container);
  const getMock = mock.method(container, 'get', (serviceIdentifier: unknown) => {
    if (serviceIdentifier === TYPES.UserRepository) return harness.userRepository;
    if (serviceIdentifier === TYPES.DoctorRepository) return harness.doctorRepository;
    return originalGet(serviceIdentifier as never);
  });

  try {
    await withServer(harness.app, async (baseUrl) => {
      // Unauthenticated -> 401
      const unauthRes = await fetch(`${baseUrl}/api/admin/test-requests`);
      assert.equal(unauthRes.status, 401);

      // Patient -> 403
      const patientRes = await fetch(`${baseUrl}/api/admin/test-requests`, {
        headers: { Authorization: `Bearer ${harness.patientToken}` },
      });
      assert.equal(patientRes.status, 403);

      // Doctor -> 403
      const doctorRes = await fetch(`${baseUrl}/api/admin/test-requests`, {
        headers: { Authorization: `Bearer ${harness.doctorToken}` },
      });
      assert.equal(doctorRes.status, 403);

      // Admin paginated listing (page 1, limit 2, newest first)
      const page1Res = await fetch(
        `${baseUrl}/api/admin/test-requests?page=1&limit=2&sort=newest`,
        { headers: { Authorization: `Bearer ${harness.adminToken}` } }
      );
      assert.equal(page1Res.status, 200);
      const page1Json = (await page1Res.json()) as {
        success: boolean;
        data: {
          items: Array<{ id: string; testName: string }>;
          pagination: {
            total: number;
            page: number;
            limit: number;
            totalPages: number;
            hasNextPage: boolean;
            hasPrevPage: boolean;
          };
          summary: { total: number; reviewed: number; reportSubmitted: number };
        };
      };
      assert.equal(page1Json.data.items.length, 2);
      assert.equal(page1Json.data.items[0].testName, 'Thyroid Profile (TSH)');
      assert.equal(page1Json.data.pagination.total, 3);
      assert.equal(page1Json.data.pagination.totalPages, 2);
      assert.equal(page1Json.data.pagination.hasNextPage, true);
      assert.equal(page1Json.data.pagination.hasPrevPage, false);
      assert.equal(page1Json.data.summary.total, 3);

      // Oldest sort
      const oldestRes = await fetch(
        `${baseUrl}/api/admin/test-requests?page=1&limit=10&sort=oldest`,
        { headers: { Authorization: `Bearer ${harness.adminToken}` } }
      );
      const oldestJson = (await oldestRes.json()) as {
        data: { items: Array<{ testName: string }> };
      };
      assert.equal(
        oldestJson.data.items[0].testName,
        'Complete Blood Count (CBC)'
      );

      // Search by patient name ("Meera")
      const searchRes = await fetch(
        `${baseUrl}/api/admin/test-requests?search=Meera`,
        { headers: { Authorization: `Bearer ${harness.adminToken}` } }
      );
      const searchJson = (await searchRes.json()) as {
        data: { items: Array<{ testName: string; patientName: string }> };
      };
      assert.equal(searchJson.data.items.length, 1);
      assert.equal(searchJson.data.items[0].patientName, 'Meera Menon');

      // Filter by reportStatus=not_uploaded
      const notUploadedRes = await fetch(
        `${baseUrl}/api/admin/test-requests?reportStatus=not_uploaded`,
        { headers: { Authorization: `Bearer ${harness.adminToken}` } }
      );
      const notUploadedJson = (await notUploadedRes.json()) as {
        data: { items: Array<{ testName: string; reportUploaded: boolean }> };
      };
      assert.equal(notUploadedJson.data.items.length, 1);
      assert.equal(notUploadedJson.data.items[0].reportUploaded, false);
    });
  } finally {
    getMock.mock.restore();
  }
});

test('Admin TestRequest Details & Secure Report Access: handles details, missing 404, unauthorized access, and preserves MedicalRecordService RBAC', async () => {
  const harness = createMonitoringHarness();
  const originalGet = container.get.bind(container);
  const getMock = mock.method(container, 'get', (serviceIdentifier: unknown) => {
    if (serviceIdentifier === TYPES.UserRepository) return harness.userRepository;
    if (serviceIdentifier === TYPES.DoctorRepository) return harness.doctorRepository;
    return originalGet(serviceIdentifier as never);
  });

  try {
    await withServer(harness.app, async (baseUrl) => {
      // Details retrieval (no raw storageKey or public URL)
      const detailRes = await fetch(
        `${baseUrl}/api/admin/test-requests/${harness.req1Id.toString()}`,
        { headers: { Authorization: `Bearer ${harness.adminToken}` } }
      );
      assert.equal(detailRes.status, 200);
      const detailText = await detailRes.text();
      assert.equal(detailText.includes('storageKey'), false);
      assert.equal(detailText.includes('private-cbc-secret-key'), false);
      const detailJson = JSON.parse(detailText) as {
        data: {
          id: string;
          patientName: string;
          doctorName: string;
          submittedReports: Array<{ originalFileName: string; medicalRecordId: string }>;
          review: { reviewStatus: string };
          reviewHistory: Array<{ reviewStatus: string }>;
        };
      };
      assert.equal(detailJson.data.id, harness.req1Id.toString());
      assert.equal(detailJson.data.submittedReports.length, 1);
      assert.equal(detailJson.data.review.reviewStatus, 'reviewed');
      assert.equal(detailJson.data.reviewHistory.length, 1);

      // Missing TestRequest -> 404
      const missingRes = await fetch(
        `${baseUrl}/api/admin/test-requests/${new Types.ObjectId().toString()}`,
        { headers: { Authorization: `Bearer ${harness.adminToken}` } }
      );
      assert.equal(missingRes.status, 404);

      // Unauthorized report access (patient & doctor rejected on admin report route)
      const patientReportRes = await fetch(
        `${baseUrl}/api/admin/test-requests/${harness.req1Id.toString()}/reports/${harness.linkedRecordId.toString()}/file`,
        { headers: { Authorization: `Bearer ${harness.patientToken}` } }
      );
      assert.equal(patientReportRes.status, 403);

      // Unlinked medical record cannot be accessed through another TestRequest -> 404
      const unlinkedRes = await fetch(
        `${baseUrl}/api/admin/test-requests/${harness.req1Id.toString()}/reports/${harness.unrelatedRecordId.toString()}/file`,
        { headers: { Authorization: `Bearer ${harness.adminToken}` } }
      );
      assert.equal(unlinkedRes.status, 404);

      // Authorized admin report stream succeeds with private headers
      const adminReportRes = await fetch(
        `${baseUrl}/api/admin/test-requests/${harness.req1Id.toString()}/reports/${harness.linkedRecordId.toString()}/file`,
        { headers: { Authorization: `Bearer ${harness.adminToken}` } }
      );
      assert.equal(adminReportRes.status, 200);
      assert.equal(
        adminReportRes.headers.get('cache-control'),
        'private, no-store, max-age=0'
      );
      assert.equal(
        adminReportRes.headers.get('x-content-type-options'),
        'nosniff'
      );
      const bodyText = await adminReportRes.text();
      assert.ok(bodyText.includes('%PDF-MOCK:'));

      // Patient/doctor MedicalRecordService access rules remain unchanged (admin role still denied there, patient owner allowed)
      await assert.rejects(
        () =>
          harness.medicalRecordService.getRecordFile(
            { userId: harness.adminId.toString(), role: 'admin' },
            harness.linkedRecordId.toString()
          ),
        {
          name: 'ForbiddenError',
          message: /permission to access/i,
        }
      );

      const ownerStream = await harness.medicalRecordService.getRecordFile(
        { userId: harness.patientAId.toString(), role: 'user' },
        harness.linkedRecordId.toString()
      );
      assert.equal(ownerStream.fileName, 'Ananya_CBC_Lab.pdf');
    });
  } finally {
    getMock.mock.restore();
  }
});
