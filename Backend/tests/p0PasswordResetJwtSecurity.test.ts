import test, { mock } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import express from 'express';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import { Types } from 'mongoose';

import { verifyResetJWT } from '../src/middleware/verifyResetJWT.middleware.js';
import { errorMiddleware } from '../src/middleware/error.middleware.js';
import { validateBody } from '../src/middleware/validate.middleware.js';
import { resetPasswordSchema } from '../src/validators/auth.validator.js';
import { AuthController } from '../src/controllers/auth/implementation/auth.controller.js';
import { AuthService } from '../src/services/auth/implementation/auth.service.js';
import { container } from '../src/container/index.js';
import { TYPES } from '../src/container/types.js';
import {
  generateRefreshToken,
  generateResetToken,
  getJwtResetSecret,
} from '../src/utils/jwt.js';
import { hashRefreshToken } from '../src/utils/hashRefreshToken.js';
import type { IUserRepository } from '../src/repositories/auth/interface/IUser.repository.js';
import type { IDoctorRepository } from '../src/repositories/doctor/interface/IDoctor.repository.js';
import type { IOtpRepository } from '../src/repositories/otp/interface/IOtp.repository.js';
import type { IEmailService } from '../src/services/email/interface/IEmail.service.js';
import type { userData } from '../src/types/user.js';

type StoredUser = userData & { _id: Types.ObjectId };

const createResetSecurityHarness = () => {
  const activeUserId = new Types.ObjectId();
  const blockedUserId = new Types.ObjectId();
  const deletedUserId = new Types.ObjectId();

  const initialPasswordHash = bcrypt.hashSync('OldPassword123!', 10);
  const initialRefreshToken = generateRefreshToken(activeUserId.toString());
  const initialRefreshHash = hashRefreshToken(initialRefreshToken);

  const users = new Map<string, StoredUser>([
    [
      activeUserId.toString(),
      {
        _id: activeUserId,
        name: 'Active Patient',
        fullName: 'Active Patient',
        email: 'active@pregnacare.test',
        password: initialPasswordHash,
        role: 'user',
        isBlocked: false,
        isVerified: true,
        isDeleted: false,
        refreshTokenHash: initialRefreshHash,
        createdAt: new Date(),
        updatedAt: new Date(),
        imageUrl: '',
        onboardingType: 'pregnant',
        isOnboarded: true,
      },
    ],
    [
      blockedUserId.toString(),
      {
        _id: blockedUserId,
        name: 'Blocked Patient',
        fullName: 'Blocked Patient',
        email: 'blocked@pregnacare.test',
        password: initialPasswordHash,
        role: 'user',
        isBlocked: true,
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
      deletedUserId.toString(),
      {
        _id: deletedUserId,
        name: 'Deleted Patient',
        fullName: 'Deleted Patient',
        email: 'deleted@pregnacare.test',
        password: initialPasswordHash,
        role: 'user',
        isBlocked: false,
        isVerified: true,
        isDeleted: true,
        createdAt: new Date(),
        updatedAt: new Date(),
        imageUrl: '',
        onboardingType: 'pregnant',
        isOnboarded: true,
      },
    ],
  ]);

  let simulateAtomicUpdateFailure = false;

  const userRepository: IUserRepository = {
    async findById(id: string) {
      return users.get(id) ?? null;
    },
    async findByEmail(email: string) {
      for (const user of users.values()) {
        if (user.email === email && !user.isDeleted) {
          return user;
        }
      }
      return null;
    },
    async findByGoogleId() {
      return null;
    },
    async create() {
      throw new Error('Not implemented in harness');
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
    async updatePassword(id: string, hash: string) {
      const user = users.get(id);
      if (user) {
        user.password = hash;
        user.passwordResetTokenHash = undefined;
        user.passwordResetExpiresAt = undefined;
      }
    },
    async setPasswordResetToken(id: string, tokenHash: string, expiresAt: Date) {
      const user = users.get(id);
      if (!user || user.isDeleted) {
        return false;
      }
      user.passwordResetTokenHash = tokenHash;
      user.passwordResetExpiresAt = expiresAt;
      return true;
    },
    async getPasswordResetTokenState(id: string) {
      const user = users.get(id);
      if (!user || user.isDeleted) {
        return null;
      }
      return {
        tokenHash: user.passwordResetTokenHash ?? null,
        expiresAt: user.passwordResetExpiresAt ?? null,
      };
    },
    async completePasswordResetAtomically(
      id: string,
      expectedTokenHash: string,
      newPasswordHash: string
    ) {
      if (simulateAtomicUpdateFailure) {
        return false;
      }
      const user = users.get(id);
      if (
        !user ||
        user.isDeleted ||
        user.isBlocked ||
        user.passwordResetTokenHash !== expectedTokenHash ||
        !user.passwordResetExpiresAt ||
        user.passwordResetExpiresAt.getTime() <= Date.now()
      ) {
        return false;
      }
      user.password = newPasswordHash;
      user.passwordResetTokenHash = undefined;
      user.passwordResetExpiresAt = undefined;
      user.refreshTokenHash = undefined;
      return true;
    },
    async clearRefreshTokenHash(id: string) {
      const user = users.get(id);
      if (user) {
        user.refreshTokenHash = undefined;
      }
    },
    async updateProfile() {
      return null;
    },
    async markVerified() {},
    async updateRole() {},
    async setOnboarding() {},
    async setPregnancyLMP() {},
    async setCycleInfo() {},
    async addEmergencyContact() {
      return null;
    },
    async updateEmergencyContact() {
      return null;
    },
    async deleteEmergencyContact() {
      return null;
    },
    async setRefreshTokenHash(id: string, tokenHash: string) {
      const user = users.get(id);
      if (!user) return false;
      user.refreshTokenHash = tokenHash;
      return true;
    },
    async rotateRefreshTokenHash(id: string, currentHash: string, nextHash: string) {
      const user = users.get(id);
      if (!user || user.refreshTokenHash !== currentHash) return false;
      user.refreshTokenHash = nextHash;
      return true;
    },
    async revokeRefreshTokenHash(tokenHash: string) {
      for (const user of users.values()) {
        if (user.refreshTokenHash === tokenHash) {
          user.refreshTokenHash = undefined;
          return true;
        }
      }
      return false;
    },
    async getRefreshToken(id: string) {
      return users.get(id)?.refreshTokenHash ?? null;
    },
  };

  const otpRepository = {
    async createOtp() {
      throw new Error('Not used');
    },
    async findActiveOtp() {
      return null;
    },
    async incrementOTPAttempts() {
      return null;
    },
    async markOtpAsUsed() {},
    async invalidateAllOTPs() {},
  } as unknown as IOtpRepository;

  const emailService = {
    async sendOtp() {},
  } as unknown as IEmailService;

  const doctorRepository = {
    async findByUserId() {
      return null;
    },
  } as unknown as IDoctorRepository;

  const authService = new AuthService(
    userRepository,
    otpRepository,
    emailService,
    doctorRepository
  );
  const authController = new AuthController(authService);

  const app = express();
  app.use(express.json());
  app.post(
    '/api/auth/reset-password',
    verifyResetJWT,
    validateBody(resetPasswordSchema),
    authController.resetPassword
  );
  app.use(errorMiddleware);

  const issueTrackedResetToken = async (
    userId: Types.ObjectId,
    expiresInMs = 10 * 60 * 1000
  ): Promise<string> => {
    const token = generateResetToken(userId.toString());
    await userRepository.setPasswordResetToken!(
      userId.toString(),
      hashRefreshToken(token),
      new Date(Date.now() + expiresInMs)
    );
    return token;
  };

  return {
    app,
    users,
    activeUserId,
    blockedUserId,
    deletedUserId,
    initialRefreshToken,
    userRepository,
    authService,
    issueTrackedResetToken,
    setSimulateAtomicUpdateFailure(value: boolean) {
      simulateAtomicUpdateFailure = value;
    },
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

async function postResetPassword(
  baseUrl: string,
  body: Record<string, unknown>,
  token?: string
): Promise<{ status: number; json: Record<string, unknown>; setCookie: string | null }> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const res = await fetch(`${baseUrl}/api/auth/reset-password`, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });
  const json = (await res.json()) as Record<string, unknown>;
  return {
    status: res.status,
    json,
    setCookie: res.headers.get('set-cookie'),
  };
}

test('P0-3: missing JWT_RESET_SECRET fails safely without falling back to JWT_SECRET', async () => {
  const harness = createResetSecurityHarness();
  const originalGet = container.get.bind(container);
  const getMock = mock.method(container, 'get', (serviceIdentifier: unknown) => {
    if (serviceIdentifier === TYPES.UserRepository) {
      return harness.userRepository;
    }
    return originalGet(serviceIdentifier as never);
  });

  const previousResetSecret = process.env.JWT_RESET_SECRET;
  const previousJwtSecret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = 'primary_access_secret_for_test';
  const tokenSignedWithAccessSecret = jwt.sign(
    { userId: harness.activeUserId.toString(), purpose: 'password-reset', jti: 'jti-1' },
    process.env.JWT_SECRET,
    { expiresIn: '10m' }
  );

  try {
    process.env.JWT_RESET_SECRET = '';
    assert.throws(() => getJwtResetSecret(), /JWT_RESET_SECRET is not configured/);

    await withServer(harness.app, async (baseUrl) => {
      const res = await postResetPassword(
        baseUrl,
        { newPassword: 'NewStrongPassword1!' },
        tokenSignedWithAccessSecret
      );
      assert.equal(res.status, 500);
      assert.equal(res.json.success, false);
    });
  } finally {
    process.env.JWT_RESET_SECRET = previousResetSecret;
    process.env.JWT_SECRET = previousJwtSecret;
    getMock.mock.restore();
  }
});

test('P0-3: wrong reset secret, expired token, malformed token, and wrong purpose are rejected', async () => {
  const harness = createResetSecurityHarness();
  const originalGet = container.get.bind(container);
  const getMock = mock.method(container, 'get', (serviceIdentifier: unknown) => {
    if (serviceIdentifier === TYPES.UserRepository) {
      return harness.userRepository;
    }
    return originalGet(serviceIdentifier as never);
  });

  const previousResetSecret = process.env.JWT_RESET_SECRET;
  const previousJwtSecret = process.env.JWT_SECRET;
  process.env.JWT_RESET_SECRET = 'dedicated_reset_secret_test';
  process.env.JWT_SECRET = 'different_access_secret_test';

  try {
    const tokenSignedWithJwtSecret = jwt.sign(
      { userId: harness.activeUserId.toString(), purpose: 'password-reset', jti: 'jti-wrong' },
      process.env.JWT_SECRET,
      { expiresIn: '10m' }
    );
    await harness.userRepository.setPasswordResetToken!(
      harness.activeUserId.toString(),
      hashRefreshToken(tokenSignedWithJwtSecret),
      new Date(Date.now() + 600_000)
    );

    const expiredToken = jwt.sign(
      { userId: harness.activeUserId.toString(), purpose: 'password-reset', jti: 'jti-exp' },
      process.env.JWT_RESET_SECRET,
      { expiresIn: '-10s' }
    );

    const wrongPurposeToken = jwt.sign(
      { userId: harness.activeUserId.toString(), purpose: 'access', jti: 'jti-purpose' },
      process.env.JWT_RESET_SECRET,
      { expiresIn: '10m' }
    );

    await withServer(harness.app, async (baseUrl) => {
      const wrongSecretRes = await postResetPassword(
        baseUrl,
        { newPassword: 'NewStrongPassword1!' },
        tokenSignedWithJwtSecret
      );
      assert.equal(wrongSecretRes.status, 401);

      const expiredRes = await postResetPassword(
        baseUrl,
        { newPassword: 'NewStrongPassword1!' },
        expiredToken
      );
      assert.equal(expiredRes.status, 401);

      const malformedRes = await postResetPassword(
        baseUrl,
        { newPassword: 'NewStrongPassword1!' },
        'not.a.valid.jwt'
      );
      assert.equal(malformedRes.status, 401);

      const wrongPurposeRes = await postResetPassword(
        baseUrl,
        { newPassword: 'NewStrongPassword1!' },
        wrongPurposeToken
      );
      assert.equal(wrongPurposeRes.status, 401);
    });
  } finally {
    process.env.JWT_RESET_SECRET = previousResetSecret;
    process.env.JWT_SECRET = previousJwtSecret;
    getMock.mock.restore();
  }
});

test('P0-3: nonexistent, blocked, and soft-deleted users are rejected', async () => {
  const harness = createResetSecurityHarness();
  const originalGet = container.get.bind(container);
  const getMock = mock.method(container, 'get', (serviceIdentifier: unknown) => {
    if (serviceIdentifier === TYPES.UserRepository) {
      return harness.userRepository;
    }
    return originalGet(serviceIdentifier as never);
  });

  const previousResetSecret = process.env.JWT_RESET_SECRET;
  process.env.JWT_RESET_SECRET = 'dedicated_reset_secret_test';

  try {
    const nonexistentId = new Types.ObjectId();
    const nonexistentToken = generateResetToken(nonexistentId.toString());
    const blockedToken = await harness.issueTrackedResetToken(harness.blockedUserId);
    const deletedToken = generateResetToken(harness.deletedUserId.toString());

    await withServer(harness.app, async (baseUrl) => {
      const nonexistentRes = await postResetPassword(
        baseUrl,
        { newPassword: 'NewStrongPassword1!' },
        nonexistentToken
      );
      assert.equal(nonexistentRes.status, 401);

      const blockedRes = await postResetPassword(
        baseUrl,
        { newPassword: 'NewStrongPassword1!' },
        blockedToken
      );
      assert.equal(blockedRes.status, 403);

      const deletedRes = await postResetPassword(
        baseUrl,
        { newPassword: 'NewStrongPassword1!' },
        deletedToken
      );
      assert.equal(deletedRes.status, 401);
    });
  } finally {
    process.env.JWT_RESET_SECRET = previousResetSecret;
    getMock.mock.restore();
  }
});

test('P0-3: successful password reset updates hash, invalidates token, blocks reuse, and revokes refresh sessions', async () => {
  const harness = createResetSecurityHarness();
  const originalGet = container.get.bind(container);
  const getMock = mock.method(container, 'get', (serviceIdentifier: unknown) => {
    if (serviceIdentifier === TYPES.UserRepository) {
      return harness.userRepository;
    }
    return originalGet(serviceIdentifier as never);
  });

  const previousResetSecret = process.env.JWT_RESET_SECRET;
  process.env.JWT_RESET_SECRET = 'dedicated_reset_secret_test';

  try {
    const resetToken = await harness.issueTrackedResetToken(harness.activeUserId);

    await withServer(harness.app, async (baseUrl) => {
      const successRes = await postResetPassword(
        baseUrl,
        { newPassword: 'NewStrongPassword1!' },
        resetToken
      );
      assert.equal(successRes.status, 200);
      assert.equal(typeof successRes.json.message, 'string');
      assert.ok(successRes.setCookie?.includes('refreshToken=;'));

      const updatedUser = harness.users.get(harness.activeUserId.toString())!;
      assert.equal(
        bcrypt.compareSync('NewStrongPassword1!', updatedUser.password!),
        true
      );
      assert.equal(updatedUser.passwordResetTokenHash, undefined);
      assert.equal(updatedUser.passwordResetExpiresAt, undefined);
      assert.equal(updatedUser.refreshTokenHash, undefined);

      // Reusing the same already-consumed reset token must fail with 401
      const reuseRes = await postResetPassword(
        baseUrl,
        { newPassword: 'AnotherStrongPassword2!' },
        resetToken
      );
      assert.equal(reuseRes.status, 401);

      // Old refresh token must be rejected after password reset
      await assert.rejects(
        () => harness.authService.refreshToken(harness.initialRefreshToken),
        {
          name: 'UnauthorizedError',
          message: /Please log in to continue/i,
        }
      );
    });
  } finally {
    process.env.JWT_RESET_SECRET = previousResetSecret;
    getMock.mock.restore();
  }
});

test('P0-3: concurrent reset attempts allow only one success and reject the other', async () => {
  const harness = createResetSecurityHarness();
  const originalGet = container.get.bind(container);
  const getMock = mock.method(container, 'get', (serviceIdentifier: unknown) => {
    if (serviceIdentifier === TYPES.UserRepository) {
      return harness.userRepository;
    }
    return originalGet(serviceIdentifier as never);
  });

  const previousResetSecret = process.env.JWT_RESET_SECRET;
  process.env.JWT_RESET_SECRET = 'dedicated_reset_secret_test';

  try {
    const resetToken = await harness.issueTrackedResetToken(harness.activeUserId);

    await withServer(harness.app, async (baseUrl) => {
      const [resA, resB] = await Promise.all([
        postResetPassword(baseUrl, { newPassword: 'ConcurrentPassword1!' }, resetToken),
        postResetPassword(baseUrl, { newPassword: 'ConcurrentPassword2!' }, resetToken),
      ]);

      const statuses = [resA.status, resB.status].sort((a, b) => a - b);
      assert.deepEqual(statuses, [200, 401]);
    });
  } finally {
    process.env.JWT_RESET_SECRET = previousResetSecret;
    getMock.mock.restore();
  }
});

test('P0-3: failed password update does not consume reset token so a subsequent valid attempt succeeds', async () => {
  const harness = createResetSecurityHarness();
  const originalGet = container.get.bind(container);
  const getMock = mock.method(container, 'get', (serviceIdentifier: unknown) => {
    if (serviceIdentifier === TYPES.UserRepository) {
      return harness.userRepository;
    }
    return originalGet(serviceIdentifier as never);
  });

  const previousResetSecret = process.env.JWT_RESET_SECRET;
  process.env.JWT_RESET_SECRET = 'dedicated_reset_secret_test';

  try {
    const resetToken = await harness.issueTrackedResetToken(harness.activeUserId);

    await withServer(harness.app, async (baseUrl) => {
      // 1. Validation error (< 8 chars) must not consume token
      const invalidRes = await postResetPassword(
        baseUrl,
        { newPassword: 'short' },
        resetToken
      );
      assert.equal(invalidRes.status, 400);
      assert.ok(
        harness.users.get(harness.activeUserId.toString())?.passwordResetTokenHash
      );

      // 2. Simulated DB failure during atomic update must not consume token
      harness.setSimulateAtomicUpdateFailure(true);
      const dbFailRes = await postResetPassword(
        baseUrl,
        { newPassword: 'ValidPassword123!' },
        resetToken
      );
      assert.equal(dbFailRes.status, 401);
      assert.ok(
        harness.users.get(harness.activeUserId.toString())?.passwordResetTokenHash
      );

      // 3. Subsequent valid attempt succeeds
      harness.setSimulateAtomicUpdateFailure(false);
      const successRes = await postResetPassword(
        baseUrl,
        { newPassword: 'ValidPassword123!' },
        resetToken
      );
      assert.equal(successRes.status, 200);
      assert.equal(
        harness.users.get(harness.activeUserId.toString())?.passwordResetTokenHash,
        undefined
      );
    });
  } finally {
    process.env.JWT_RESET_SECRET = previousResetSecret;
    getMock.mock.restore();
  }
});
