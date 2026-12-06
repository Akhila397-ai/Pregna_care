
import cron, { type ScheduledTask } from "node-cron";

import { container } from "../container/index.js";
import { TYPES } from "../container/types.js";
import { logger } from "../shared/logger/logger.js";

import type {
    IScheduleReminderService
} from "../services/scheduleReminder/interface/IScheduleReminder.service.js";

let reminderTask: ScheduledTask | null = null;

export const startScheduleReminderJob = (): void => {
    if (reminderTask) {
        logger.info("Schedule reminder job is already running.");
        return;
    }

    const scheduleReminderService =
        container.get<IScheduleReminderService>(
            TYPES.ScheduleReminderService
        );

    reminderTask = cron.schedule(
        "* * * * *",
        async () => {
            try {
                await scheduleReminderService.processDueReminders();
            } catch (error) {
                logger.error("Schedule reminder job failed:", error);
            }
        },
        {
            timezone: "Asia/Kolkata",
            noOverlap: true
        }
    );

    logger.info("Schedule reminder job started. Timezone: Asia/Kolkata");
};

export const stopScheduleReminderJob = (): void => {
    if (!reminderTask) return;
    reminderTask.stop();
    reminderTask = null;
    logger.info("Schedule reminder job stopped.");
};

