import { injectable, inject } from "inversify";

import { TYPES } from "../../../container/types.js";
import { env } from "../../../config/env.js";
import { logger } from "../../../shared/logger/logger.js";

import type {
    IScheduleRepository
} from "../../../repositories/schedule/interface/ISchedule.repository.js";

import type {
    IPushSubscriptionService
} from "../../pushSubscription/interface/IPushSubscription.service.js";

import type {
    IScheduleReminderService
} from "../interface/IScheduleReminder.service.js";

const MAX_BACKOFF_DELAY_MS = 30 * 60 * 1000;

export const getIstDateAndTime = (
    now: Date
): { date: string; currentTime: string } => {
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

export const calculateExponentialBackoffMs = (
    attemptNumber: number,
    baseDelayMs: number
): number => {
    const exponent = Math.max(0, attemptNumber - 1);
    return Math.min(baseDelayMs * Math.pow(2, exponent), MAX_BACKOFF_DELAY_MS);
};

@injectable()
export class ScheduleReminderService
    implements IScheduleReminderService {

    constructor(
        @inject(TYPES.ScheduleRepository)
        private scheduleRepository: IScheduleRepository,

        @inject(TYPES.PushSubscriptionService)
        private pushSubscriptionService: IPushSubscriptionService
    ) {}

    async processDueReminders(now: Date = new Date()): Promise<void> {
        const maxAttempts = env.REMINDER_MAX_ATTEMPTS;
        const baseDelayMs = env.REMINDER_RETRY_BASE_DELAY_MS;
        const leaseDurationMs = env.REMINDER_LEASE_DURATION_MS;
        const batchSize = env.REMINDER_BATCH_SIZE;

        const recoveredFailed =
            await this.scheduleRepository.recoverExpiredLeases(
                now,
                maxAttempts
            );

        if (recoveredFailed > 0) {
            logger.warn(
                "[ScheduleReminderService] Finalized expired processing leases that reached max attempts",
                { count: recoveredFailed }
            );
        }

        const { date, currentTime } = getIstDateAndTime(now);

        const candidates =
            await this.scheduleRepository.findDueReminders(
                date,
                currentTime,
                now,
                maxAttempts,
                batchSize
            );

        for (const candidate of candidates) {
            const reminderId = candidate._id.toString();
            const leaseExpiresAt = new Date(now.getTime() + leaseDurationMs);

            const claimed =
                await this.scheduleRepository.claimReminder(
                    reminderId,
                    date,
                    currentTime,
                    now,
                    leaseExpiresAt,
                    maxAttempts
                );

            if (!claimed) {
                continue;
            }

            const attemptNumber = claimed.reminder?.attempts ?? 1;

            try {
                const deliveryResult =
                    await this.pushSubscriptionService.sendNotification(
                        claimed.userId.toString(),
                        {
                            title: "PregnaCare Reminder",
                            body: `It's time for: ${claimed.title}`,
                            url: "/dashboard/schedule"
                        }
                    );

                await this.scheduleRepository.markReminderSent(
                    reminderId,
                    date,
                    new Date()
                );

                logger.info(
                    "[ScheduleReminderService] Reminder sent successfully",
                    {
                        reminderId,
                        userId: claimed.userId.toString(),
                        title: claimed.title,
                        attempt: attemptNumber,
                        deliveredCount: deliveryResult.deliveredCount,
                        expiredRemovedCount: deliveryResult.expiredRemovedCount,
                        failedCount: deliveryResult.failedCount
                    }
                );
            } catch (error: unknown) {
                const errorMessage =
                    error instanceof Error
                        ? error.message
                        : "Push notification delivery failed.";

                if (attemptNumber < maxAttempts) {
                    const backoffMs = calculateExponentialBackoffMs(
                        attemptNumber,
                        baseDelayMs
                    );
                    const nextRetryAt = new Date(now.getTime() + backoffMs);

                    await this.scheduleRepository.scheduleReminderRetry(
                        reminderId,
                        attemptNumber,
                        nextRetryAt,
                        errorMessage
                    );

                    logger.warn(
                        "[ScheduleReminderService] Reminder delivery failed; retry scheduled",
                        {
                            reminderId,
                            userId: claimed.userId.toString(),
                            title: claimed.title,
                            attempt: attemptNumber,
                            maxAttempts,
                            nextRetryAt: nextRetryAt.toISOString(),
                            error: errorMessage
                        }
                    );
                } else {
                    await this.scheduleRepository.markReminderFailed(
                        reminderId,
                        attemptNumber,
                        errorMessage
                    );

                    logger.error(
                        "[ScheduleReminderService] Reminder delivery permanently failed after reaching retry limit",
                        {
                            reminderId,
                            userId: claimed.userId.toString(),
                            title: claimed.title,
                            attempt: attemptNumber,
                            maxAttempts,
                            error: errorMessage
                        }
                    );
                }
            }
        }
    }
}