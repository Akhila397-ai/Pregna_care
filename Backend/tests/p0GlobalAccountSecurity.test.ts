import test, { mock } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import express from 'express';
import { Types } from 'mongoose';

import {
  authenticate,
  isAdmin,
  isDoctor,
  isUser,
} from '../src/middleware/auth.middleware.js';
import { errorMiddleware } from '../src/middleware/error.middleware.js';
import { AdminRepository } from '../src/repositories/admin/implementation/admin.repository.js';
import { AuthService } from '../src/services/auth/implementation/auth.service.js';
import { container } from '../src/container/index.js';
import { TYPES } from '../src/container/types.js';
import UserModel from '../src/models/User.model.js';
import doctorApplicationModel from '../src/models/doctorApplication.model.js';
import { generateAccessToken, generateRefreshToken } from '../src/utils/jwt.js';
import { hashRefreshToken } from '../src/utils/hashRefreshToken.js';
import {
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
} from '../src/shared/errors/AppError.js';
import type { IUserRepository } from '../src/repositories/auth/interface/IUser.repository.js';
import type { IDoctorRepository } from '../src/repositories/doctor/interface/IDoctor.repository.js';
import type { IOtpRepository } from '../src/repositories/otp/interface/IOtp.repository.js';
import type { IEmailService } from '../src/services/email/interface/IEmail.service.js';
import type {
  DoctorApplicationDocument,
  DoctorApplicationWithUser,
} from '../src/types/doctor.js';
import type { userData } from '../src/types/user.js';

const createP0SecurityHarness = () => {
  const patientId = new Types.ObjectId();
  const adminId = new Types.ObjectId();
  const doctorId = new Types.ObjectId();
  const doctorAppId = new Types.ObjectId();
  const pendingDoctorId = new Types.ObjectId();
  const pendingAppId = new Types.ObjectId();

  const usersMap = new Map<string, userData & { _id: Types.ObjectId }>([
    [
      patientId.toString(),
      {
        _id: patientId,
        name: 'Patient Active',
        fullName: 'Patient Active',
        email: 'patient@pregnacare.test',
        googleId: 'google-patient-1',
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
      doctorId.toString(),
      {
        _id: doctorId,
        name: 'Dr. Aditi Rao',
        fullName: 'Dr. Aditi Rao',
        email: 'aditi@pregnacare.test',
        googleId: 'google-doctor-1',
        password: 'hash',
        role: 'doctor',
        isBlocked: false,
        isVerified: true,
        isDeleted: false,
        createdAt: new Date(),
        updatedAt: new Date(),
        imageUrl: '',
        onboardingType: 'doctor',
        isOnboarded: true,
      },
    ],
    [
      pendingDoctorId.toString(),
      {
        _id: pendingDoctorId,
        name: 'Dr. Pending',
        fullName: 'Dr. Pending',
        email: 'pending@pregnacare.test',
        googleId: 'google-pending-1',
        password: 'hash',
        role: 'user',
        isBlocked: false,
        isVerified: true,
        isDeleted: false,
        createdAt: new Date(),
        updatedAt: new Date(),
        imageUrl: '',
        onboardingType: 'doctor',
        isOnboarded: true,
      },
    ],
  ]);

  const applications: DoctorApplicationDocument[] = [
    {
      _id: doctorAppId,
      userId: doctorId,
      fullName: 'Dr. Aditi Rao',
      specialization: 'OB-GYN',
      qualification: 'MD',
      experience: 10,
      registrationNumber: 'MCI-1001',
      consultationFee: 700,
      clinicName: 'CareWomb',
      clinicAddress: '12 MG Road',
      profileImage: 'doctor-profiles/aditi.png',
      availability: { days: ['Monday'], startTime: '09:00', endTime: '17:00' },
      degreeCertificateUrl: 'doctor-documents/deg.pdf',
      registrationCertificateUrl: 'doctor-documents/reg.pdf',
      governmentIdUrl: 'doctor-documents/gov.pdf',
      status: 'approved',
      isBlocked: false,
      isDeleted: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    } as DoctorApplicationDocument,
    {
      _id: pendingAppId,
      userId: pendingDoctorId,
      fullName: 'Dr. Pending',
      specialization: 'OB-GYN',
      qualification: 'MD',
      experience: 4,
      registrationNumber: 'MCI-2002',
      consultationFee: 500,
      clinicName: 'Pending Clinic',
      clinicAddress: '1 Street',
      profileImage: 'doctor-profiles/p.png',
      availability: { days: ['Tuesday'], startTime: '10:00', endTime: '16:00' },
      degreeCertificateUrl: 'doctor-documents/pdeg.pdf',
      registrationCertificateUrl: 'doctor-documents/preg.pdf',
      governmentIdUrl: 'doctor-documents/pgov.pdf',
      status: 'pending',
      isBlocked: false,
      isDeleted: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    } as DoctorApplicationDocument,
  ];

  let doctorLookupCalls = 0;

  const userRepository = {
    findById: async (id: string) => usersMap.get(id) ?? null,
    findByEmail: async (email: string) => {
      for (const u of usersMap.values()) {
        if (u.email === email) return u;
      }
      return null;
    },
    findByGoogleId: async (googleId: string) => {
      for (const u of usersMap.values()) {
        if (u.googleId === googleId) return u;
      }
      return null;
    },
    updateRole: async (id: string, role: userData['role']) => {
      const u = usersMap.get(id);
      if (u) u.role = role;
    },
    setRefreshTokenHash: async (id: string, hash: string) => {
      const u = usersMap.get(id);
      if (!u) return false;
      u.refreshTokenHash = hash;
      return true;
    },
    getRefreshToken: async (id: string) =>
      usersMap.get(id)?.refreshTokenHash ?? null,
    rotateRefreshTokenHash: async (
      id: string,
      currentHash: string,
      nextHash: string
    ) => {
      const u = usersMap.get(id);
      if (!u || u.refreshTokenHash !== currentHash) return false;
      u.refreshTokenHash = nextHash;
      return true;
    },
  } as unknown as IUserRepository;

  const doctorRepository = {
    findApplicationByUserId: async (
      userId: string
    ): Promise<DoctorApplicationWithUser | null> => {
      doctorLookupCalls += 1;
      const app = applications.find(
        (a) => a.userId.toString() === userId && !a.isDeleted
      );
      if (!app) return null;
      const user = usersMap.get(userId);
      if (!user || user.isDeleted) return null;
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
          role: user.role,
        },
      };
    },
  } as unknown as IDoctorRepository;

  const authService = new AuthService(
    userRepository,
    {} as IOtpRepository,
    {} as IEmailService,
    doctorRepository
  );

  const originalContainerGet = container.get.bind(container);
  container.get = ((id: unknown) => {
    if (id === TYPES.UserRepository) return userRepository;
    if (id === TYPES.DoctorRepository) return doctorRepository;
    return originalContainerGet(id as never);
  }) as typeof container.get;

  const app = express();
  app.use(express.json());
  app.get('/api/protected-shared', authenticate, (req, res) => {
    res.json({ success: true, userId: req.user?.userId });
  });
  app.get('/api/patient-only', isUser, (_req, res) => {
    res.json({ success: true });
  });
  app.get('/api/admin-only', isAdmin, (_req, res) => {
    res.json({ success: true });
  });
  app.get('/api/doctor-only', isDoctor, (_req, res) => {
    res.json({ success: true });
  });
  app.use(errorMiddleware);

  return {
    patientId: patientId.toString(),
    adminId: adminId.toString(),
    doctorId: doctorId.toString(),
    pendingDoctorId: pendingDoctorId.toString(),
    doctorAppId: doctorAppId.toString(),
    usersMap,
    applications,
    getDoctorLookupCalls: () => doctorLookupCalls,
    resetDoctorLookupCalls: () => {
      doctorLookupCalls = 0;
    },
    authService,
    app,
    restore: () => {
      container.get = originalContainerGet;
    },
  };
};

const withServer = async (
  app: express.Express,
  fn: (baseUrl: string) => Promise<void>
) => {
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  if (!addr || typeof addr === 'string') {
    server.close();
    throw new Error('Failed to start test server');
  }
  try {
    await fn(`http://127.0.0.1:${addr.port}`);
  } finally {
    await new Promise<void>((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve()))
    );
  }
};

test('1-8. Live DB status enforced for Patient, Admin, and Doctor across authenticate and role guards without duplicate doctor lookup', async () => {
  const h = createP0SecurityHarness();
  try {
    const patientToken = generateAccessToken(h.patientId, 'user');
    const adminToken = generateAccessToken(h.adminId, 'admin');
    const doctorToken = generateAccessToken(h.doctorId, 'doctor');

    await withServer(h.app, async (baseUrl) => {
      // 1. Active patient works on both authenticate and isUser
      assert.equal(
        (
          await fetch(`${baseUrl}/api/protected-shared`, {
            headers: { Authorization: `Bearer ${patientToken}` },
          })
        ).status,
        200
      );
      assert.equal(
        (
          await fetch(`${baseUrl}/api/patient-only`, {
            headers: { Authorization: `Bearer ${patientToken}` },
          })
        ).status,
        200
      );

      // 2. Blocked patient rejected immediately using existing valid JWT
      h.usersMap.get(h.patientId)!.isBlocked = true;
      assert.equal(
        (
          await fetch(`${baseUrl}/api/protected-shared`, {
            headers: { Authorization: `Bearer ${patientToken}` },
          })
        ).status,
        403
      );
      assert.equal(
        (
          await fetch(`${baseUrl}/api/patient-only`, {
            headers: { Authorization: `Bearer ${patientToken}` },
          })
        ).status,
        403
      );

      // 3. Deleted patient rejected immediately using existing valid JWT
      h.usersMap.get(h.patientId)!.isBlocked = false;
      h.usersMap.get(h.patientId)!.isDeleted = true;
      assert.equal(
        (
          await fetch(`${baseUrl}/api/protected-shared`, {
            headers: { Authorization: `Bearer ${patientToken}` },
          })
        ).status,
        401
      );
      assert.equal(
        (
          await fetch(`${baseUrl}/api/patient-only`, {
            headers: { Authorization: `Bearer ${patientToken}` },
          })
        ).status,
        401
      );

      // 4. Active admin works
      assert.equal(
        (
          await fetch(`${baseUrl}/api/admin-only`, {
            headers: { Authorization: `Bearer ${adminToken}` },
          })
        ).status,
        200
      );

      // 5. Blocked admin rejected
      h.usersMap.get(h.adminId)!.isBlocked = true;
      assert.equal(
        (
          await fetch(`${baseUrl}/api/protected-shared`, {
            headers: { Authorization: `Bearer ${adminToken}` },
          })
        ).status,
        403
      );
      assert.equal(
        (
          await fetch(`${baseUrl}/api/admin-only`, {
            headers: { Authorization: `Bearer ${adminToken}` },
          })
        ).status,
        403
      );

      // 6. Deleted admin rejected
      h.usersMap.get(h.adminId)!.isBlocked = false;
      h.usersMap.get(h.adminId)!.isDeleted = true;
      assert.equal(
        (
          await fetch(`${baseUrl}/api/protected-shared`, {
            headers: { Authorization: `Bearer ${adminToken}` },
          })
        ).status,
        401
      );
      assert.equal(
        (
          await fetch(`${baseUrl}/api/admin-only`, {
            headers: { Authorization: `Bearer ${adminToken}` },
          })
        ).status,
        401
      );

      // 7. Active approved doctor succeeds AND performs only 1 doctor lookup for isDoctor
      h.resetDoctorLookupCalls();
      const docRes = await fetch(`${baseUrl}/api/doctor-only`, {
        headers: { Authorization: `Bearer ${doctorToken}` },
      });
      assert.equal(docRes.status, 200);
      assert.equal(h.getDoctorLookupCalls(), 1);

      // 8. Blocked/deleted doctor rejected on authenticate-only & isDoctor routes
      h.applications[0].isBlocked = true;
      assert.equal(
        (
          await fetch(`${baseUrl}/api/protected-shared`, {
            headers: { Authorization: `Bearer ${doctorToken}` },
          })
        ).status,
        403
      );
      assert.equal(
        (
          await fetch(`${baseUrl}/api/doctor-only`, {
            headers: { Authorization: `Bearer ${doctorToken}` },
          })
        ).status,
        403
      );

      h.applications[0].isBlocked = false;
      h.applications[0].isDeleted = true;
      assert.equal(
        (
          await fetch(`${baseUrl}/api/protected-shared`, {
            headers: { Authorization: `Bearer ${doctorToken}` },
          })
        ).status,
        403
      );
    });
  } finally {
    h.restore();
  }
});

test('9-14. Admin block/delete revokes refreshTokenHash atomically, refresh fails after revocation, and unblock preserves normal auth checks', async () => {
  const adminRepo = new AdminRepository();
  const h = createP0SecurityHarness();

  const userUpdates: Array<{ filterOrId: unknown; update: unknown }> = [];
  const appUpdates: Array<{ filter: unknown; update: unknown }> = [];

  const userUpdateMock = mock.method(
    UserModel,
    'findByIdAndUpdate',
    (async (id: unknown, update: unknown) => {
      userUpdates.push({ filterOrId: id, update });
      const user = h.usersMap.get(String(id));
      if (user) {
        const u = update as {
          $set?: Partial<userData>;
          $unset?: { refreshTokenHash?: string };
        };
        if (u.$set?.isBlocked !== undefined) user.isBlocked = u.$set.isBlocked;
        if (u.$set?.isDeleted !== undefined) user.isDeleted = u.$set.isDeleted;
        if (u.$unset && 'refreshTokenHash' in u.$unset) {
          delete user.refreshTokenHash;
        }
      }
      return user ?? null;
    }) as never
  );

  const appUpdateMock = mock.method(
    doctorApplicationModel,
    'findOneAndUpdate',
    ((filter: unknown, update: unknown) => {
      appUpdates.push({ filter, update });
      const appDoc = h.applications[0];
      const u = update as { $set?: Partial<DoctorApplicationDocument> };
      if (u.$set?.isBlocked !== undefined) appDoc.isBlocked = u.$set.isBlocked;
      if (u.$set?.isDeleted !== undefined) appDoc.isDeleted = u.$set.isDeleted;
      return {
        lean: async () => appDoc,
      };
    }) as never
  );

  try {
    // Seed active refresh tokens for patient & doctor
    const patientRefresh = generateRefreshToken(h.patientId);
    const doctorRefresh = generateRefreshToken(h.doctorId);
    h.usersMap.get(h.patientId)!.refreshTokenHash =
      hashRefreshToken(patientRefresh);
    h.usersMap.get(h.doctorId)!.refreshTokenHash =
      hashRefreshToken(doctorRefresh);

    // 9. Block patient clears refreshTokenHash; 13. refresh request fails
    await adminRepo.blockUser(h.patientId);
    assert.equal(h.usersMap.get(h.patientId)!.isBlocked, true);
    assert.equal(h.usersMap.get(h.patientId)!.refreshTokenHash, undefined);
    await assert.rejects(
      () => h.authService.refreshToken(patientRefresh),
      ForbiddenError
    );

    // 14. Unblock patient keeps refreshTokenHash cleared -> old refresh still fails (no bypass)
    await adminRepo.unblockUser(h.patientId);
    assert.equal(h.usersMap.get(h.patientId)!.isBlocked, false);
    assert.equal(h.usersMap.get(h.patientId)!.refreshTokenHash, undefined);
    await assert.rejects(
      () => h.authService.refreshToken(patientRefresh),
      UnauthorizedError
    );

    // 10. Soft-delete patient clears refreshTokenHash; refresh fails
    h.usersMap.get(h.patientId)!.refreshTokenHash =
      hashRefreshToken(patientRefresh);
    await adminRepo.softDeleteUser(h.patientId);
    assert.equal(h.usersMap.get(h.patientId)!.isDeleted, true);
    assert.equal(h.usersMap.get(h.patientId)!.refreshTokenHash, undefined);
    await assert.rejects(
      () => h.authService.refreshToken(patientRefresh),
      UnauthorizedError
    );

    // 11. Block doctor updates BOTH DoctorApplication and User and revokes refreshTokenHash
    await adminRepo.blockDoctor(h.doctorAppId);
    assert.equal(h.applications[0].isBlocked, true);
    assert.equal(h.usersMap.get(h.doctorId)!.isBlocked, true);
    assert.equal(h.usersMap.get(h.doctorId)!.refreshTokenHash, undefined);
    await assert.rejects(
      () => h.authService.refreshToken(doctorRefresh),
      ForbiddenError
    );

    // Unblock doctor restores both records cleanly without re-creating revoked refresh token
    await adminRepo.unblockDoctor(h.doctorAppId);
    assert.equal(h.applications[0].isBlocked, false);
    assert.equal(h.usersMap.get(h.doctorId)!.isBlocked, false);
    await assert.rejects(
      () => h.authService.refreshToken(doctorRefresh),
      UnauthorizedError
    );

    // 12. Soft-delete doctor marks BOTH DoctorApplication and User deleted and revokes refreshTokenHash
    h.usersMap.get(h.doctorId)!.refreshTokenHash =
      hashRefreshToken(doctorRefresh);
    await adminRepo.softDeleteDoctor(h.doctorAppId);
    assert.equal(h.applications[0].isDeleted, true);
    assert.equal(h.usersMap.get(h.doctorId)!.isDeleted, true);
    assert.equal(h.usersMap.get(h.doctorId)!.refreshTokenHash, undefined);
    await assert.rejects(
      () => h.authService.refreshToken(doctorRefresh),
      UnauthorizedError
    );

    assert.ok(userUpdates.length >= 6);
    assert.ok(appUpdates.length >= 3);
  } finally {
    userUpdateMock.mock.restore();
    appUpdateMock.mock.restore();
    h.restore();
  }
});

test('15-16. Google login enforces blocked, deleted, and doctor application checks while preserving active accounts', async () => {
  const prevGoogleClientId = process.env.GOOGLE_CLIENT_ID;
  process.env.GOOGLE_CLIENT_ID = 'test-google-client-id';

  const h = createP0SecurityHarness();

  const stubGoogleTicket = (sub: string, email: string, name: string) => {
    Reflect.set(h.authService, 'googleClient', {
      verifyIdToken: async () => ({
        getPayload: () => ({
          sub,
          email,
          email_verified: true,
          name,
          picture: '',
        }),
      }),
    });
  };

  try {
    // Active patient succeeds
    stubGoogleTicket('google-patient-1', 'patient@pregnacare.test', 'Patient Active');
    const patientOk = await h.authService.googleLogin('mock-id-token');
    assert.equal(patientOk.user.role, 'user');
    assert.ok(patientOk.token);

    // 15. Blocked patient rejected
    h.usersMap.get(h.patientId)!.isBlocked = true;
    await assert.rejects(
      () => h.authService.googleLogin('mock-id-token'),
      ForbiddenError
    );

    // 15. Deleted patient rejected
    h.usersMap.get(h.patientId)!.isBlocked = false;
    h.usersMap.get(h.patientId)!.isDeleted = true;
    await assert.rejects(
      () => h.authService.googleLogin('mock-id-token'),
      NotFoundError
    );

    // 16. Pending doctor rejected
    stubGoogleTicket('google-pending-1', 'pending@pregnacare.test', 'Dr. Pending');
    await assert.rejects(
      () => h.authService.googleLogin('mock-id-token'),
      (err: unknown) =>
        err instanceof ForbiddenError && /awaiting admin review/i.test(err.message)
    );

    // 16. Active approved doctor succeeds
    stubGoogleTicket('google-doctor-1', 'aditi@pregnacare.test', 'Dr. Aditi Rao');
    const docOk = await h.authService.googleLogin('mock-id-token');
    assert.equal(docOk.user.role, 'doctor');

    // 16. Blocked doctor application rejected
    h.applications[0].isBlocked = true;
    await assert.rejects(
      () => h.authService.googleLogin('mock-id-token'),
      ForbiddenError
    );

    // 16. Deleted doctor application rejected
    h.applications[0].isBlocked = false;
    h.applications[0].isDeleted = true;
    await assert.rejects(
      () => h.authService.googleLogin('mock-id-token'),
      ForbiddenError
    );
  } finally {
    process.env.GOOGLE_CLIENT_ID = prevGoogleClientId;
    h.restore();
  }
});
