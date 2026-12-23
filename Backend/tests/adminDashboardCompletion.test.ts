import test, { mock } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import express from 'express';
import { Types } from 'mongoose';

import { AdminController } from '../src/controllers/admin/implementation/admin.controller.js';
import { AdminService } from '../src/services/admin/implementation/admin.service.js';
import { isAdmin } from '../src/middleware/auth.middleware.js';
import {
  validateBody,
  validateParams,
  validateQuery,
} from '../src/middleware/validate.middleware.js';
import {
  adminPlanIdParamSchema,
  adminSubscriptionsQuerySchema,
  adminUserGrowthQuerySchema,
  createSubscriptionPlanSchema,
  updateSubscriptionPlanSchema,
} from '../src/validators/admin.validator.js';
import { errorMiddleware } from '../src/middleware/error.middleware.js';
import { container } from '../src/container/index.js';
import { TYPES } from '../src/container/types.js';
import { generateAccessToken } from '../src/utils/jwt.js';
import type { IAdminRepository } from '../src/repositories/admin/interface/IAdmin.repository.js';
import type { IStorageService } from '../src/services/storage/interface/IStorage.service.js';
import type { ISubscriptionPlanRepository } from '../src/repositories/subscriptionPlan/interface/ISubscriptionPlan.repository.js';
import type { ISubscriptionRepository } from '../src/repositories/subscription/interface/ISubscription.repository.js';
import type { IUserRepository } from '../src/repositories/auth/interface/IUser.repository.js';
import type { IDoctorRepository } from '../src/repositories/doctor/interface/IDoctor.repository.js';
import type { ISubscriptionPlanDocument } from '../src/models/subscriptionPlan.model.js';
import type {
  AdminSubscriptionItemDTO,
  AdminSubscriptionsQueryDTO,
  UserGrowthPeriod,
} from '../src/dtos/admin.dto.js';
import type { DoctorApplicationWithUser } from '../src/types/doctor.js';
import type { userData } from '../src/types/user.js';

type StoredUser = userData & { _id: Types.ObjectId };

const createDashboardCompletionHarness = (options?: { emptyGrowth?: boolean }) => {
  const adminId = new Types.ObjectId();
  const patientId = new Types.ObjectId();
  const doctorId = new Types.ObjectId();
  const doctorAppId = new Types.ObjectId();

  const now = new Date();
  const twoDaysAgo = new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000);
  const tenDaysAgo = new Date(now.getTime() - 10 * 24 * 60 * 60 * 1000);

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
        createdAt: tenDaysAgo,
        updatedAt: tenDaysAgo,
        imageUrl: '',
        onboardingType: null,
        isOnboarded: true,
      },
    ],
    [
      patientId.toString(),
      {
        _id: patientId,
        name: 'Riya Patient',
        fullName: 'Riya Patient',
        email: 'riya@pregnacare.test',
        password: 'hash',
        role: 'user',
        isBlocked: false,
        isVerified: true,
        isDeleted: false,
        createdAt: twoDaysAgo,
        updatedAt: twoDaysAgo,
        imageUrl: '',
        onboardingType: 'pregnant',
        isOnboarded: true,
      },
    ],
    [
      doctorId.toString(),
      {
        _id: doctorId,
        name: 'Dr. Kavitha',
        fullName: 'Dr. Kavitha',
        email: 'kavitha@pregnacare.test',
        password: 'hash',
        role: 'doctor',
        isBlocked: false,
        isVerified: true,
        isDeleted: false,
        createdAt: now,
        updatedAt: now,
        imageUrl: '',
        onboardingType: null,
        isOnboarded: true,
      },
    ],
  ]);

  const doctorEntry: DoctorApplicationWithUser = {
    application: {
      _id: doctorAppId,
      userId: doctorId,
      fullName: 'Dr. Kavitha',
      specialization: 'OB-GYN',
      qualification: 'MD',
      experience: 8,
      registrationNumber: 'REG-303',
      consultationFee: 600,
      clinicName: 'Care Clinic',
      clinicAddress: 'Kochi',
      availability: { days: ['Monday'], startTime: '09:00', endTime: '17:00' },
      profileImage: 'doctor-profiles/doc.jpg',
      degreeCertificateUrl: 'doctor-docs/deg.pdf',
      registrationCertificateUrl: 'doctor-docs/reg.pdf',
      governmentIdUrl: 'doctor-docs/gov.pdf',
      status: 'approved',
      isBlocked: false,
      isDeleted: false,
    },
    user: {
      _id: doctorId,
      name: 'Dr. Kavitha',
      fullName: 'Dr. Kavitha',
      email: 'kavitha@pregnacare.test',
      isBlocked: false,
      isVerified: true,
      isDeleted: false,
    },
  };

  const plan1Id = new Types.ObjectId();
  const plan2Id = new Types.ObjectId();
  const plans = [
    {
      _id: plan1Id,
      name: 'Monthly Planner',
      description: '30-day planner access',
      price: 499,
      currency: 'INR',
      durationDays: 30,
      features: ['Daily reminders', 'AI assistant'],
      isActive: true,
      createdAt: tenDaysAgo,
      updatedAt: tenDaysAgo,
    },
    {
      _id: plan2Id,
      name: 'Trimester Pack',
      description: '90-day planner access',
      price: 1299,
      currency: 'INR',
      durationDays: 90,
      features: ['Daily reminders', 'AI assistant', 'Priority support'],
      isActive: false,
      createdAt: twoDaysAgo,
      updatedAt: twoDaysAgo,
    },
  ] as unknown as Array<ISubscriptionPlanDocument & Record<string, unknown>>;

  const subscriptionsData = [
    {
      id: new Types.ObjectId().toString(),
      userId: patientId.toString(),
      patientName: 'Riya Patient',
      patientEmail: 'riya@pregnacare.test',
      planId: plan1Id.toString(),
      planName: 'Monthly Planner',
      planPrice: 499,
      planCurrency: 'INR',
      durationDays: 30,
      status: 'active' as const,
      startDate: twoDaysAgo.toISOString(),
      endDate: new Date(now.getTime() + 28 * 24 * 60 * 60 * 1000).toISOString(),
      cancelledAt: null,
      paymentStatus: 'paid' as const,
      paymentAmount: 499,
      paymentCurrency: 'INR',
      paidAt: twoDaysAgo.toISOString(),
      createdAt: twoDaysAgo.toISOString(),
    },
    {
      id: new Types.ObjectId().toString(),
      userId: patientId.toString(),
      patientName: 'Riya Patient',
      patientEmail: 'riya@pregnacare.test',
      planId: plan2Id.toString(),
      planName: 'Trimester Pack',
      planPrice: 1299,
      planCurrency: 'INR',
      durationDays: 90,
      status: 'expired' as const,
      startDate: tenDaysAgo.toISOString(),
      endDate: twoDaysAgo.toISOString(),
      cancelledAt: null,
      paymentStatus: 'paid' as const,
      paymentAmount: 1299,
      paymentCurrency: 'INR',
      paidAt: tenDaysAgo.toISOString(),
      createdAt: tenDaysAgo.toISOString(),
    },
    {
      id: new Types.ObjectId().toString(),
      userId: new Types.ObjectId().toString(),
      patientName: 'Pending Patient',
      patientEmail: 'pending@pregnacare.test',
      planId: plan1Id.toString(),
      planName: 'Monthly Planner',
      planPrice: 499,
      planCurrency: 'INR',
      durationDays: 30,
      status: 'cancelled' as const,
      startDate: null,
      endDate: null,
      cancelledAt: now.toISOString(),
      paymentStatus: 'created' as const,
      paymentAmount: 499,
      paymentCurrency: 'INR',
      paidAt: null,
      createdAt: now.toISOString(),
    },
  ] satisfies AdminSubscriptionItemDTO[];

  const subscriptionPlanRepository: ISubscriptionPlanRepository = {
    async createPlan(data) {
      const created = {
        _id: new Types.ObjectId(),
        name: data.name,
        description: data.description,
        price: data.price,
        currency: data.currency || 'INR',
        durationDays: data.durationDays,
        features: data.features ?? [],
        isActive: data.isActive ?? true,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      plans.unshift(
        created as unknown as ISubscriptionPlanDocument & Record<string, unknown>
      );
      return created as unknown as ISubscriptionPlanDocument;
    },
    async findActivePlans() {
      return plans.filter((p) => p.isActive);
    },
    async findAllPlans() {
      return plans;
    },
    async findPlanById(planId: string) {
      return plans.find((p) => String(p._id) === planId) ?? null;
    },
    async updatePlan(planId: string, data) {
      const found = plans.find((p) => String(p._id) === planId);
      if (!found) return null;
      Object.assign(found, data, { updatedAt: new Date() });
      return found;
    },
  };

  const subscriptionRepository = {
    async getAdminOverviewStats() {
      const paidSubs = subscriptionsData.filter((s) => s.paymentStatus === 'paid');
      const paidTotal = paidSubs.reduce(
        (acc, s) => acc + (s.paymentAmount ?? 0),
        0
      );
      const activeUserSet = new Set(
        subscriptionsData
          .filter((s) => s.status === 'active')
          .map((s) => s.userId)
      );

      return {
        totalPlans: plans.length,
        activePlans: plans.filter((p) => p.isActive).length,
        totalSubscriptions: subscriptionsData.length,
        activeSubscriptions: subscriptionsData.filter((s) => s.status === 'active')
          .length,
        expiredSubscriptions: subscriptionsData.filter((s) => s.status === 'expired')
          .length,
        cancelledSubscriptions: subscriptionsData.filter(
          (s) => s.status === 'cancelled'
        ).length,
        pendingSubscriptions: subscriptionsData.filter((s) => s.status === 'pending')
          .length,
        premiumUsers: activeUserSet.size,
        verifiedRevenue:
          paidTotal > 0
            ? [{ currency: 'INR', amount: paidTotal, paidCount: paidSubs.length }]
            : [],
      };
    },
    async findPaginatedForAdmin(query: AdminSubscriptionsQueryDTO) {
      let filtered = [...subscriptionsData];
      if (query.status) {
        filtered = filtered.filter((s) => s.status === query.status);
      }
      if (query.search?.trim()) {
        const q = query.search.trim().toLowerCase();
        filtered = filtered.filter(
          (s) =>
            (s.patientName || '').toLowerCase().includes(q) ||
            (s.patientEmail || '').toLowerCase().includes(q) ||
            s.planName.toLowerCase().includes(q)
        );
      }
      filtered.sort((a, b) => {
        const diff =
          new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
        return query.sort === 'oldest' ? diff : -diff;
      });
      const start = (query.page - 1) * query.limit;
      return {
        items: filtered.slice(start, start + query.limit),
        total: filtered.length,
      };
    },
  } as unknown as ISubscriptionRepository;

  const adminRepository = {
    async getUserGrowthAnalytics(period: UserGrowthPeriod) {
      const bucketCount = period === 'weekly' ? 7 : period === 'monthly' ? 30 : 12;
      const sourceUsers = options?.emptyGrowth
        ? []
        : Array.from(users.values()).filter(
            (u) => !u.isDeleted && (u.role === 'user' || u.role === 'doctor')
          );

      const startDate =
        period === 'weekly'
          ? new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - 6))
          : period === 'monthly'
            ? new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - 29))
            : new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 11, 1));

      const series = Array.from({ length: bucketCount }, (_, i) => {
        const d =
          period === 'yearly'
            ? new Date(Date.UTC(startDate.getUTCFullYear(), startDate.getUTCMonth() + i, 1))
            : new Date(Date.UTC(startDate.getUTCFullYear(), startDate.getUTCMonth(), startDate.getUTCDate() + i));
        const key = period === 'yearly' ? d.toISOString().slice(0, 7) : d.toISOString().slice(0, 10);
        const patients = sourceUsers.filter((u) => {
          const uKey =
            period === 'yearly'
              ? u.createdAt!.toISOString().slice(0, 7)
              : u.createdAt!.toISOString().slice(0, 10);
          return u.role === 'user' && uKey === key;
        }).length;
        const doctors = sourceUsers.filter((u) => {
          const uKey =
            period === 'yearly'
              ? u.createdAt!.toISOString().slice(0, 7)
              : u.createdAt!.toISOString().slice(0, 10);
          return u.role === 'doctor' && uKey === key;
        }).length;
        return {
          dateKey: key,
          label: key,
          total: patients + doctors,
          patients,
          doctors,
        };
      });

      const periodNewPatients = series.reduce((a, b) => a + b.patients, 0);
      const periodNewDoctors = series.reduce((a, b) => a + b.doctors, 0);
      const totalPatients = sourceUsers.filter((u) => u.role === 'user').length;
      const totalDoctors = sourceUsers.filter((u) => u.role === 'doctor').length;

      return {
        period,
        startDate: startDate.toISOString(),
        endDate: now.toISOString(),
        totalRegisteredUsers: totalPatients + totalDoctors,
        totalPatients,
        totalDoctors,
        periodNewRegistrations: periodNewPatients + periodNewDoctors,
        periodNewPatients,
        periodNewDoctors,
        series,
      };
    },
  } as unknown as IAdminRepository;

  const userRepository = {
    async findById(id: string) {
      return users.get(id) ?? null;
    },
  } as unknown as IUserRepository;

  const doctorRepository = {
    async findApplicationByUserId(id: string) {
      return id === doctorId.toString() ? doctorEntry : null;
    },
  } as unknown as IDoctorRepository;

  const storageService = {} as unknown as IStorageService;

  const adminService = new AdminService(
    adminRepository,
    storageService,
    undefined,
    undefined,
    subscriptionPlanRepository,
    subscriptionRepository
  );
  const adminController = new AdminController(adminService);

  const app = express();
  app.use(express.json());
  app.get('/api/admin/premium/overview', ...isAdmin, adminController.getPremiumOverview);
  app.get('/api/admin/premium/plans', ...isAdmin, adminController.getAllPlans);
  app.post(
    '/api/admin/premium/plans',
    ...isAdmin,
    validateBody(createSubscriptionPlanSchema),
    adminController.createPlan
  );
  app.patch(
    '/api/admin/premium/plans/:planId',
    ...isAdmin,
    validateParams(adminPlanIdParamSchema),
    validateBody(updateSubscriptionPlanSchema),
    adminController.updatePlan
  );
  app.get(
    '/api/admin/premium/subscriptions',
    ...isAdmin,
    validateQuery(adminSubscriptionsQuerySchema),
    adminController.getSubscriptions
  );
  app.get(
    '/api/admin/analytics/user-growth',
    ...isAdmin,
    validateQuery(adminUserGrowthQuerySchema),
    adminController.getUserGrowthAnalytics
  );
  app.use(errorMiddleware);

  return {
    app,
    adminToken: generateAccessToken(adminId.toString(), 'admin'),
    patientToken: generateAccessToken(patientId.toString(), 'user'),
    doctorToken: generateAccessToken(doctorId.toString(), 'doctor'),
    plan1Id,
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

test('Admin Premium Management: enforces admin RBAC, validates plans, calculates verified revenue, and paginates subscriptions', async () => {
  const harness = createDashboardCompletionHarness();
  const originalGet = container.get.bind(container);
  const getMock = mock.method(container, 'get', (serviceIdentifier: unknown) => {
    if (serviceIdentifier === TYPES.UserRepository) return harness.userRepository;
    if (serviceIdentifier === TYPES.DoctorRepository) return harness.doctorRepository;
    return originalGet(serviceIdentifier as never);
  });

  try {
    await withServer(harness.app, async (baseUrl) => {
      // Unauthenticated, Patient, Doctor rejected
      assert.equal(
        (await fetch(`${baseUrl}/api/admin/premium/overview`)).status,
        401
      );
      assert.equal(
        (
          await fetch(`${baseUrl}/api/admin/premium/overview`, {
            headers: { Authorization: `Bearer ${harness.patientToken}` },
          })
        ).status,
        403
      );
      assert.equal(
        (
          await fetch(`${baseUrl}/api/admin/premium/plans`, {
            headers: { Authorization: `Bearer ${harness.doctorToken}` },
          })
        ).status,
        403
      );

      // Overview counts only paid revenue (499 + 1299 = 1798), NOT created/unpaid (499)
      const overviewRes = await fetch(`${baseUrl}/api/admin/premium/overview`, {
        headers: { Authorization: `Bearer ${harness.adminToken}` },
      });
      assert.equal(overviewRes.status, 200);
      const overviewJson = (await overviewRes.json()) as {
        data: {
          totalPlans: number;
          activePlans: number;
          activeSubscriptions: number;
          expiredSubscriptions: number;
          cancelledSubscriptions: number;
          premiumUsers: number;
          verifiedRevenue: Array<{ currency: string; amount: number; paidCount: number }>;
        };
      };
      assert.equal(overviewJson.data.totalPlans, 2);
      assert.equal(overviewJson.data.activePlans, 1);
      assert.equal(overviewJson.data.activeSubscriptions, 1);
      assert.equal(overviewJson.data.expiredSubscriptions, 1);
      assert.equal(overviewJson.data.cancelledSubscriptions, 1);
      assert.equal(overviewJson.data.premiumUsers, 1);
      assert.equal(overviewJson.data.verifiedRevenue[0].amount, 1798);
      assert.equal(overviewJson.data.verifiedRevenue[0].paidCount, 2);

      // Invalid plan input -> 400
      const invalidPlanRes = await fetch(`${baseUrl}/api/admin/premium/plans`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${harness.adminToken}`,
        },
        body: JSON.stringify({ name: 'A', price: -50, durationDays: 0 }),
      });
      assert.equal(invalidPlanRes.status, 400);

      // Valid plan creation -> 201
      const createPlanRes = await fetch(`${baseUrl}/api/admin/premium/plans`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${harness.adminToken}`,
        },
        body: JSON.stringify({
          name: 'Annual Care Plus',
          price: 3999,
          currency: 'inr',
          durationDays: 365,
          features: ['Unlimited AI', 'Priority reminders'],
          isActive: true,
        }),
      });
      assert.equal(createPlanRes.status, 201);
      const createdJson = (await createPlanRes.json()) as {
        data: { id: string; currency: string; isActive: boolean };
      };
      assert.equal(createdJson.data.currency, 'INR');
      assert.equal(createdJson.data.isActive, true);

      // Update & deactivate plan -> 200; nonexistent planId -> 404
      const updatePlanRes = await fetch(
        `${baseUrl}/api/admin/premium/plans/${createdJson.data.id}`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${harness.adminToken}`,
          },
          body: JSON.stringify({ isActive: false }),
        }
      );
      assert.equal(updatePlanRes.status, 200);

      const missingPlanRes = await fetch(
        `${baseUrl}/api/admin/premium/plans/${new Types.ObjectId().toString()}`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${harness.adminToken}`,
          },
          body: JSON.stringify({ isActive: false }),
        }
      );
      assert.equal(missingPlanRes.status, 404);

      // Paginated & filtered subscriptions (no signature/paymantId exposed)
      const subsRes = await fetch(
        `${baseUrl}/api/admin/premium/subscriptions?page=1&limit=2&status=active`,
        { headers: { Authorization: `Bearer ${harness.adminToken}` } }
      );
      assert.equal(subsRes.status, 200);
      const subsText = await subsRes.text();
      assert.equal(subsText.includes('signature'), false);
      assert.equal(subsText.includes('paymantId'), false);
      const subsJson = JSON.parse(subsText) as {
        data: { items: AdminSubscriptionItemDTO[]; pagination: { total: number } };
      };
      assert.equal(subsJson.data.items.length, 1);
      assert.equal(subsJson.data.items[0].paymentStatus, 'paid');
    });
  } finally {
    getMock.mock.restore();
  }
});

test('Admin User Growth Analytics: validates periods, handles empty datasets, and aggregates patients vs doctors accurately', async () => {
  const populatedHarness = createDashboardCompletionHarness();
  const originalGet = container.get.bind(container);
  let activeHarness = populatedHarness;
  const getMock = mock.method(container, 'get', (serviceIdentifier: unknown) => {
    if (serviceIdentifier === TYPES.UserRepository) return activeHarness.userRepository;
    if (serviceIdentifier === TYPES.DoctorRepository) return activeHarness.doctorRepository;
    return originalGet(serviceIdentifier as never);
  });

  try {
    await withServer(populatedHarness.app, async (baseUrl) => {
      // Invalid period -> 400
      const invalidRes = await fetch(
        `${baseUrl}/api/admin/analytics/user-growth?period=daily`,
        { headers: { Authorization: `Bearer ${populatedHarness.adminToken}` } }
      );
      assert.equal(invalidRes.status, 400);

      // Weekly (7d): includes patient (2d ago) and doctor (today) -> 2 registrations
      const weeklyRes = await fetch(
        `${baseUrl}/api/admin/analytics/user-growth?period=weekly`,
        { headers: { Authorization: `Bearer ${populatedHarness.adminToken}` } }
      );
      assert.equal(weeklyRes.status, 200);
      const weeklyJson = (await weeklyRes.json()) as {
        data: {
          series: Array<{ patients: number; doctors: number; total: number }>;
          periodNewPatients: number;
          periodNewDoctors: number;
          totalRegisteredUsers: number;
        };
      };
      assert.equal(weeklyJson.data.series.length, 7);
      assert.equal(weeklyJson.data.periodNewPatients, 1);
      assert.equal(weeklyJson.data.periodNewDoctors, 1);
      assert.equal(weeklyJson.data.totalRegisteredUsers, 2);

      // Yearly (12m)
      const yearlyRes = await fetch(
        `${baseUrl}/api/admin/analytics/user-growth?period=yearly`,
        { headers: { Authorization: `Bearer ${populatedHarness.adminToken}` } }
      );
      assert.equal(yearlyRes.status, 200);
      const yearlyJson = (await yearlyRes.json()) as {
        data: { series: unknown[] };
      };
      assert.equal(yearlyJson.data.series.length, 12);
    });

    // Empty dataset returns zeroed continuous timeline
    const emptyHarness = createDashboardCompletionHarness({ emptyGrowth: true });
    activeHarness = emptyHarness;
    await withServer(emptyHarness.app, async (baseUrl) => {
      const emptyRes = await fetch(
        `${baseUrl}/api/admin/analytics/user-growth?period=monthly`,
        { headers: { Authorization: `Bearer ${emptyHarness.adminToken}` } }
      );
      assert.equal(emptyRes.status, 200);
      const emptyJson = (await emptyRes.json()) as {
        data: {
          totalRegisteredUsers: number;
          periodNewRegistrations: number;
          series: Array<{ total: number }>;
        };
      };
      assert.equal(emptyJson.data.totalRegisteredUsers, 0);
      assert.equal(emptyJson.data.periodNewRegistrations, 0);
      assert.equal(emptyJson.data.series.length, 30);
    });
  } finally {
    getMock.mock.restore();
  }
});
