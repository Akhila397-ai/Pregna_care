import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import jwt from "jsonwebtoken";
import { Types } from "mongoose";

import { AuthService } from "../src/services/auth/implementation/auth.service.js";
import { hashPassword, comparePassword } from "../src/utils/hashPassword.js";
import { generateAccessToken } from "../src/utils/jwt.js";
import type { IUserRepository } from "../src/repositories/auth/interface/IUser.repository.js";
import type { IOtpRepository } from "../src/repositories/otp/interface/IOtp.repository.js";
import type { IDoctorRepository } from "../src/repositories/doctor/interface/IDoctor.repository.js";
import type { IEmailService } from "../src/services/email/interface/IEmail.service.js";
import type { onboardingType, userData } from "../src/types/user.js";
import { ValidationError } from "../src/shared/errors/AppError.js";

const createStatefulAuthHarness = async () => {
  const users = new Map<string, userData & { _id: Types.ObjectId }>();

  const seedPatient = async (name: string, email: string, password: string) => {
    const _id = new Types.ObjectId();
    const record: userData & { _id: Types.ObjectId } = {
      _id,
      name,
      fullName: name,
      email,
      phone: "",
      password: await hashPassword(password),
      role: "user",
      isBlocked: false,
      isVerified: true,
      isDeleted: false,
      createdAt: new Date(),
      updatedAt: new Date(),
      imageUrl: "",
      onboardingType: null,
      isOnboarded: false,
      emergencyContacts: [],
    };
    users.set(_id.toString(), record);
    return record;
  };

  const userRepository = {
    findById: async (id: string) => users.get(id) ?? null,
    findByEmail: async (email: string) => {
      for (const u of users.values()) {
        if (u.email === email) return u;
      }
      return null;
    },
    setOnboarding: async (id: string, onboarding: onboardingType) => {
      const u = users.get(id);
      if (u) {
        u.onboardingType = onboarding;
        u.isOnboarded = true;
      }
    },
    setPregnancyLMP: async (id: string, lmpDate: Date) => {
      const u = users.get(id);
      if (u) {
        u.lmpDate = lmpDate;
        u.isOnboarded = true;
      }
    },
    setCycleInfo: async (
      id: string,
      periodStartDate: Date,
      cycleLength: number,
      periodLength: number
    ) => {
      const u = users.get(id);
      if (u) {
        u.periodStartDate = periodStartDate;
        u.cycleLength = cycleLength;
        u.periodLength = periodLength;
        u.isOnboarded = true;
      }
    },
    updateProfile: async (
      id: string,
      data: { name: string; fullName: string; phone?: string }
    ) => {
      const u = users.get(id);
      if (!u) return null;
      u.name = data.name;
      u.fullName = data.fullName;
      u.phone = data.phone ?? "";
      return u;
    },
    updatePassword: async (id: string, hash: string) => {
      const u = users.get(id);
      if (u) {
        u.password = hash;
      }
    },
    setRefreshTokenHash: async (id: string, hash: string) => {
      const u = users.get(id);
      if (!u) return false;
      u.refreshTokenHash = hash;
      return true;
    },
  } as unknown as IUserRepository;

  const doctorRepository = {
    findApplicationByUserId: async () => null,
  } as unknown as IDoctorRepository;

  const authService = new AuthService(
    userRepository,
    {} as IOtpRepository,
    {} as IEmailService,
    doctorRepository
  );

  return { users, seedPatient, authService };
};

test("Journey A (Pregnant): onboarding, LMP calculation, profile/password update, and persistence across login", async () => {
  const prevJwt = process.env.JWT_ACCESS_SECRET;
  const prevRef = process.env.JWT_REFRESH_SECRET;
  process.env.JWT_ACCESS_SECRET = prevJwt || "test-access-secret";
  process.env.JWT_REFRESH_SECRET = prevRef || "test-refresh-secret";

  try {
    const h = await createStatefulAuthHarness();
    const patient = await h.seedPatient("Kavya Menon", "kavya@example.com", "Pass@1234");
    const patientId = patient._id.toString();

    await h.authService.setOnboarding(patientId, "pregnant");

    const lmp20WeeksAgo = new Date(Date.now() - 140 * 24 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10);
    const pregDetails = await h.authService.setPregnancyLMP(patientId, lmp20WeeksAgo);

    assert.equal(pregDetails.weeks, 20);
    assert.equal(pregDetails.trimester, 2);
    assert.ok(pregDetails.estimatedDueDate instanceof Date);
    assert.ok(pregDetails.babySize.length > 0);

    // Update profile + change password
    const updatedUser = await h.authService.updateProfile(patientId, {
      name: "Kavya R. Menon",
      phone: "+91 98450 11223",
    });
    assert.equal(updatedUser.name, "Kavya R. Menon");
    assert.equal(updatedUser.phone, "+91 98450 11223");

    await h.authService.changePassword(patientId, {
      currentPassword: "Pass@1234",
      newPassword: "NewPass@5678",
    });

    // Re-login using new password succeeds and preserves persisted pregnancy & profile state
    const loginResult = await h.authService.login({
      email: "kavya@example.com",
      password: "NewPass@5678",
      expectedRole: "user",
    });
    assert.equal(loginResult.user.name, "Kavya R. Menon");
    assert.equal(loginResult.user.onboardingType, "pregnant");
    assert.equal(loginResult.user.isOnboarded, true);

    const persistedPreg = await h.authService.getPregnancyDetails(patientId);
    assert.equal(persistedPreg?.weeks, 20);
    assert.equal(persistedPreg?.trimester, 2);
    assert.equal(await comparePassword("NewPass@5678", patient.password), true);

    // Future LMP is rejected
    const tomorrow = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10);
    await assert.rejects(
      () => h.authService.setPregnancyLMP(patientId, tomorrow),
      ValidationError
    );
  } finally {
    process.env.JWT_ACCESS_SECRET = prevJwt;
    process.env.JWT_REFRESH_SECRET = prevRef;
  }
});

test("Journey B (Trying to Conceive) & Journey C (Just Curious): cycle tracking calculations & persistence", async () => {
  const h = await createStatefulAuthHarness();

  // Journey B: Trying to Conceive with 32-day cycle starting 10 days ago
  const tryingUser = await h.seedPatient("Divya Nair", "divya@example.com", "Pass@1234");
  const tryingId = tryingUser._id.toString();

  await h.authService.setOnboarding(tryingId, "trying");
  const tenDaysAgo = new Date(Date.now() - 10 * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);
  const cycleDetails = await h.authService.setCycleInfo(tryingId, tenDaysAgo, 32, 5);

  assert.equal(cycleDetails.cycleLength, 32);
  assert.equal(cycleDetails.ovulationDay, 18);
  assert.equal(cycleDetails.currentCycleDay, 11);
  assert.equal(cycleDetails.isFertile, false); // fertile window for 32-day cycle is days 14..19

  const persistedCycle = await h.authService.getCycleDetails(tryingId);
  assert.equal(persistedCycle?.ovulationDay, 18);
  assert.equal(persistedCycle?.cycleLength, 32);

  // Journey C: Just Curious ('exploring') starts onboarded without requiring LMP/cycle, and supports optional cycle tracking
  const curiousUser = await h.seedPatient("Riya Verma", "riya@example.com", "Pass@1234");
  const curiousId = curiousUser._id.toString();

  await h.authService.setOnboarding(curiousId, "exploring");
  const meCurious = await h.authService.getMe(curiousId);
  assert.equal(meCurious.onboardingType, "exploring");
  assert.equal(meCurious.isOnboarded, true);
  assert.equal(await h.authService.getCycleDetails(curiousId), null);

  const fourteenDaysAgo = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);
  const curiousCycle = await h.authService.setCycleInfo(curiousId, fourteenDaysAgo, 28, 5);
  assert.equal(curiousCycle.ovulationDay, 14);
  assert.equal(curiousCycle.isFertile, true); // day 15 is inside 10..15 fertile window
});

test("Security verification: patient routes enforce auth + expired token checks, and patients cannot access doctor or admin APIs", async () => {
  const prevJwt = process.env.JWT_ACCESS_SECRET;
  process.env.JWT_ACCESS_SECRET = prevJwt || "test-access-secret";

  const { default: app } = await import("../src/app.js");
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, resolve));
  const addr = server.address();
  assert.ok(addr && typeof addr !== "string");
  const base = `http://127.0.0.1:${addr.port}/api`;

  try {
    const patientId = new Types.ObjectId().toString();
    const patientToken = generateAccessToken(patientId, "user");
    const expiredToken = jwt.sign(
      { userId: patientId, role: "user" },
      process.env.JWT_ACCESS_SECRET,
      { expiresIn: -10 }
    );

    // 1. Unauthenticated requests rejected with 401 across patient endpoints
    const unauthPaths: Array<{ method: string; path: string }> = [
      { method: "GET", path: "/auth/me" },
      { method: "PATCH", path: "/auth/profile" },
      { method: "GET", path: "/symptoms" },
      { method: "GET", path: "/medical-records" },
      { method: "GET", path: "/test-requests" },
      { method: "GET", path: "/patient/care-overview" },
      { method: "GET", path: "/doctor/appointments/patient" },
      { method: "GET", path: "/notifications" },
    ];
    for (const ep of unauthPaths) {
      const res = await fetch(`${base}${ep.path}`, { method: ep.method });
      assert.equal(
        res.status,
        401,
        `Expected 401 unauthenticated for ${ep.method} ${ep.path}, got ${res.status}`
      );
    }

    // 2. Expired token rejected with 401
    const expiredRes = await fetch(`${base}/auth/me`, {
      headers: { Authorization: `Bearer ${expiredToken}` },
    });
    assert.equal(expiredRes.status, 401);

    // 3. Patient role blocked from Doctor-only & Admin-only APIs (403)
    const doctorOnlyPaths: Array<{ method: string; path: string }> = [
      { method: "GET", path: "/doctor/patients" },
      { method: "POST", path: "/doctor/appointments/doctor-schedule" },
      { method: "GET", path: "/doctor/appointments/doctor" },
      { method: "POST", path: "/test-requests" },
      { method: "POST", path: "/doctor/care/consultations" },
      { method: "POST", path: "/doctor/care/prescriptions" },
    ];
    for (const ep of doctorOnlyPaths) {
      const res = await fetch(`${base}${ep.path}`, {
        method: ep.method,
        headers: {
          Authorization: `Bearer ${patientToken}`,
          "Content-Type": "application/json",
        },
        body: ep.method === "POST" ? JSON.stringify({}) : undefined,
      });
      assert.equal(
        res.status,
        403,
        `Expected 403 for patient calling ${ep.method} ${ep.path}, got ${res.status}`
      );
    }

    const adminOnlyPaths: Array<{ method: string; path: string }> = [
      { method: "GET", path: "/admin/dashboard/stats" },
      { method: "GET", path: "/admin/users" },
      { method: "GET", path: "/admin/doctors" },
      { method: "GET", path: "/admin/doctor-reports" },
    ];
    for (const ep of adminOnlyPaths) {
      const res = await fetch(`${base}${ep.path}`, {
        method: ep.method,
        headers: { Authorization: `Bearer ${patientToken}` },
      });
      assert.equal(
        res.status,
        403,
        `Expected 403 for patient calling admin ${ep.method} ${ep.path}, got ${res.status}`
      );
    }
  } finally {
    process.env.JWT_ACCESS_SECRET = prevJwt;
    await new Promise<void>((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve()))
    );
  }
});
