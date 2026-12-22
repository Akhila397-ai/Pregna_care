import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import express from "express";
import { Types } from "mongoose";

import { AuthService } from "../src/services/auth/implementation/auth.service.js";
import { AuthController } from "../src/controllers/auth/implementation/auth.controller.js";
import { hashPassword, comparePassword } from "../src/utils/hashPassword.js";
import { generateAccessToken } from "../src/utils/jwt.js";
import { errorMiddleware } from "../src/middleware/error.middleware.js";
import authRoutes from "../src/routes/auth.routes.js";
import { ValidationError } from "../src/shared/errors/AppError.js";
import type { IUserRepository } from "../src/repositories/auth/interface/IUser.repository.js";
import type { IOtpRepository } from "../src/repositories/otp/interface/IOtp.repository.js";
import type { IDoctorRepository } from "../src/repositories/doctor/interface/IDoctor.repository.js";
import type { IEmailService } from "../src/services/email/interface/IEmail.service.js";
import type { userData } from "../src/types/user.js";
import { authenticate } from "../src/middleware/auth.middleware.js";
import { validateBody } from "../src/middleware/validate.middleware.js";
import { updateProfileSchema, changePasswordSchema } from "../src/validators/auth.validator.js";

const createTestHarness = async () => {
  const userId = new Types.ObjectId();
  const initialHash = await hashPassword("SecretPass123");

  const storedUser: userData & { _id: Types.ObjectId } = {
    _id: userId,
    name: "Meera Nair",
    fullName: "Meera Nair",
    email: "meera@example.com",
    phone: "+91 9876500001",
    password: initialHash,
    role: "user",
    isBlocked: false,
    isVerified: true,
    isDeleted: false,
    createdAt: new Date(),
    updatedAt: new Date(),
    imageUrl: "",
    onboardingType: "pregnant",
    isOnboarded: true,
    emergencyContacts: [],
  };

  const userRepository = {
    findById: async (id: string) =>
      id === userId.toString() ? storedUser : null,
    updateProfile: async (
      id: string,
      data: { name: string; fullName: string; phone?: string }
    ) => {
      if (id !== userId.toString()) return null;
      storedUser.name = data.name;
      storedUser.fullName = data.fullName;
      storedUser.phone = data.phone ?? "";
      return storedUser;
    },
    updatePassword: async (id: string, hash: string) => {
      if (id === userId.toString()) {
        storedUser.password = hash;
      }
    },
  } as unknown as IUserRepository;

  const authService = new AuthService(
    userRepository,
    {} as IOtpRepository,
    {} as IEmailService,
    {} as IDoctorRepository
  );

  return { userId, storedUser, authService };
};

test("AuthService.updateProfile updates name, fullName, and phone and never exposes password", async () => {
  const { userId, storedUser, authService } = await createTestHarness();

  const updated = await authService.updateProfile(userId.toString(), {
    name: "  Meera K. Nair  ",
    phone: "  +91 98111 22334  ",
  });

  assert.equal(updated.name, "Meera K. Nair");
  assert.equal(updated.fullName, "Meera K. Nair");
  assert.equal(updated.phone, "+91 98111 22334");
  assert.equal(updated.isGoogleAccount, false);
  assert.equal("password" in updated, false);
  assert.equal(storedUser.name, "Meera K. Nair");
});

test("AuthService.changePassword verifies current password, updates hash, and rejects wrong password", async () => {
  const { userId, storedUser, authService } = await createTestHarness();

  await assert.rejects(
    () =>
      authService.changePassword(userId.toString(), {
        currentPassword: "WrongPassword1",
        newPassword: "NewPassword123",
      }),
    (err: unknown) =>
      err instanceof ValidationError &&
      err.message === "Current password is incorrect."
  );

  await assert.rejects(
    () =>
      authService.changePassword(userId.toString(), {
        currentPassword: "SecretPass123",
        newPassword: "SecretPass123",
      }),
    (err: unknown) =>
      err instanceof ValidationError &&
      err.message === "New password must be different from your current password."
  );

  const result = await authService.changePassword(userId.toString(), {
    currentPassword: "SecretPass123",
    newPassword: "NewSecurePass456",
  });

  assert.equal(result.message, "Password updated successfully.");
  assert.equal(await comparePassword("NewSecurePass456", storedUser.password), true);
  assert.equal(await comparePassword("SecretPass123", storedUser.password), false);
});

test("PATCH /api/auth/profile and /api/auth/change-password enforce auth, validation, and controller flow", async () => {
  const { userId, authService } = await createTestHarness();
  const controller = new AuthController(authService);
  const token = generateAccessToken(userId.toString(), "user");

  const app = express();
  app.use(express.json());
  app.use("/api/auth", authRoutes);

  // Isolated wired routes using stubbed repository
  app.patch(
    "/test/auth/profile",
    authenticate,
    validateBody(updateProfileSchema),
    controller.updateProfile
  );
  app.patch(
    "/test/auth/change-password",
    authenticate,
    validateBody(changePasswordSchema),
    controller.changePassword
  );
  app.use(errorMiddleware);

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, resolve));
  const addr = server.address();
  assert.ok(addr && typeof addr === "object");
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  try {
    // 1. Real authRoutes reject unauthenticated requests (401)
    const unauthProfile = await fetch(`${baseUrl}/api/auth/profile`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Test User" }),
    });
    assert.equal(unauthProfile.status, 401);

    const unauthPassword = await fetch(`${baseUrl}/api/auth/change-password`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        currentPassword: "SecretPass123",
        newPassword: "NewPassword123",
      }),
    });
    assert.equal(unauthPassword.status, 401);

    // 2. Real authRoutes validate short name & short password (400)
    const badProfile = await fetch(`${baseUrl}/api/auth/profile`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ name: "A" }),
    });
    assert.equal(badProfile.status, 400);

    const badPass = await fetch(`${baseUrl}/api/auth/change-password`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ currentPassword: "abc", newPassword: "short" }),
    });
    assert.equal(badPass.status, 400);

    // 3. Full authenticated profile update
    const okProfile = await fetch(`${baseUrl}/test/auth/profile`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ name: "Anjali Menon", phone: "+91 9998887770" }),
    });
    assert.equal(okProfile.status, 200);
    const okProfileBody = (await okProfile.json()) as {
      message: string;
      user: { name: string; phone: string };
    };
    assert.equal(okProfileBody.user.name, "Anjali Menon");
    assert.equal(okProfileBody.user.phone, "+91 9998887770");

    // 4. Wrong current password returns 400 via errorMiddleware
    const wrongPassRes = await fetch(`${baseUrl}/test/auth/change-password`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        currentPassword: "WrongPassword",
        newPassword: "UpdatedPassword123",
      }),
    });
    assert.equal(wrongPassRes.status, 400);

    // 5. Valid password change returns 200
    const okPassRes = await fetch(`${baseUrl}/test/auth/change-password`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        currentPassword: "SecretPass123",
        newPassword: "UpdatedPassword123",
      }),
    });
    assert.equal(okPassRes.status, 200);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});
