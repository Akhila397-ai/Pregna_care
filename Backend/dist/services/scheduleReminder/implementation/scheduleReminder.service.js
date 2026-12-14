var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
import { injectable, inject, optional } from "inversify";
import { TYPES } from "../../../container/types.js";
import { env } from "../../../config/env.js";
import { logger } from "../../../shared/logger/logger.js";
const MAX_BACKOFF_DELAY_MS = 30 * 60 * 1000;
export const getIstDateAndTime = (now) => {
    const date = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Kolkata",
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    }).format(now);
    const currentTime = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Kolkata",
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23"
    }).format(now);
    return { date, currentTime };
};
export const calculateExponentialBackoffMs = (attemptNumber, baseDelayMs) => {
    const exponent = Math.max(0, attemptNumber - 1);
    return Math.min(baseDelayMs * Math.pow(2, exponent), MAX_BACKOFF_DELAY_MS);
};
let ScheduleReminderService = class ScheduleReminderService {
    scheduleRepository;
    pushSubscriptionService;
    subscriptionRepository;
    constructor(scheduleRepository, pushSubscriptionService, subscriptionRepository) {
        this.scheduleRepository = scheduleRepository;
        this.pushSubscriptionService = pushSubscriptionService;
        this.subscriptionRepository = subscriptionRepository;
    }
    async processDueReminders(now = new Date()) {
        const maxAttempts = env.REMINDER_MAX_ATTEMPTS;
        const baseDelayMs = env.REMINDER_RETRY_BASE_DELAY_MS;
        const leaseDurationMs = env.REMINDER_LEASE_DURATION_MS;
        const batchSize = env.REMINDER_BATCH_SIZE;
        const recoveredFailed = await this.scheduleRepository.recoverExpiredLeases(now, maxAttempts);
        if (recoveredFailed > 0) {
            logger.warn("[ScheduleReminderService] Finalized expired processing leases that reached max attempts", { count: recoveredFailed });
        }
        const { date, currentTime } = getIstDateAndTime(now);
        const candidates = await this.scheduleRepository.findDueReminders(date, currentTime, now, maxAttempts, batchSize);
        const subscriptionCache = new Map();
        for (const candidate of candidates) {
            const reminderId = candidate._id.toString();
            // Pregnancy Planner personal reminders are premium-only.
            // Never deliver planner push notifications to non-premium users.
            if (candidate.source !== "doctor" && this.subscriptionRepository) {
                const candidateUserId = candidate.userId.toString();
                let isPremium = subscriptionCache.get(candidateUserId);
                if (isPremium === undefined) {
                    const activeSub = await this.subscriptionRepository.findActiveByUser(candidateUserId);
                    isPremium = Boolean(activeSub);
                    subscriptionCache.set(candidateUserId, isPremium);
                }
                if (!isPremium) {
                    logger.debug("[ScheduleReminderService] Skipping Pregnancy Planner push notification for non-premium user", { reminderId, userId: candidateUserId });
                    continue;
                }
            }
            const leaseExpiresAt = new Date(now.getTime() + leaseDurationMs);
            const claimed = await this.scheduleRepository.claimReminder(reminderId, date, currentTime, now, leaseExpiresAt, maxAttempts);
            if (!claimed) {
                continue;
            }
            const attemptNumber = claimed.reminder?.attempts ?? 1;
            try {
                const deliveryResult = await this.pushSubscriptionService.sendNotification(claimed.userId.toString(), {
                    title: "PregnaCare Reminder",
                    body: `It's time for: ${claimed.title}`,
                    url: "/dashboard/schedule"
                });
                await this.scheduleRepository.markReminderSent(reminderId, date, new Date());
                logger.info("[ScheduleReminderService] Reminder sent successfully", {
                    reminderId,
                    userId: claimed.userId.toString(),
                    title: claimed.title,
                    attempt: attemptNumber,
                    deliveredCount: deliveryResult.deliveredCount,
                    expiredRemovedCount: deliveryResult.expiredRemovedCount,
                    failedCount: deliveryResult.failedCount
                });
            }
            catch (error) {
                const errorMessage = error instanceof Error
                    ? error.message
                    : "Push notification delivery failed.";
                if (attemptNumber < maxAttempts) {
                    const backoffMs = calculateExponentialBackoffMs(attemptNumber, baseDelayMs);
                    const nextRetryAt = new Date(now.getTime() + backoffMs);
                    await this.scheduleRepository.scheduleReminderRetry(reminderId, attemptNumber, nextRetryAt, errorMessage);
                    logger.warn("[ScheduleReminderService] Reminder delivery failed; retry scheduled", {
                        reminderId,
                        userId: claimed.userId.toString(),
                        title: claimed.title,
                        attempt: attemptNumber,
                        maxAttempts,
                        nextRetryAt: nextRetryAt.toISOString(),
                        error: errorMessage
                    });
                }
                else {
                    await this.scheduleRepository.markReminderFailed(reminderId, attemptNumber, errorMessage);
                    logger.error("[ScheduleReminderService] Reminder delivery permanently failed after reaching retry limit", {
                        reminderId,
                        userId: claimed.userId.toString(),
                        title: claimed.title,
                        attempt: attemptNumber,
                        maxAttempts,
                        error: errorMessage
                    });
                }
            }
        }
    }
};
ScheduleReminderService = __decorate([
    injectable(),
    __param(0, inject(TYPES.ScheduleRepository)),
    __param(1, inject(TYPES.PushSubscriptionService)),
    __param(2, inject(TYPES.SubscriptionRepository)),
    __param(2, optional()),
    __metadata("design:paramtypes", [Object, Object, Object])
], ScheduleReminderService);
export { ScheduleReminderService };
//# sourceMappingURL=scheduleReminder.service.js.map