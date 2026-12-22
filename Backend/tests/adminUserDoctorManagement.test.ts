import test, { mock } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import express from 'express';
import { Types } from 'mongoose';

import { AdminController } from '../src/controllers/admin/implementation/admin.controller.js';
import { AdminService } from '../src/services/admin/implementation/admin.service.js';
import { DoctorService } from '../src/services/doctor/implementation/doctor.service.js';
import { toDoctorsMappedData } from '../src/mapper/admin.mapper.js';
import { isAdmin } from '../src/middleware/auth.middleware.js';
import { validateBody, validateParams } from '../src/middleware/validate.middleware.js';
import {
  doctorIdParamSchema,
  rejectDoctorSchema,
  userIdParamSchema,
  verifyDoctorSchema,
} from '../src/validators/admin.validator.js';
import { errorMiddleware } from '../src/middleware/error.middleware.js';
import { container } from '../src/container/index.js';
import { TYPES } from '../src/container/types.js';
import { generateAccessToken } from '../src/utils/jwt.js';
import type { IAdminRepository } from '../src/repositories/admin/interface/IAdmin.repository.js';
import type { IStorageService } from '../src/services/storage/interface/IStorage.service.js';
import type { IUserRepository } from '../src/repositories/auth/interface/IUser.repository.js';
import type { IDoctorRepository } from '../src/repositories/doctor/interface/IDoctor.repository.js';
import type {
  DoctorApplicationDocument,
  DoctorApplicationWithUser,
  DoctorStatus,
} from '../src/types/doctor.js';
import type { userData } from '../src/types/user.js';

type StoredUser = userData & { _id: Types.ObjectId };

const createAdminHarness = () => {
  const adminId = new Types.ObjectId();
  const patientId = new Types.ObjectId();
  const doctorUserId = new Types.ObjectId();
  const doctorAppId = new Types.ObjectId();

  const users = new Map<string, StoredUser>([
    [
      adminId.toString(),
      {
        _id: adminId,
        name: 'Admin User',
        fullName: 'Admin User',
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
      patientId.toString(),
      {
        _id: patientId,
        name: 'Patient One',
        fullName: 'Patient One',
        email: 'patient1@pregnacare.test',
        password: 'hash',
        role: 'user',
        isBlocked: false,
        isVerified: true,
        isDeleted: false,
        refreshTokenHash: 'patient-refresh-hash',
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
        name: 'Dr. Kavya Nair',
        fullName: 'Dr. Kavya Nair',
        email: 'kavya@pregnacare.test',
        password: 'hash',
        role: 'user',
        isBlocked: false,
        isVerified: true,
        isDeleted: false,
        refreshTokenHash: 'doctor-refresh-hash',
        createdAt: new Date(),
        updatedAt: new Date(),
        imageUrl: '',
        onboardingType: null,
        isOnboarded: true,
      },
    ],
  ]);

  const applications = new Map<string, DoctorApplicationDocument>([
    [
      doctorAppId.toString(),
      {
        _id: doctorAppId,
        userId: doctorUserId,
        fullName: 'Dr. Kavya Nair',
        specialization: 'Obstetrics & Gynecology',
        qualification: 'MD, DGO',
        experience: 8,
        registrationNumber: 'KMC-88412',
        consultationFee: 700,
        clinicName: 'Care Maternity Clinic',
        clinicAddress: 'Kochi, Kerala',
        availability: {
          days: ['Monday', 'Wednesday', 'Friday'],
          startTime: '09:00',
          endTime: '17:00',
        },
        profileImage: 'doctor-profiles/kavya.jpg',
        profileImageProvider: 'local',
        degreeCertificateUrl: 'doctor-docs/degree-kavya.pdf',
        degreeCertificateProvider: 'local',
        registrationCertificateUrl: 'doctor-docs/reg-kavya.pdf',
        registrationCertificateProvider: 'local',
        governmentIdUrl: 'doctor-docs/gov-kavya.pdf',
        governmentIdProvider: 'local',
        status: 'pending',
        isBlocked: false,
        isDeleted: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ],
  ]);

  const findDoctorEntry = (id: string): DoctorApplicationWithUser | null => {
    for (const app of applications.values()) {
      if (
        !app.isDeleted &&
        (app._id.toString() === id || app.userId.toString() === id)
      ) {
        const user = users.get(app.userId.toString());
        if (!user) return null;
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
          },
        };
      }
    }
    return null;
  };

  const adminRepository: IAdminRepository = {
    async findAdminByEmail(email: string) {
      for (const user of users.values()) {
        if (user.email === email && user.role === 'admin' && !user.isDeleted) {
          return user;
        }
      }
      return null;
    },
    async getDashboardStats() {
      return {
        totalUsers: Array.from(users.values()).filter(
          (u) => u.role === 'user' && !u.isDeleted
        ).length,
        totalDoctors: Array.from(applications.values()).filter((a) => !a.isDeleted)
          .length,
        pendingDoctors: Array.from(applications.values()).filter(
          (a) => !a.isDeleted && a.status === 'pending'
        ).length,
        approvedDoctors: Array.from(applications.values()).filter(
          (a) => !a.isDeleted && a.status === 'approved'
        ).length,
      };
    },
    async findAllUsers(page: number, limit: number) {
      const list = Array.from(users.values()).filter(
        (u) => u.role === 'user' && !u.isDeleted
      );
      const start = (page - 1) * limit;
      return { users: list.slice(start, start + limit), total: list.length };
    },
    async findUserById(id: string) {
      const user = users.get(id);
      if (!user || user.role !== 'user' || user.isDeleted) return null;
      return user;
    },
    async blockUser(id: string) {
      const user = users.get(id);
      if (user) {
        user.isBlocked = true;
        user.refreshTokenHash = undefined;
      }
    },
    async unblockUser(id: string) {
      const user = users.get(id);
      if (user) user.isBlocked = false;
    },
    async softDeleteUser(id: string) {
      const user = users.get(id);
      if (user) {
        user.isDeleted = true;
        user.refreshTokenHash = undefined;
      }
    },
    async findAllDoctors(page: number, limit: number) {
      const list = Array.from(applications.values())
        .filter((a) => !a.isDeleted)
        .map((app) => findDoctorEntry(app._id.toString())!)
        .filter(Boolean);
      const start = (page - 1) * limit;
      return { doctors: list.slice(start, start + limit), total: list.length };
    },
    async findDoctorById(id: string) {
      return findDoctorEntry(id);
    },
    async approveDoctor(id: string, adminActorId: string) {
      const entry = findDoctorEntry(id);
      if (!entry) return;
      entry.application.status = 'approved';
      entry.application.approvedBy = new Types.ObjectId(adminActorId);
      entry.application.approvedAt = new Date();
      const u = users.get(entry.application.userId.toString());
      if (u) {
        u.role = 'doctor';
        u.isVerified = true;
      }
    },
    async verifyDoctor(
      id: string,
      status: DoctorStatus,
      adminActorId: string,
      remarks?: string
    ) {
      const entry = findDoctorEntry(id);
      if (!entry) return;
      const trimmed = remarks?.trim() ?? '';
      entry.application.status = status;
      entry.application.verifiedBy = new Types.ObjectId(adminActorId);
      entry.application.verifiedAt = new Date();
      entry.application.verificationRemarks = trimmed;
      if (status === 'approved') {
        entry.application.approvedBy = new Types.ObjectId(adminActorId);
        entry.application.approvedAt = new Date();
        entry.application.rejectionReason = '';
        const u = users.get(entry.application.userId.toString());
        if (u) {
          u.role = 'doctor';
          u.isVerified = true;
        }
      } else if (status === 'rejected') {
        entry.application.rejectionReason = trimmed;
        const u = users.get(entry.application.userId.toString());
        if (u) u.role = 'user';
      } else {
        entry.application.rejectionReason = '';
      }
    },
    async rejectDoctor(id: string, rejectionReason: string, adminActorId?: string) {
      const entry = findDoctorEntry(id);
      if (!entry) return;
      const trimmed = rejectionReason.trim();
      entry.application.status = 'rejected';
      entry.application.rejectionReason = trimmed;
      entry.application.verificationRemarks = trimmed;
      entry.application.verifiedAt = new Date();
      if (adminActorId && Types.ObjectId.isValid(adminActorId)) {
        entry.application.verifiedBy = new Types.ObjectId(adminActorId);
      }
      const u = users.get(entry.application.userId.toString());
      if (u) u.role = 'user';
    },
    async blockDoctor(id: string) {
      const entry = findDoctorEntry(id);
      if (!entry) return;
      entry.application.isBlocked = true;
      const u = users.get(entry.application.userId.toString());
      if (u) {
        u.isBlocked = true;
        u.refreshTokenHash = undefined;
      }
    },
    async unblockDoctor(id: string) {
      const entry = findDoctorEntry(id);
      if (!entry) return;
      entry.application.isBlocked = false;
      const u = users.get(entry.application.userId.toString());
      if (u) u.isBlocked = false;
    },
    async softDeleteDoctor(id: string) {
      const entry = findDoctorEntry(id);
      if (!entry) return;
      entry.application.isDeleted = true;
      const u = users.get(entry.application.userId.toString());
      if (u) {
        u.isDeleted = true;
        u.refreshTokenHash = undefined;
      }
    },
    async create() {
      throw new Error('Not implemented');
    },
    async findById(id: string) {
      return users.get(id) ?? null;
    },
    async update() {
      return null;
    },
    async delete() {
      return false;
    },
    async findAll() {
      return [];
    },
  };

  const storageService = {
    isCloudConfigured: () => false,
    generateObjectKey: (prefix: string, mimeType: string) =>
      `${prefix}/${Date.now()}.${mimeType.includes('pdf') ? 'pdf' : 'jpg'}`,
    uploadPublicOrManagedObject: async (_buffer: Buffer, key: string) => key,
    uploadPrivateObject: async () => 'local' as const,
    getPrivateObjectStream: async () => {
      throw new Error('Not implemented');
    },
    getSignedUrl: async (key: string) => `/signed/${key}`,
    deleteObject: async () => {},
    deleteObjectStrict: async () => {},
  } as unknown as IStorageService;

  const userRepository = {
    async findById(id: string) {
      return users.get(id) ?? null;
    },
  } as unknown as IUserRepository;

  const doctorRepository = {
    async findApplicationByUserId(userId: string) {
      return findDoctorEntry(userId);
    },
    async updateApplication(
      id: string,
      updates: Partial<DoctorApplicationDocument>
    ) {
      const entry = findDoctorEntry(id);
      if (!entry) return null;
      Object.assign(entry.application, updates, { updatedAt: new Date() });
      return entry.application;
    },
  } as unknown as IDoctorRepository;

  const adminService = new AdminService(adminRepository, storageService);
  const adminController = new AdminController(adminService);
  const doctorService = new DoctorService(
    doctorRepository,
    userRepository,
    {} as never,
    {} as never,
    {} as never,
    storageService
  );

  const app = express();
  app.use(express.json());
  app.get('/api/admin/doctors', ...isAdmin, adminController.getAllDoctors);
  app.delete(
    '/api/admin/users/:userId',
    ...isAdmin,
    validateParams(userIdParamSchema),
    adminController.deleteUser
  );
  app.delete(
    '/api/admin/doctors/:doctorId',
    ...isAdmin,
    validateParams(doctorIdParamSchema),
    adminController.deleteDoctor
  );
  app.patch(
    '/api/admin/doctors/:doctorId/reject',
    ...isAdmin,
    validateParams(doctorIdParamSchema),
    validateBody(rejectDoctorSchema),
    adminController.rejectDoctor
  );
  app.patch(
    '/api/admin/doctors/:doctorId/verify',
    ...isAdmin,
    validateParams(doctorIdParamSchema),
    validateBody(verifyDoctorSchema),
    adminController.verifyDoctor
  );
  app.use(errorMiddleware);

  const adminToken = generateAccessToken(adminId.toString(), 'admin');
  const patientToken = generateAccessToken(patientId.toString(), 'user');

  return {
    app,
    adminId,
    patientId,
    doctorUserId,
    doctorAppId,
    users,
    applications,
    adminToken,
    patientToken,
    adminService,
    doctorService,
    userRepository,
    doctorRepository,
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

test('Admin User & Doctor Management: DELETE user/doctor routes enforce admin auth, soft-delete, and 404 on missing', async () => {
  const harness = createAdminHarness();
  const originalGet = container.get.bind(container);
  const getMock = mock.method(container, 'get', (serviceIdentifier: unknown) => {
    if (serviceIdentifier === TYPES.UserRepository) return harness.userRepository;
    if (serviceIdentifier === TYPES.DoctorRepository) return harness.doctorRepository;
    return originalGet(serviceIdentifier as never);
  });

  try {
    await withServer(harness.app, async (baseUrl) => {
      // Unauthenticated delete -> 401
      const unauthRes = await fetch(
        `${baseUrl}/api/admin/users/${harness.patientId.toString()}`,
        { method: 'DELETE' }
      );
      assert.equal(unauthRes.status, 401);

      // Non-admin delete -> 403
      const forbiddenRes = await fetch(
        `${baseUrl}/api/admin/users/${harness.patientId.toString()}`,
        {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${harness.patientToken}` },
        }
      );
      assert.equal(forbiddenRes.status, 403);

      // Admin delete user -> 200 & soft-deleted (record retained with isDeleted: true)
      const deleteUserRes = await fetch(
        `${baseUrl}/api/admin/users/${harness.patientId.toString()}`,
        {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${harness.adminToken}` },
        }
      );
      assert.equal(deleteUserRes.status, 200);
      const deletedUser = harness.users.get(harness.patientId.toString());
      assert.ok(deletedUser);
      assert.equal(deletedUser.isDeleted, true);
      assert.equal(deletedUser.refreshTokenHash, undefined);

      // Deleting already-deleted or nonexistent user -> 404
      const missingUserRes = await fetch(
        `${baseUrl}/api/admin/users/${harness.patientId.toString()}`,
        {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${harness.adminToken}` },
        }
      );
      assert.equal(missingUserRes.status, 404);

      // Admin delete doctor -> 200 & soft-deleted
      const deleteDoctorRes = await fetch(
        `${baseUrl}/api/admin/doctors/${harness.doctorAppId.toString()}`,
        {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${harness.adminToken}` },
        }
      );
      assert.equal(deleteDoctorRes.status, 200);
      const deletedApp = harness.applications.get(harness.doctorAppId.toString());
      assert.ok(deletedApp);
      assert.equal(deletedApp.isDeleted, true);

      // Deleting missing/already-deleted doctor -> 404
      const missingDoctorRes = await fetch(
        `${baseUrl}/api/admin/doctors/${harness.doctorAppId.toString()}`,
        {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${harness.adminToken}` },
        }
      );
      assert.equal(missingDoctorRes.status, 404);
    });
  } finally {
    getMock.mock.restore();
  }
});

test('Admin Doctor Rejection: validates rejectionReason, persists it, and exposes it in mapped responses', async () => {
  const harness = createAdminHarness();
  const originalGet = container.get.bind(container);
  const getMock = mock.method(container, 'get', (serviceIdentifier: unknown) => {
    if (serviceIdentifier === TYPES.UserRepository) return harness.userRepository;
    if (serviceIdentifier === TYPES.DoctorRepository) return harness.doctorRepository;
    return originalGet(serviceIdentifier as never);
  });

  try {
    await withServer(harness.app, async (baseUrl) => {
      // Missing or whitespace-only rejectionReason -> 400
      const emptyReasonRes = await fetch(
        `${baseUrl}/api/admin/doctors/${harness.doctorAppId.toString()}/reject`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${harness.adminToken}`,
          },
          body: JSON.stringify({ rejectionReason: '   ' }),
        }
      );
      assert.equal(emptyReasonRes.status, 400);

      // Valid rejectionReason is trimmed, persisted, and mapped into GET /api/admin/doctors
      const rejectRes = await fetch(
        `${baseUrl}/api/admin/doctors/${harness.doctorAppId.toString()}/reject`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${harness.adminToken}`,
          },
          body: JSON.stringify({
            rejectionReason: '  Registration certificate number mismatch.  ',
          }),
        }
      );
      assert.equal(rejectRes.status, 200);

      const appDoc = harness.applications.get(harness.doctorAppId.toString())!;
      assert.equal(appDoc.status, 'rejected');
      assert.equal(
        appDoc.rejectionReason,
        'Registration certificate number mismatch.'
      );
      assert.equal(
        appDoc.verificationRemarks,
        'Registration certificate number mismatch.'
      );

      const listRes = await fetch(`${baseUrl}/api/admin/doctors`, {
        headers: { Authorization: `Bearer ${harness.adminToken}` },
      });
      assert.equal(listRes.status, 200);
      const listJson = (await listRes.json()) as {
        doctors: Array<{
          status: string;
          rejectionReason?: string;
          verificationRemarks?: string;
        }>;
      };
      assert.equal(listJson.doctors.length, 1);
      assert.equal(listJson.doctors[0].status, 'rejected');
      assert.equal(
        listJson.doctors[0].rejectionReason,
        'Registration certificate number mismatch.'
      );
      assert.equal(
        listJson.doctors[0].verificationRemarks,
        'Registration certificate number mismatch.'
      );

      const directMapped = toDoctorsMappedData({
        application: appDoc,
        user: {
          _id: harness.doctorUserId,
          name: 'Dr. Kavya Nair',
          email: 'kavya@pregnacare.test',
          fullName: 'Dr. Kavya Nair',
          isBlocked: false,
          isVerified: true,
          isDeleted: false,
        },
      });
      assert.equal(
        directMapped.rejectionReason,
        'Registration certificate number mismatch.'
      );
    });
  } finally {
    getMock.mock.restore();
  }
});

test('Admin Doctor Verification & Resubmission: under_review -> more_documents_required -> doctor resubmit -> approve without duplicates', async () => {
  const harness = createAdminHarness();
  const originalGet = container.get.bind(container);
  const getMock = mock.method(container, 'get', (serviceIdentifier: unknown) => {
    if (serviceIdentifier === TYPES.UserRepository) return harness.userRepository;
    if (serviceIdentifier === TYPES.DoctorRepository) return harness.doctorRepository;
    return originalGet(serviceIdentifier as never);
  });

  try {
    await withServer(harness.app, async (baseUrl) => {
      // 1. Move pending -> under_review
      const underReviewRes = await fetch(
        `${baseUrl}/api/admin/doctors/${harness.doctorAppId.toString()}/verify`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${harness.adminToken}`,
          },
          body: JSON.stringify({ action: 'under_review' }),
        }
      );
      assert.equal(underReviewRes.status, 200);
      assert.equal(
        harness.applications.get(harness.doctorAppId.toString())?.status,
        'under_review'
      );

      // 2. more_documents_required without remarks -> 400
      const missingRemarksRes = await fetch(
        `${baseUrl}/api/admin/doctors/${harness.doctorAppId.toString()}/verify`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${harness.adminToken}`,
          },
          body: JSON.stringify({ action: 'more_documents_required', remarks: '' }),
        }
      );
      assert.equal(missingRemarksRes.status, 400);

      // 3. under_review -> more_documents_required with remarks -> 200
      const moreDocsRes = await fetch(
        `${baseUrl}/api/admin/doctors/${harness.doctorAppId.toString()}/verify`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${harness.adminToken}`,
          },
          body: JSON.stringify({
            action: 'more_documents_required',
            remarks: 'Please upload a clearer PDF of your degree certificate.',
          }),
        }
      );
      assert.equal(moreDocsRes.status, 200);
      assert.equal(
        harness.applications.get(harness.doctorAppId.toString())?.status,
        'more_documents_required'
      );

      // 4. Doctor resubmits documents -> updates same application to pending without duplicates
      const fakePdfBuffer = Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF');
      const resubmitted = await harness.doctorService.resubmitDocuments(
        harness.doctorUserId.toString(),
        {
          degreeCertificate: [
            {
              fieldname: 'degreeCertificate',
              originalname: 'degree-clear.pdf',
              encoding: '7bit',
              mimetype: 'application/pdf',
              buffer: fakePdfBuffer,
              size: fakePdfBuffer.length,
            } as Express.Multer.File,
          ],
        }
      );
      assert.equal(resubmitted.status, 'pending');
      assert.equal(harness.applications.size, 1);

      // 5. Admin reviews resubmitted application and approves it
      const approveRes = await fetch(
        `${baseUrl}/api/admin/doctors/${harness.doctorAppId.toString()}/verify`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${harness.adminToken}`,
          },
          body: JSON.stringify({ action: 'approve' }),
        }
      );
      assert.equal(approveRes.status, 200);
      assert.equal(
        harness.applications.get(harness.doctorAppId.toString())?.status,
        'approved'
      );
      assert.equal(
        harness.users.get(harness.doctorUserId.toString())?.role,
        'doctor'
      );
    });
  } finally {
    getMock.mock.restore();
  }
});
