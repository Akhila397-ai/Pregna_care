import test from "node:test";
import assert from "node:assert/strict";
import { Types } from "mongoose";

import { env } from "../src/config/env.js";
import scheduleItemModel from "../src/models/scheduleItem.model.js";
import { ScheduleRepository } from "../src/repositories/schedule/implementation/schedule.repository.js";
import { ScheduleSevice } from "../src/services/schedule/implementation/schedule.service.js";
import {
  ScheduleReminderService,
  calculateExponentialBackoffMs,
  getIstDateAndTime,
} from "../src/services/scheduleReminder/implementation/scheduleReminder.service.js";
import { PushSubscriptionService } from "../src/services/pushSubscription/implementation/pushSubscription.service.js";
import type { IScheduleRepository } from "../src/repositories/schedule/interface/ISchedule.repository.js";
import type { IPushSubscriptionService } from "../src/services/pushSubscription/interface/IPushSubscription.service.js";
import type { IPushSubscriptionRepository } from "../src/repositories/pushSubscription/interface/IPushSubscription.repository.js";
import type { IScheduleItemDocument } from "../src/models/scheduleItem.model.js";
import type { IPushSubscriptionDocument } from "../src/models/pushSubscription.model.js";

const makeScheduleDoc = (overrides: Record<string, unknown> = {}) =>
  ({
    _id: new Types.ObjectId(),
    userId: new Types.ObjectId(),
    title: "Take prenatal vitamin",
    category: "medication",
    date: "2026-12-06",
    time: "09:00",
    isCompleted: false,
    source: "patient",
    deletedAt: null,
    createdAt: new Date("2026-12-06T03:00:00.000Z"),
    updatedAt: new Date("2026-12-06T03:00:00.000Z"),
    reminder: {
      enabled: true,
      reminderTime: "09:00",
      lastSentFor: null,
      deliveryStatus: "pending",
      attempts: 0,
      lastAttemptAt: null,
      nextRetryAt: null,
      sentAt: null,
      leaseExpiresAt: null,
      lastError: null,
    },
    recurrence: {
      frequency: "none",
    },
    ...overrides,
  }) as unknown as IScheduleItemDocument;

test("getIstDateAndTime formats UTC timestamps in Asia/Kolkata", () => {
  // 2026-12-06T18:45:00Z is 2026-12-07 00:15 IST
  const result = getIstDateAndTime(new Date("2026-12-06T18:45:00.000Z"));
  assert.equal(result.date, "2026-12-07");
  assert.equal(result.currentTime, "00:15");
});

test("calculateExponentialBackoffMs scales exponentially and caps at 30 minutes", () => {
  assert.equal(calculateExponentialBackoffMs(1, 60_000), 60_000);
  assert.equal(calculateExponentialBackoffMs(2, 60_000), 120_000);
  assert.equal(calculateExponentialBackoffMs(3, 60_000), 240_000);
  assert.equal(calculateExponentialBackoffMs(10, 60_000), 30 * 60 * 1000);
});

test("ScheduleReminderService marks reminder sent only after push delivery succeeds", async () => {
  const doc = makeScheduleDoc();
  const markSentCalls: Array<{ itemId: string; date: string }> = [];
  const retryCalls: unknown[] = [];
  const failedCalls: unknown[] = [];

  const mockRepo = {
    recoverExpiredLeases: async () => 0,
    findDueReminders: async () => [doc],
    claimReminder: async (itemId: string) =>
      makeScheduleDoc({
        _id: new Types.ObjectId(itemId),
        userId: doc.userId,
        reminder: { ...doc.reminder, deliveryStatus: "processing", attempts: 1 },
      }),
    markReminderSent: async (itemId: string, date: string) => {
      markSentCalls.push({ itemId, date });
      return true;
    },
    scheduleReminderRetry: async (...args: unknown[]) => {
      retryCalls.push(args);
      return true;
    },
    markReminderFailed: async (...args: unknown[]) => {
      failedCalls.push(args);
      return true;
    },
  } as unknown as IScheduleRepository;

  const mockPush = {
    sendNotification: async () => ({
      totalSubscriptions: 1,
      deliveredCount: 1,
      expiredRemovedCount: 0,
      failedCount: 0,
      errors: [],
    }),
  } as unknown as IPushSubscriptionService;

  const service = new ScheduleReminderService(mockRepo, mockPush);
  await service.processDueReminders(new Date("2026-12-06T04:00:00.000Z")); // 09:30 IST

  assert.equal(markSentCalls.length, 1);
  assert.equal(markSentCalls[0].itemId, doc._id.toString());
  assert.equal(markSentCalls[0].date, "2026-12-06");
  assert.equal(retryCalls.length, 0);
  assert.equal(failedCalls.length, 0);
});

test("ScheduleReminderService schedules exponential retry when delivery fails below maxAttempts", async () => {
  const doc = makeScheduleDoc();
  const now = new Date("2026-12-06T04:00:00.000Z");
  const retryCalls: Array<{
    itemId: string;
    expectedAttempt: number;
    nextRetryAt: Date;
    errorMessage: string;
  }> = [];
  const markSentCalls: unknown[] = [];

  const mockRepo = {
    recoverExpiredLeases: async () => 0,
    findDueReminders: async () => [doc],
    claimReminder: async () =>
      makeScheduleDoc({
        _id: doc._id,
        userId: doc.userId,
        reminder: { ...doc.reminder, deliveryStatus: "processing", attempts: 1 },
      }),
    markReminderSent: async (...args: unknown[]) => {
      markSentCalls.push(args);
      return true;
    },
    scheduleReminderRetry: async (
      itemId: string,
      expectedAttempt: number,
      nextRetryAt: Date,
      errorMessage: string
    ) => {
      retryCalls.push({ itemId, expectedAttempt, nextRetryAt, errorMessage });
      return true;
    },
    markReminderFailed: async () => true,
  } as unknown as IScheduleRepository;

  const mockPush = {
    sendNotification: async () => {
      throw new Error("Push provider timeout");
    },
  } as unknown as IPushSubscriptionService;

  const service = new ScheduleReminderService(mockRepo, mockPush);
  await service.processDueReminders(now);

  assert.equal(markSentCalls.length, 0);
  assert.equal(retryCalls.length, 1);
  assert.equal(retryCalls[0].expectedAttempt, 1);
  assert.equal(
    retryCalls[0].nextRetryAt.getTime(),
    now.getTime() + env.REMINDER_RETRY_BASE_DELAY_MS
  );
  assert.match(retryCalls[0].errorMessage, /Push provider timeout/);
});

test("ScheduleReminderService marks reminder failed when retry limit is reached", async () => {
  const doc = makeScheduleDoc();
  const now = new Date("2026-12-06T04:00:00.000Z");
  const failedCalls: Array<{
    itemId: string;
    expectedAttempt: number;
    errorMessage: string;
  }> = [];
  const retryCalls: unknown[] = [];

  const mockRepo = {
    recoverExpiredLeases: async () => 0,
    findDueReminders: async () => [doc],
    claimReminder: async () =>
      makeScheduleDoc({
        _id: doc._id,
        userId: doc.userId,
        reminder: {
          ...doc.reminder,
          deliveryStatus: "processing",
          attempts: env.REMINDER_MAX_ATTEMPTS,
        },
      }),
    markReminderSent: async () => true,
    scheduleReminderRetry: async (...args: unknown[]) => {
      retryCalls.push(args);
      return true;
    },
    markReminderFailed: async (
      itemId: string,
      expectedAttempt: number,
      errorMessage: string
    ) => {
      failedCalls.push({ itemId, expectedAttempt, errorMessage });
      return true;
    },
  } as unknown as IScheduleRepository;

  const mockPush = {
    sendNotification: async () => {
      throw new Error("No push subscriptions found for this user.");
    },
  } as unknown as IPushSubscriptionService;

  const service = new ScheduleReminderService(mockRepo, mockPush);
  await service.processDueReminders(now);

  assert.equal(retryCalls.length, 0);
  assert.equal(failedCalls.length, 1);
  assert.equal(failedCalls[0].expectedAttempt, env.REMINDER_MAX_ATTEMPTS);
  assert.match(failedCalls[0].errorMessage, /No push subscriptions/);
});

test("ScheduleReminderService skips duplicate send when atomic claimReminder returns null", async () => {
  const doc = makeScheduleDoc();
  let sendCalls = 0;

  const mockRepo = {
    recoverExpiredLeases: async () => 1,
    findDueReminders: async () => [doc],
    claimReminder: async () => null,
  } as unknown as IScheduleRepository;

  const mockPush = {
    sendNotification: async () => {
      sendCalls += 1;
      return {
        totalSubscriptions: 1,
        deliveredCount: 1,
        expiredRemovedCount: 0,
        failedCount: 0,
        errors: [],
      };
    },
  } as unknown as IPushSubscriptionService;

  const service = new ScheduleReminderService(mockRepo, mockPush);
  await service.processDueReminders(new Date("2026-12-06T04:00:00.000Z"));

  assert.equal(sendCalls, 0);
});

class TestablePushSubscriptionService extends PushSubscriptionService {
  constructor(
    repo: IPushSubscriptionRepository,
    private handler: (endpoint: string) => Promise<void>
  ) {
    super(repo);
  }

  protected override ensureVapidConfigured(): void {
    // Bypass env check in unit test
  }

  protected override async sendWebPushNotification(
    subscription: { endpoint: string }
  ): Promise<void> {
    await this.handler(subscription.endpoint);
  }
}

const makePushSub = (endpoint: string): IPushSubscriptionDocument =>
  ({
    _id: new Types.ObjectId(),
    userId: new Types.ObjectId(),
    endpoint,
    keys: { p256dh: "p256dh-key", auth: "auth-key" },
  }) as unknown as IPushSubscriptionDocument;

test("PushSubscriptionService handles multiple subscriptions, deletes 410 expired, succeeds if another delivers", async () => {
  const deletedEndpoints: string[] = [];
  const mockRepo = {
    findByUserId: async () => [
      makePushSub("https://push.example/active"),
      makePushSub("https://push.example/expired"),
      makePushSub("https://push.example/transient-err"),
    ],
    deleteByEndpoint: async (_userId: string, endpoint: string) => {
      deletedEndpoints.push(endpoint);
      return true;
    },
  } as unknown as IPushSubscriptionRepository;

  const service = new TestablePushSubscriptionService(mockRepo, async (endpoint) => {
    if (endpoint.endsWith("/expired")) {
      throw Object.assign(new Error("Gone"), { statusCode: 410 });
    }
    if (endpoint.endsWith("/transient-err")) {
      throw Object.assign(new Error("Gateway Timeout"), { statusCode: 504 });
    }
  });

  const result = await service.sendNotification("user-1", {
    title: "Test",
    body: "Body",
  });

  assert.equal(result.totalSubscriptions, 3);
  assert.equal(result.deliveredCount, 1);
  assert.equal(result.expiredRemovedCount, 1);
  assert.equal(result.failedCount, 1);
  assert.deepEqual(deletedEndpoints, ["https://push.example/expired"]);
});

test("PushSubscriptionService removes all 404/410 subscriptions and throws when 0 notifications delivered", async () => {
  const deletedEndpoints: string[] = [];
  const mockRepo = {
    findByUserId: async () => [
      makePushSub("https://push.example/gone-1"),
      makePushSub("https://push.example/gone-2"),
    ],
    deleteByEndpoint: async (_userId: string, endpoint: string) => {
      deletedEndpoints.push(endpoint);
      return true;
    },
  } as unknown as IPushSubscriptionRepository;

  const service = new TestablePushSubscriptionService(mockRepo, async (endpoint) => {
    const statusCode = endpoint.endsWith("1") ? 404 : 410;
    throw Object.assign(new Error("Expired"), { statusCode });
  });

  await assert.rejects(
    () => service.sendNotification("user-1", { title: "Test", body: "Body" }),
    /expired and were removed/i
  );

  assert.deepEqual(deletedEndpoints.sort(), [
    "https://push.example/gone-1",
    "https://push.example/gone-2",
  ]);
});

test("ScheduleSevice preserves reminder delivery state when only title/notes change, and resets when reminder time changes", async () => {
  const existing = makeScheduleDoc({
    reminder: {
      enabled: true,
      reminderTime: "09:00",
      lastSentFor: "2026-12-06",
      deliveryStatus: "sent",
      attempts: 1,
      sentAt: new Date("2026-12-06T03:30:00.000Z"),
    },
  });

  const updateCalls: Array<{ resetReminderDelivery?: boolean }> = [];

  const mockRepo = {
    findByIdForUser: async () => existing,
    countByUserAndDate: async () => 1,
    updateItem: async (_id: string, _userId: string, data: { resetReminderDelivery?: boolean }) => {
      updateCalls.push(data);
      return existing;
    },
  } as unknown as IScheduleRepository;

  const service = new ScheduleSevice(mockRepo);

  await service.updateItem(existing.userId.toString(), existing._id.toString(), {
    title: "Updated title",
    reminder: { enabled: true, reminderTime: "09:00" },
  });

  await service.updateItem(existing.userId.toString(), existing._id.toString(), {
    reminder: { enabled: true, reminderTime: "10:30" },
  });

  assert.equal(updateCalls[0].resetReminderDelivery, false);
  assert.equal(updateCalls[1].resetReminderDelivery, true);
});

test("ScheduleRepository.claimReminder uses atomic findOneAndUpdate with lease & eligibility filter", async () => {
  const repo = new ScheduleRepository();
  const originalFindOneAndUpdate = scheduleItemModel.findOneAndUpdate;
  let capturedFilter: Record<string, unknown> | null = null;
  let capturedUpdate: Record<string, unknown> | null = null;

  scheduleItemModel.findOneAndUpdate = ((filter: Record<string, unknown>, update: Record<string, unknown>) => {
    capturedFilter = filter;
    capturedUpdate = update;
    return Promise.resolve(makeScheduleDoc());
  }) as unknown as typeof scheduleItemModel.findOneAndUpdate;

  try {
    const now = new Date("2026-12-06T04:00:00.000Z");
    const lease = new Date("2026-12-06T04:02:00.000Z");
    const itemId = new Types.ObjectId().toString();

    const claimed = await repo.claimReminder(itemId, "2026-12-06", "09:30", now, lease, 3);
    assert.ok(claimed);
    assert.ok(capturedFilter);
    assert.ok(capturedUpdate);

    assert.equal((capturedFilter as Record<string, unknown>).date, "2026-12-06");
    assert.equal((capturedFilter as Record<string, unknown>).isCompleted, false);
    assert.equal((capturedFilter as Record<string, unknown>).deletedAt, null);
    assert.deepEqual((capturedUpdate as Record<string, unknown>).$set, {
      "reminder.deliveryStatus": "processing",
      "reminder.lastAttemptAt": now,
      "reminder.leaseExpiresAt": lease,
    });
    assert.deepEqual((capturedUpdate as Record<string, unknown>).$inc, {
      "reminder.attempts": 1,
    });
  } finally {
    scheduleItemModel.findOneAndUpdate = originalFindOneAndUpdate;
  }
});
