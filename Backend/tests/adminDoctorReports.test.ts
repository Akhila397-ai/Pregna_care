import test, { mock } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import express from 'express';
import { Types } from 'mongoose';

import { DoctorController } from '../src/controllers/doctor/implementation/doctor.controller.js';
import { DoctorService } from '../src/services/doctor/implementation/doctor.service.js';
import { isAdmin } from '../src/middleware/auth.middleware.js';
import {
  validateBody,
  validateParams,
  validateQuery,
} from '../src/middleware/validate.middleware.js';
import {
  adminDoctorReportsQuerySchema,
  doctorReportIdParamSchema,
  resolveDoctorReportSchema,
} from '../src/validators/doctor.validator.js';
import { errorMiddleware } from '../src/middleware/error.middleware.js';
import { container } from '../src/container/index.js';
import { TYPES } from '../src/container/types.js';
import { generateAccessToken } from '../src/utils/jwt.js';
import type { AdminDoctorReportFilterQueryDTO } from '../src/dtos/doctor.dto.js';
import type { IDoctorReportDocument } from '../src/models/doctorReport.model.js';
import type {
  CreateDoctorReportData,
  IDoctorReportRepository,
} from '../src/repositories/doctorReport/interface/IDoctorReport.repository.js';
import type { IUserRepository } from '../src/repositories/auth/interface/IUser.repository.js';
import type { IDoctorRepository } from '../src/repositories/doctor/interface/IDoctor.repository.js';
import type { IStorageService } from '../src/services/storage/interface/IStorage.service.js';
import type { DoctorApplicationWithUser } from '../src/types/doctor.js';
import type { userData } from '../src/types/user.js';

type StoredUser = userData & { _id: Types.ObjectId };

const createDoctorReportsHarness = () => {
  const adminId = new Types.ObjectId();
  const patientAId = new Types.ObjectId();
  const patientBId = new Types.ObjectId();
  const doctorUserId = new Types.ObjectId();
  const doctorAppId = new Types.ObjectId();
  const appointmentId = new Types.ObjectId();

  const report1Id = new Types.ObjectId();
  const report2Id = new Types.ObjectId();
  const report3Id = new Types.ObjectId();

  const users = new Map<string, StoredUser>([
    [
      adminId.toString(),
      {
        _id: adminId,
        name: 'Admin Reviewer',
        fullName: 'Admin Reviewer',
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
        name: 'Divya Nair',
        fullName: 'Divya Nair',
        email: 'divya@pregnacare.test',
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
        name: 'Sneha Rao',
        fullName: 'Sneha Rao',
        email: 'sneha@pregnacare.test',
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
        name: 'Dr. Arjun Pillai',
        fullName: 'Dr. Arjun Pillai',
        email: 'arjun@pregnacare.test',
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
      fullName: 'Dr. Arjun Pillai',
      specialization: 'OB-GYN',
      qualification: 'MD',
      experience: 12,
      registrationNumber: 'REG-202',
      consultationFee: 900,
      clinicName: 'Metro Clinic',
      clinicAddress: 'Kochi',
      availability: { days: ['Monday'], startTime: '09:00', endTime: '17:00' },
      profileImage: 'doctor-profiles/arjun.jpg',
      degreeCertificateUrl: 'doctor-docs/deg.pdf',
      registrationCertificateUrl: 'doctor-docs/reg.pdf',
      governmentIdUrl: 'doctor-docs/gov.pdf',
      status: 'approved',
      isBlocked: false,
      isDeleted: false,
    },
    user: {
      _id: doctorUserId,
      name: 'Dr. Arjun Pillai',
      fullName: 'Dr. Arjun Pillai',
      email: 'arjun@pregnacare.test',
      isBlocked: false,
      isVerified: true,
      isDeleted: false,
    },
  };

  const makeUserRef = (id: Types.ObjectId) => {
    const u = users.get(id.toString())!;
    return { _id: u._id, name: u.name, fullName: u.fullName, email: u.email };
  };

  const reports = [
    {
      _id: report1Id,
      patientId: makeUserRef(patientAId),
      doctorId: makeUserRef(doctorUserId),
      appointmentId: {
        _id: appointmentId,
        appointmentDate: new Date('2026-12-01T00:00:00.000Z'),
        timeSlot: '10:00 AM',
        status: 'completed',
      },
      reason: 'missed_appointment',
      description: 'Doctor did not join the scheduled video consultation.',
      status: 'submitted',
      createdAt: new Date('2026-12-01T10:30:00.000Z'),
      updatedAt: new Date('2026-12-01T10:30:00.000Z'),
    },
    {
      _id: report2Id,
      patientId: makeUserRef(patientBId),
      doctorId: makeUserRef(doctorUserId),
      reason: 'billing_issue',
      description: 'Charged twice for follow-up consultation.',
      status: 'under_investigation',
      adminRemarks: 'Checking payment gateway logs.',
      createdAt: new Date('2026-12-05T14:00:00.000Z'),
      updatedAt: new Date('2026-12-06T09:00:00.000Z'),
    },
    {
      _id: report3Id,
      patientId: makeUserRef(patientAId),
      doctorId: makeUserRef(doctorUserId),
      reason: 'other',
      description: 'Clarification needed on clinic timings.',
      status: 'resolved',
      adminRemarks: 'Updated clinic hours with doctor.',
      resolvedAt: new Date('2026-12-08T12:00:00.000Z'),
      resolvedBy: adminId,
      createdAt: new Date('2026-12-07T08:00:00.000Z'),
      updatedAt: new Date('2026-12-08T12:00:00.000Z'),
    },
  ] as unknown as Array<Record<string, unknown>>;

  const doctorReportRepository: IDoctorReportRepository = {
    async createReport(data: CreateDoctorReportData) {
      const created: Record<string, unknown> = {
        _id: new Types.ObjectId(),
        patientId: makeUserRef(new Types.ObjectId(data.patientId)),
        doctorId: makeUserRef(new Types.ObjectId(data.doctorId)),
        reason: data.reason,
        description: data.description,
        status: 'submitted',
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      reports.push(created);
      return created as unknown as IDoctorReportDocument;
    },
    async findAllReports() {
      return reports as unknown as IDoctorReportDocument[];
    },
    async findPaginatedForAdmin(query: AdminDoctorReportFilterQueryDTO) {
      let filtered = [...reports];
      if (query.status) {
        filtered = filtered.filter((r) => r.status === query.status);
      }
      if (query.reason) {
        filtered = filtered.filter((r) => r.reason === query.reason);
      }
      if (query.search?.trim()) {
        const q = query.search.trim().toLowerCase();
        filtered = filtered.filter((r) => {
          const p = r.patientId as { fullName?: string; name?: string; email?: string };
          const d = r.doctorId as { fullName?: string; name?: string; email?: string };
          return (
            String(r.description).toLowerCase().includes(q) ||
            (p.fullName || p.name || '').toLowerCase().includes(q) ||
            (d.fullName || d.name || '').toLowerCase().includes(q)
          );
        });
      }
      filtered.sort((a, b) => {
        const diff =
          new Date(a.createdAt as Date).getTime() -
          new Date(b.createdAt as Date).getTime();
        return query.sort === 'oldest' ? diff : -diff;
      });
      const start = (query.page - 1) * query.limit;
      const items = filtered.slice(start, start + query.limit);

      return {
        items: items as unknown as IDoctorReportDocument[],
        total: filtered.length,
        summary: {
          total: reports.length,
          submitted: reports.filter((r) => r.status === 'submitted').length,
          underInvestigation: reports.filter(
            (r) => r.status === 'under_investigation'
          ).length,
          resolved: reports.filter((r) => r.status === 'resolved').length,
        },
      };
    },
    async findReportById(reportId: string) {
      const found = reports.find((r) => String(r._id) === reportId);
      return (found ?? null) as unknown as IDoctorReportDocument | null;
    },
    async findReportsByPatientId(patientId: string) {
      return reports.filter(
        (r) => String((r.patientId as { _id: Types.ObjectId })._id) === patientId
      ) as unknown as IDoctorReportDocument[];
    },
    async resolveReport(
      reportId: string,
      adminRemarks: string,
      adminUserId: string,
      status: 'under_investigation' | 'resolved' = 'resolved'
    ) {
      const found = reports.find((r) => String(r._id) === reportId);
      if (!found) return null;
      found.status = status;
      found.adminRemarks = adminRemarks.trim();
      found.updatedAt = new Date();
      if (status === 'resolved') {
        found.resolvedAt = new Date();
        found.resolvedBy = new Types.ObjectId(adminUserId);
      } else {
        delete found.resolvedAt;
        delete found.resolvedBy;
      }
      return found as unknown as IDoctorReportDocument;
    },
  };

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

  const storageService = {} as unknown as IStorageService;

  const doctorService = new DoctorService(
    doctorRepository,
    userRepository,
    {} as never,
    {} as never,
    doctorReportRepository,
    storageService
  );
  const doctorController = new DoctorController(doctorService);

  const app = express();
  app.use(express.json());
  app.get(
    '/api/admin/doctor-reports',
    ...isAdmin,
    validateQuery(adminDoctorReportsQuerySchema),
    doctorController.getDoctorReports
  );
  app.get(
    '/api/admin/doctor-reports/:reportId',
    ...isAdmin,
    validateParams(doctorReportIdParamSchema),
    doctorController.getDoctorReportById
  );
  app.patch(
    '/api/admin/doctor-reports/:reportId/resolve',
    ...isAdmin,
    validateParams(doctorReportIdParamSchema),
    validateBody(resolveDoctorReportSchema),
    doctorController.resolveDoctorReport
  );
  app.use(errorMiddleware);

  return {
    app,
    adminToken: generateAccessToken(adminId.toString(), 'admin'),
    patientToken: generateAccessToken(patientAId.toString(), 'user'),
    doctorToken: generateAccessToken(doctorUserId.toString(), 'doctor'),
    patientAId,
    doctorUserId,
    report1Id,
    report2Id,
    report3Id,
    userRepository,
    doctorRepository,
    doctorService,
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

test('Admin Doctor Reports: enforces admin-only RBAC, pagination, search, filters, and sorting', async () => {
  const harness = createDoctorReportsHarness();
  const originalGet = container.get.bind(container);
  const getMock = mock.method(container, 'get', (serviceIdentifier: unknown) => {
    if (serviceIdentifier === TYPES.UserRepository) return harness.userRepository;
    if (serviceIdentifier === TYPES.DoctorRepository) return harness.doctorRepository;
    return originalGet(serviceIdentifier as never);
  });

  try {
    await withServer(harness.app, async (baseUrl) => {
      // Unauthenticated -> 401
      const unauthRes = await fetch(`${baseUrl}/api/admin/doctor-reports`);
      assert.equal(unauthRes.status, 401);

      // Patient -> 403
      const patientRes = await fetch(`${baseUrl}/api/admin/doctor-reports`, {
        headers: { Authorization: `Bearer ${harness.patientToken}` },
      });
      assert.equal(patientRes.status, 403);

      // Doctor -> 403
      const doctorRes = await fetch(`${baseUrl}/api/admin/doctor-reports`, {
        headers: { Authorization: `Bearer ${harness.doctorToken}` },
      });
      assert.equal(doctorRes.status, 403);

      // Paginated newest first
      const page1Res = await fetch(
        `${baseUrl}/api/admin/doctor-reports?page=1&limit=2&sort=newest`,
        { headers: { Authorization: `Bearer ${harness.adminToken}` } }
      );
      assert.equal(page1Res.status, 200);
      const page1Json = (await page1Res.json()) as {
        data: {
          items: Array<{ id: string; reason: string; status: string }>;
          pagination: {
            total: number;
            page: number;
            totalPages: number;
            hasNextPage: boolean;
          };
          summary: {
            total: number;
            submitted: number;
            underInvestigation: number;
            resolved: number;
          };
        };
      };
      assert.equal(page1Json.data.items.length, 2);
      assert.equal(page1Json.data.items[0].id, harness.report3Id.toString());
      assert.equal(page1Json.data.pagination.total, 3);
      assert.equal(page1Json.data.pagination.hasNextPage, true);
      assert.equal(page1Json.data.summary.total, 3);
      assert.equal(page1Json.data.summary.submitted, 1);
      assert.equal(page1Json.data.summary.underInvestigation, 1);
      assert.equal(page1Json.data.summary.resolved, 1);

      // Search by patient ("Sneha") + filter by reason
      const searchRes = await fetch(
        `${baseUrl}/api/admin/doctor-reports?search=Sneha&reason=billing_issue`,
        { headers: { Authorization: `Bearer ${harness.adminToken}` } }
      );
      assert.equal(searchRes.status, 200);
      const searchJson = (await searchRes.json()) as {
        data: { items: Array<{ id: string; patientName: string }> };
      };
      assert.equal(searchJson.data.items.length, 1);
      assert.equal(searchJson.data.items[0].patientName, 'Sneha Rao');
    });
  } finally {
    getMock.mock.restore();
  }
});

test('Admin Doctor Reports: retrieves details, handles missing/invalid IDs, resolves reports, and preserves patient submission', async () => {
  const harness = createDoctorReportsHarness();
  const originalGet = container.get.bind(container);
  const getMock = mock.method(container, 'get', (serviceIdentifier: unknown) => {
    if (serviceIdentifier === TYPES.UserRepository) return harness.userRepository;
    if (serviceIdentifier === TYPES.DoctorRepository) return harness.doctorRepository;
    return originalGet(serviceIdentifier as never);
  });

  try {
    await withServer(harness.app, async (baseUrl) => {
      // Details retrieval with appointment context
      const detailRes = await fetch(
        `${baseUrl}/api/admin/doctor-reports/${harness.report1Id.toString()}`,
        { headers: { Authorization: `Bearer ${harness.adminToken}` } }
      );
      assert.equal(detailRes.status, 200);
      const detailJson = (await detailRes.json()) as {
        data: {
          id: string;
          patientName: string;
          doctorName: string;
          appointmentDate?: string;
          appointmentTimeSlot?: string;
        };
      };
      assert.equal(detailJson.data.id, harness.report1Id.toString());
      assert.equal(detailJson.data.patientName, 'Divya Nair');
      assert.equal(detailJson.data.doctorName, 'Dr. Arjun Pillai');
      assert.equal(detailJson.data.appointmentDate, '2026-12-01');
      assert.equal(detailJson.data.appointmentTimeSlot, '10:00 AM');

      // Missing report -> 404
      const missingRes = await fetch(
        `${baseUrl}/api/admin/doctor-reports/${new Types.ObjectId().toString()}`,
        { headers: { Authorization: `Bearer ${harness.adminToken}` } }
      );
      assert.equal(missingRes.status, 404);

      // Invalid ObjectId -> 400
      const invalidRes = await fetch(
        `${baseUrl}/api/admin/doctor-reports/not-an-object-id`,
        { headers: { Authorization: `Bearer ${harness.adminToken}` } }
      );
      assert.equal(invalidRes.status, 400);

      // Empty adminRemarks -> 400
      const emptyRemarksRes = await fetch(
        `${baseUrl}/api/admin/doctor-reports/${harness.report1Id.toString()}/resolve`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${harness.adminToken}`,
          },
          body: JSON.stringify({ adminRemarks: '   ' }),
        }
      );
      assert.equal(emptyRemarksRes.status, 400);

      // Resolve report -> 200 & persisted
      const resolveRes = await fetch(
        `${baseUrl}/api/admin/doctor-reports/${harness.report1Id.toString()}/resolve`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${harness.adminToken}`,
          },
          body: JSON.stringify({
            adminRemarks: 'Contacted doctor and rescheduled consultation.',
            status: 'resolved',
          }),
        }
      );
      assert.equal(resolveRes.status, 200);
      const resolvedJson = (await resolveRes.json()) as {
        data: { status: string; adminRemarks: string; resolvedAt?: string };
      };
      assert.equal(resolvedJson.data.status, 'resolved');
      assert.equal(
        resolvedJson.data.adminRemarks,
        'Contacted doctor and rescheduled consultation.'
      );
      assert.ok(resolvedJson.data.resolvedAt);

      // Existing patient report submission remains intact
      const created = await harness.doctorService.submitDoctorReport(
        harness.patientAId.toString(),
        {
          doctorId: harness.doctorUserId.toString(),
          reason: 'other',
          description: 'Follow-up schedule feedback from patient.',
        }
      );
      assert.equal(created.status, 'submitted');
      assert.equal(created.reason, 'other');
    });
  } finally {
    getMock.mock.restore();
  }
});
