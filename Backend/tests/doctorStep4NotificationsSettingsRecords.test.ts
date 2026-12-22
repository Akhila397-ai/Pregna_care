import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import express from 'express';
import cookieParser from 'cookie-parser';
import { Types } from 'mongoose';

import { NotificationService } from '../src/services/notification/implementation/notification.service.js';
import { NotificationController } from '../src/controllers/notification/implementation/notification.controller.js';
import { PushSubscriptionService } from '../src/services/pushSubscription/implementation/pushSubscription.service.js';
import { AuthService } from '../src/services/auth/implementation/auth.service.js';
import { AuthController } from '../src/controllers/auth/implementation/auth.controller.js';
import { DoctorService } from '../src/services/doctor/implementation/doctor.service.js';
import { DoctorController } from '../src/controllers/doctor/implementation/doctor.controller.js';
import { container } from '../src/container/index.js';
import { TYPES } from '../src/container/types.js';
import {
  authenticate,
  isDoctor,
} from '../src/middleware/auth.middleware.js';
import { validateBody } from '../src/middleware/validate.middleware.js';
import { errorMiddleware } from '../src/middleware/error.middleware.js';
import { changePasswordSchema } from '../src/validators/auth.validator.js';
import { notificationPreferencesSchema } from '../src/validators/notification.validator.js';
import { generateAccessToken } from '../src/utils/jwt.js';
import { comparePassword, hashPassword } from '../src/utils/hashPassword.js';
import {
  ForbiddenError,
  NotFoundError,
} from '../src/shared/errors/AppError.js';
import type {
  CreateNotificationRepoData,
  INotificationRepository,
} from '../src/repositories/notification/interface/INotification.repository.js';
import type { INotificationDocument } from '../src/models/notification.model.js';
import type {
  IPushSubscriptionRepository,
  SavePushSubscriptionData,
} from '../src/repositories/pushSubscription/interface/IPushSubscription.repository.js';
import type { IPushSubscriptionDocument } from '../src/models/pushSubscription.model.js';
import type { IUserRepository } from '../src/repositories/auth/interface/IUser.repository.js';
import type { IDoctorRepository } from '../src/repositories/doctor/interface/IDoctor.repository.js';
import type { IAppointmentRepository } from '../src/repositories/appointment/interface/IAppointment.repository.js';
import type { IPrimaryDoctorRepository } from '../src/repositories/primaryDoctor/interface/IPrimaryDoctor.repository.js';
import type { IDoctorReportRepository } from '../src/repositories/doctorReport/interface/IDoctorReport.repository.js';
import type { IMedicalRecordRepository } from '../src/repositories/medicalRecord/interface/IMedicalRecord.repository.js';
import type { IStorageService } from '../src/services/storage/interface/IStorage.service.js';
import type { IOtpRepository } from '../src/repositories/otp/interface/IOtp.repository.js';
import type { IEmailService } from '../src/services/email/interface/IEmail.service.js';
import type {
  DoctorApplicationDocument,
  DoctorApplicationWithUser,
} from '../src/types/doctor.js';
import type { userData } from '../src/types/user.js';

const createStep4Harness = async () => {
  const doctorAId = new Types.ObjectId();
  const doctorBId = new Types.ObjectId();
  const patientConsentedId = new Types.ObjectId();
  const patientPrivateId = new Types.ObjectId();
  const unrelatedPatientId = new Types.ObjectId();
  const doctorAAppId = new Types.ObjectId();
  const doctorBAppId = new Types.ObjectId();

  const initialPasswordHash = await hashPassword('DoctorPass123');

  const usersMap = new Map<string, userData & { _id: Types.ObjectId }>([
    [
      doctorAId.toString(),
      {
        _id: doctorAId,
        name: 'Dr. Aditi Rao',
        fullName: 'Dr. Aditi Rao',
        email: 'aditi@pregnacare.test',
        password: initialPasswordHash,
        role: 'doctor',
        isBlocked: false,
        isVerified: true,
        isDeleted: false,
        pushNotificationsEnabled: true,
        refreshTokenHash: 'active-refresh-hash-1',
        createdAt: new Date(),
        updatedAt: new Date(),
        imageUrl: '',
        onboardingType: 'doctor',
        isOnboarded: true,
      },
    ],
    [
      doctorBId.toString(),
      {
        _id: doctorBId,
        name: 'Dr. Rohan Kapoor',
        fullName: 'Dr. Rohan Kapoor',
        email: 'rohan@pregnacare.test',
        password: initialPasswordHash,
        role: 'doctor',
        isBlocked: false,
        isVerified: true,
        isDeleted: false,
        pushNotificationsEnabled: true,
        createdAt: new Date(),
        updatedAt: new Date(),
        imageUrl: '',
        onboardingType: 'doctor',
        isOnboarded: true,
      },
    ],
    [
      patientConsentedId.toString(),
      {
        _id: patientConsentedId,
        name: 'Ananya Nair',
        fullName: 'Ananya Nair',
        email: 'ananya@pregnacare.test',
        password: initialPasswordHash,
        role: 'user',
        isBlocked: false,
        isVerified: true,
        isDeleted: false,
        pushNotificationsEnabled: true,
        createdAt: new Date(),
        updatedAt: new Date(),
        imageUrl: '',
        onboardingType: 'pregnant',
        isOnboarded: true,
      },
    ],
    [
      patientPrivateId.toString(),
      {
        _id: patientPrivateId,
        name: 'Meera Iyer',
        fullName: 'Meera Iyer',
        email: 'meera@pregnacare.test',
        password: initialPasswordHash,
        role: 'user',
        isBlocked: false,
        isVerified: true,
        isDeleted: false,
        pushNotificationsEnabled: true,
        createdAt: new Date(),
        updatedAt: new Date(),
        imageUrl: '',
        onboardingType: 'pregnant',
        isOnboarded: true,
      },
    ],
    [
      unrelatedPatientId.toString(),
      {
        _id: unrelatedPatientId,
        name: 'Kavya Menon',
        fullName: 'Kavya Menon',
        email: 'kavya@pregnacare.test',
        password: initialPasswordHash,
        role: 'user',
        isBlocked: false,
        isVerified: true,
        isDeleted: false,
        pushNotificationsEnabled: true,
        createdAt: new Date(),
        updatedAt: new Date(),
        imageUrl: '',
        onboardingType: 'pregnant',
        isOnboarded: true,
      },
    ],
  ]);

  const applications: DoctorApplicationDocument[] = [
    {
      _id: doctorAAppId,
      userId: doctorAId,
      fullName: 'Dr. Aditi Rao',
      specialization: 'Obstetrics & Gynecology',
      qualification: 'MD OB-GYN',
      experience: 10,
      registrationNumber: 'MCI-9011',
      consultationFee: 700,
      clinicName: 'CareWomb Clinic',
      clinicAddress: '12 MG Road',
      profileImage: 'doctor-profiles/aditi.png',
      availability: { days: ['Monday', 'Wednesday'], startTime: '09:00', endTime: '17:00' },
      degreeCertificateUrl: 'doctor-documents/aditi-degree.pdf',
      registrationCertificateUrl: 'doctor-documents/aditi-reg.pdf',
      governmentIdUrl: 'doctor-documents/aditi-gov.pdf',
      status: 'approved',
      isBlocked: false,
      isDeleted: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    } as DoctorApplicationDocument,
    {
      _id: doctorBAppId,
      userId: doctorBId,
      fullName: 'Dr. Rohan Kapoor',
      specialization: 'Maternal-Fetal Medicine',
      qualification: 'DM',
      experience: 8,
      registrationNumber: 'MCI-9099',
      consultationFee: 900,
      clinicName: 'Nova Maternity',
      clinicAddress: '44 Park Street',
      profileImage: 'doctor-profiles/rohan.png',
      availability: { days: ['Tuesday'], startTime: '10:00', endTime: '16:00' },
      degreeCertificateUrl: 'doctor-documents/rohan-degree.pdf',
      registrationCertificateUrl: 'doctor-documents/rohan-reg.pdf',
      governmentIdUrl: 'doctor-documents/rohan-gov.pdf',
      status: 'approved',
      isBlocked: false,
      isDeleted: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    } as DoctorApplicationDocument,
  ];

  const notificationsStore: INotificationDocument[] = [];
  const pushSubsStore: Array<Record<string, unknown>> = [];
  const pushSendCalls: Array<{ userId: string; title: string; url: string }> = [];

  const userRepository = {
    findById: async (id: string) => usersMap.get(id) ?? null,
    updatePassword: async (id: string, hash: string) => {
      const user = usersMap.get(id);
      if (user) {
        user.password = hash;
        delete user.refreshTokenHash;
      }
    },
    clearRefreshTokenHash: async (id: string) => {
      const user = usersMap.get(id);
      if (user) {
        delete user.refreshTokenHash;
      }
    },
    updatePushNotificationPreference: async (id: string, enabled: boolean) => {
      const user = usersMap.get(id);
      if (!user || user.isDeleted) return false;
      user.pushNotificationsEnabled = enabled;
      return true;
    },
    getRefreshToken: async (id: string) =>
      usersMap.get(id)?.refreshTokenHash ?? null,
  } as unknown as IUserRepository;

  const doctorRepository = {
    findApplicationByUserId: async (
      userId: string
    ): Promise<DoctorApplicationWithUser | null> => {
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

  const notificationRepository: INotificationRepository = {
    create: async (data: CreateNotificationRepoData) => {
      const doc = {
        _id: new Types.ObjectId(),
        userId: new Types.ObjectId(data.userId),
        type: data.type,
        title: data.title,
        message: data.message,
        url: data.url || '/dashboard/notifications',
        metadata: data.metadata,
        isRead: false,
        readAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as unknown as INotificationDocument;
      notificationsStore.unshift(doc);
      return doc;
    },
    findByUser: async (userId: string, limit = 40) =>
      notificationsStore
        .filter((n) => n.userId.toString() === userId)
        .slice(0, limit),
    markAsRead: async (notificationId: string, userId: string) => {
      const item = notificationsStore.find(
        (n) =>
          n._id.toString() === notificationId && n.userId.toString() === userId
      );
      if (!item) return null;
      item.isRead = true;
      item.readAt = new Date();
      return item;
    },
    markAllAsRead: async (userId: string) => {
      let count = 0;
      for (const n of notificationsStore) {
        if (n.userId.toString() === userId && !n.isRead) {
          n.isRead = true;
          n.readAt = new Date();
          count += 1;
        }
      }
      return count;
    },
  };

  const pushSubscriptionRepository: IPushSubscriptionRepository = {
    save: async (data: SavePushSubscriptionData) => {
      const doc = {
        _id: new Types.ObjectId(),
        userId: new Types.ObjectId(data.userId),
        endpoint: data.endpoint,
        keys: data.keys,
        expirationTime: data.expirationTime ?? null,
      };
      pushSubsStore.push(doc);
      return doc as unknown as IPushSubscriptionDocument;
    },
    findByUserId: async (userId: string) =>
      pushSubsStore.filter(
        (s) => String(s.userId) === userId
      ) as unknown as IPushSubscriptionDocument[],
    deleteByEndpoint: async (userId: string, endpoint: string) => {
      const idx = pushSubsStore.findIndex(
        (s) => String(s.userId) === userId && s.endpoint === endpoint
      );
      if (idx >= 0) {
        pushSubsStore.splice(idx, 1);
        return true;
      }
      return false;
    },
  };

  class StubPushService extends PushSubscriptionService {
    protected override ensureVapidConfigured(): void {}
    protected override async sendWebPushNotification(
      _subscription: Parameters<
        PushSubscriptionService['sendWebPushNotification']
      >[0],
      payload: string
    ): Promise<void> {
      const parsed = JSON.parse(payload) as {
        title: string;
        body: string;
        url: string;
      };
      pushSendCalls.push({
        userId: 'delivered',
        title: parsed.title,
        url: parsed.url,
      });
    }
  }

  const pushSubscriptionService = new StubPushService(
    pushSubscriptionRepository,
    userRepository,
    doctorRepository
  );

  const notificationService = new NotificationService(
    notificationRepository,
    pushSubscriptionService,
    userRepository,
    doctorRepository
  );
  const notificationController = new NotificationController(notificationService);

  const authService = new AuthService(
    userRepository,
    {} as IOtpRepository,
    {} as IEmailService,
    doctorRepository
  );
  const authController = new AuthController(authService);

  const relationships = [
    {
      _id: new Types.ObjectId(),
      patientId: patientConsentedId,
      doctorId: doctorAId,
      status: 'active',
      sharePregnancyDetails: true,
      shareMedicalRecordsConsent: true,
    },
    {
      _id: new Types.ObjectId(),
      patientId: patientPrivateId,
      doctorId: doctorAId,
      status: 'active',
      sharePregnancyDetails: true,
      shareMedicalRecordsConsent: false,
    },
  ];

  const medicalRecordRepository = {
    findPaginatedByPatient: async (patientId: string) => ({
      items: [
        {
          _id: new Types.ObjectId(),
          patientId: new Types.ObjectId(patientId),
          title: '12-Week NT Ultrasound',
          category: 'ultrasound',
          documentDate: new Date('2026-10-15T00:00:00Z'),
          originalFileName: 'nt-scan.pdf',
          fileType: 'pdf',
          mimeType: 'application/pdf',
          fileSize: 102400,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ],
      pagination: {
        total: 1,
        page: 1,
        limit: 20,
        totalPages: 1,
        hasNextPage: false,
        hasPrevPage: false,
      },
      summary: {
        totalDocuments: 1,
        ultrasoundCount: 1,
        bloodTestCount: 0,
        recentUploadsCount: 1,
      },
    }),
  } as unknown as IMedicalRecordRepository;

  const primaryDoctorRepository = {
    findActiveRelationshipForDoctorAndPatient: async (
      dId: string,
      pId: string
    ) =>
      relationships.find(
        (r) =>
          r.doctorId.toString() === dId &&
          r.patientId.toString() === pId &&
          r.status === 'active'
      ) ?? null,
    findPatientsForDoctor: async () => [],
    findRequestsForDoctor: async () => [],
    findActiveRelationshipsByDoctor: async () => relationships,
  } as unknown as IPrimaryDoctorRepository;

  const doctorService = new DoctorService(
    doctorRepository,
    userRepository,
    {} as IAppointmentRepository,
    primaryDoctorRepository,
    {} as IDoctorReportRepository,
    {} as IStorageService,
    undefined,
    medicalRecordRepository,
    undefined,
    undefined,
    notificationService
  );
  const doctorController = new DoctorController(doctorService);

  const originalContainerGet = container.get.bind(container);
  container.get = ((serviceIdentifier: unknown) => {
    if (serviceIdentifier === TYPES.UserRepository) return userRepository;
    if (serviceIdentifier === TYPES.DoctorRepository) return doctorRepository;
    return originalContainerGet(serviceIdentifier as never);
  }) as typeof container.get;

  const app = express();
  app.use(cookieParser());
  app.use(express.json());
  app.get('/api/notifications', authenticate, notificationController.getMyNotifications);
  app.patch('/api/notifications/read-all', authenticate, notificationController.markAllAsRead);
  app.patch('/api/notifications/:notificationId/read', authenticate, notificationController.markAsRead);
  app.get('/api/notifications/preferences', authenticate, notificationController.getPreferences);
  app.patch(
    '/api/notifications/preferences',
    authenticate,
    validateBody(notificationPreferencesSchema),
    notificationController.updatePreferences
  );
  app.patch(
    '/api/auth/change-password',
    authenticate,
    validateBody(changePasswordSchema),
    authController.changePassword
  );
  app.get('/api/auth/me', authenticate, authController.getMe);
  app.get(
    '/api/doctor/patients/:patientId/medical-records',
    isDoctor,
    doctorController.getMyPatientMedicalRecords
  );
  app.use(errorMiddleware);

  return {
    doctorAId,
    doctorBId,
    patientConsentedId,
    patientPrivateId,
    unrelatedPatientId,
    doctorAAppId,
    usersMap,
    applications,
    notificationsStore,
    pushSubsStore,
    pushSendCalls,
    pushSubscriptionService,
    notificationService,
    authService,
    doctorService,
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
    throw new Error('Failed to start server');
  }
  try {
    await fn(`http://127.0.0.1:${addr.port}`);
  } finally {
    await new Promise<void>((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve()))
    );
  }
};

test('1-6. Doctor retrieves own persisted notifications, counts unread, marks one & all read, and cannot read/modify another doctor notifications', async () => {
  const h = await createStep4Harness();
  try {
    await h.notificationService.notifyUser({
      userId: h.doctorAId.toString(),
      type: 'TEST_REPORT_SUBMITTED',
      title: 'Report Submitted: CBC',
      message: 'Ananya Nair uploaded cbc-report.pdf.',
      url: `/doctor/patients/${h.patientConsentedId.toString()}`,
      metadata: {
        patientId: h.patientConsentedId.toString(),
        doctorId: h.doctorAId.toString(),
      },
    });
    const reqNotif = await h.notificationService.notifyUser({
      userId: h.doctorAId.toString(),
      type: 'PRIMARY_DOCTOR_REQUEST',
      title: 'New Primary Doctor Request',
      message: 'Ananya Nair requested you as primary doctor.',
      url: '/doctor/dashboard?tab=primary_requests',
      metadata: { patientId: h.patientConsentedId.toString() },
    });
    const docBNotif = await h.notificationService.notifyUser({
      userId: h.doctorBId.toString(),
      type: 'APPOINTMENT_SCHEDULED',
      title: 'Other Doctor Appointment',
      message: 'Appointment request for Doctor B.',
      url: '/doctor/dashboard?tab=appointments',
    });

    const tokenA = generateAccessToken(h.doctorAId.toString(), 'doctor');
    const tokenB = generateAccessToken(h.doctorBId.toString(), 'doctor');

    await withServer(h.app, async (baseUrl) => {
      // Doctor A sees only Doctor A's 2 unread notifications
      const listRes = await fetch(`${baseUrl}/api/notifications`, {
        headers: { Authorization: `Bearer ${tokenA}` },
      });
      assert.equal(listRes.status, 200);
      const listBody = (await listRes.json()) as {
        data: { items: Array<{ id: string; url: string; isRead: boolean }>; unreadCount: number };
      };
      assert.equal(listBody.data.items.length, 2);
      assert.equal(listBody.data.unreadCount, 2);
      assert.equal(
        listBody.data.items.some((n) => n.id === docBNotif.notification!.id),
        false
      );

      // Cross-user isolation: Doctor B cannot mark Doctor A's notification read
      const crossReadRes = await fetch(
        `${baseUrl}/api/notifications/${reqNotif.notification!.id}/read`,
        {
          method: 'PATCH',
          headers: { Authorization: `Bearer ${tokenB}` },
        }
      );
      assert.equal(crossReadRes.status, 404);

      // Mark one as read -> unreadCount decrements to 1
      const readOneRes = await fetch(
        `${baseUrl}/api/notifications/${reqNotif.notification!.id}/read`,
        {
          method: 'PATCH',
          headers: { Authorization: `Bearer ${tokenA}` },
        }
      );
      assert.equal(readOneRes.status, 200);
      const readOneBody = (await readOneRes.json()) as {
        data: { isRead: boolean; url: string };
      };
      assert.equal(readOneBody.data.isRead, true);
      assert.equal(readOneBody.data.url, '/doctor/dashboard?tab=primary_requests');

      const afterOneRes = await fetch(`${baseUrl}/api/notifications`, {
        headers: { Authorization: `Bearer ${tokenA}` },
      });
      const afterOneBody = (await afterOneRes.json()) as {
        data: { unreadCount: number };
      };
      assert.equal(afterOneBody.data.unreadCount, 1);

      // Mark all read -> updatedCount 1, unreadCount 0
      const readAllRes = await fetch(`${baseUrl}/api/notifications/read-all`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${tokenA}` },
      });
      assert.equal(readAllRes.status, 200);
      const readAllBody = (await readAllRes.json()) as {
        data: { updatedCount: number };
      };
      assert.equal(readAllBody.data.updatedCount, 1);

      const finalList = (await (
        await fetch(`${baseUrl}/api/notifications`, {
          headers: { Authorization: `Bearer ${tokenA}` },
        })
      ).json()) as { data: { unreadCount: number } };
      assert.equal(finalList.data.unreadCount, 0);
    });
  } finally {
    h.restore();
  }
});

test('7-9. Password change succeeds with valid strong password, invalidates refresh sessions, and rejects wrong current or weak passwords', async () => {
  const h = await createStep4Harness();
  try {
    const tokenA = generateAccessToken(h.doctorAId.toString(), 'doctor');

    await withServer(h.app, async (baseUrl) => {
      // Weak password (no uppercase / no number) -> 400
      const weakRes = await fetch(`${baseUrl}/api/auth/change-password`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${tokenA}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          currentPassword: 'DoctorPass123',
          newPassword: 'weakpassword',
        }),
      });
      assert.equal(weakRes.status, 400);

      // Wrong current password -> 400
      const wrongRes = await fetch(`${baseUrl}/api/auth/change-password`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${tokenA}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          currentPassword: 'WrongPassword1',
          newPassword: 'NewStrongPass99',
        }),
      });
      assert.equal(wrongRes.status, 400);

      // Correct current + strong new password -> 200 & invalidates refresh session
      const okRes = await fetch(`${baseUrl}/api/auth/change-password`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${tokenA}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          currentPassword: 'DoctorPass123',
          newPassword: 'NewStrongPass99',
        }),
      });
      assert.equal(okRes.status, 200);
      const okBody = (await okRes.json()) as Record<string, unknown>;
      assert.equal('password' in okBody, false);

      const updatedUser = h.usersMap.get(h.doctorAId.toString())!;
      assert.equal(
        await comparePassword('NewStrongPass99', updatedUser.password),
        true
      );
      assert.equal(updatedUser.refreshTokenHash, undefined);
    });
  } finally {
    h.restore();
  }
});

test('10-11. Doctor push preference persists across sessions and disabled preference prevents web push delivery while keeping in-app alerts', async () => {
  const h = await createStep4Harness();
  try {
    await h.pushSubscriptionService.subscribe({
      userId: h.doctorAId.toString(),
      endpoint: 'https://push.example/doctor-a',
      keys: { p256dh: 'key-1', auth: 'auth-1' },
    });

    const tokenA = generateAccessToken(h.doctorAId.toString(), 'doctor');

    await withServer(h.app, async (baseUrl) => {
      // Initially enabled -> notification triggers push
      const firstResult = await h.notificationService.notifyUser({
        userId: h.doctorAId.toString(),
        type: 'APPOINTMENT_UPDATED',
        title: 'First Alert',
        message: 'Push should send.',
        url: '/doctor/dashboard?tab=appointments',
      });
      assert.equal(firstResult.pushDelivered, true);
      assert.equal(h.pushSendCalls.length, 1);

      // Disable preference via PATCH /api/notifications/preferences
      const disableRes = await fetch(`${baseUrl}/api/notifications/preferences`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${tokenA}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ pushNotificationsEnabled: false }),
      });
      assert.equal(disableRes.status, 200);

      // Persisted across fresh requests (/notifications/preferences & /auth/me)
      const prefRes = await fetch(`${baseUrl}/api/notifications/preferences`, {
        headers: { Authorization: `Bearer ${tokenA}` },
      });
      const prefBody = (await prefRes.json()) as {
        data: { pushNotificationsEnabled: boolean };
      };
      assert.equal(prefBody.data.pushNotificationsEnabled, false);

      const meRes = await fetch(`${baseUrl}/api/auth/me`, {
        headers: { Authorization: `Bearer ${tokenA}` },
      });
      const meBody = (await meRes.json()) as {
        pushNotificationsEnabled: boolean;
      };
      assert.equal(meBody.pushNotificationsEnabled, false);

      // Next notification persists in-app ONLY, push is skipped
      const secondResult = await h.notificationService.notifyUser({
        userId: h.doctorAId.toString(),
        type: 'TEST_REPORT_SUBMITTED',
        title: 'Second Alert While Push Disabled',
        message: 'In-app stored, browser push skipped.',
        url: `/doctor/patients/${h.patientConsentedId.toString()}`,
      });
      assert.ok(secondResult.notification);
      assert.equal(secondResult.pushDelivered, false);
      assert.equal(h.pushSendCalls.length, 1);

      // Direct PushSubscriptionService.sendNotification also respects disabled preference
      await assert.rejects(
        () =>
          h.pushSubscriptionService.sendNotification(h.doctorAId.toString(), {
            title: 'Test',
            body: 'Blocked by preference',
          }),
        /disabled in user preferences/i
      );
    });
  } finally {
    h.restore();
  }
});

test('12-14. Medical records enforce active relationship & consent, and blocked/deleted doctors cannot access notifications, preferences, password change, push, or records', async () => {
  const h = await createStep4Harness();
  try {
    const tokenA = generateAccessToken(h.doctorAId.toString(), 'doctor');

    await withServer(h.app, async (baseUrl) => {
      // Unrelated patient medical records -> 403 Forbidden
      const unrelatedRes = await fetch(
        `${baseUrl}/api/doctor/patients/${h.unrelatedPatientId.toString()}/medical-records`,
        { headers: { Authorization: `Bearer ${tokenA}` } }
      );
      assert.equal(unrelatedRes.status, 403);

      // Active patient with consent = false -> consentGranted: false, records: null (never leaks records)
      const privateRes = await fetch(
        `${baseUrl}/api/doctor/patients/${h.patientPrivateId.toString()}/medical-records`,
        { headers: { Authorization: `Bearer ${tokenA}` } }
      );
      assert.equal(privateRes.status, 200);
      const privateBody = (await privateRes.json()) as {
        data: { consentGranted: boolean; records: null | unknown };
      };
      assert.equal(privateBody.data.consentGranted, false);
      assert.equal(privateBody.data.records, null);

      // Active patient with consent = true -> returns records
      const consentedRes = await fetch(
        `${baseUrl}/api/doctor/patients/${h.patientConsentedId.toString()}/medical-records`,
        { headers: { Authorization: `Bearer ${tokenA}` } }
      );
      assert.equal(consentedRes.status, 200);
      const consentedBody = (await consentedRes.json()) as {
        data: { consentGranted: boolean; records: { items: unknown[] } };
      };
      assert.equal(consentedBody.data.consentGranted, true);
      assert.equal(consentedBody.data.records.items.length, 1);

      // Block doctor application -> notifications, preferences, password change, push, and records all rejected
      const appA = h.applications.find((a) => a._id.equals(h.doctorAAppId))!;
      appA.isBlocked = true;

      const blockedNotifs = await fetch(`${baseUrl}/api/notifications`, {
        headers: { Authorization: `Bearer ${tokenA}` },
      });
      assert.equal(blockedNotifs.status, 403);

      const blockedPrefs = await fetch(`${baseUrl}/api/notifications/preferences`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${tokenA}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ pushNotificationsEnabled: true }),
      });
      assert.equal(blockedPrefs.status, 403);

      const blockedPass = await fetch(`${baseUrl}/api/auth/change-password`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${tokenA}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          currentPassword: 'DoctorPass123',
          newPassword: 'AnotherPass123',
        }),
      });
      assert.equal(blockedPass.status, 403);

      const blockedRecords = await fetch(
        `${baseUrl}/api/doctor/patients/${h.patientConsentedId.toString()}/medical-records`,
        { headers: { Authorization: `Bearer ${tokenA}` } }
      );
      assert.equal(blockedRecords.status, 403);

      await assert.rejects(() =>
        h.pushSubscriptionService.subscribe({
          userId: h.doctorAId.toString(),
          endpoint: 'https://push.example/blocked',
          keys: { p256dh: 'k', auth: 'a' },
        })
      );

      // Restore & verify soft-deleted user is also blocked from service methods
      appA.isBlocked = false;
      h.usersMap.get(h.doctorAId.toString())!.isDeleted = true;
      await assert.rejects(
        () => h.notificationService.getUserNotifications(h.doctorAId.toString()),
        (err: unknown) => err instanceof NotFoundError || err instanceof ForbiddenError
      );
    });
  } finally {
    h.restore();
  }
});
