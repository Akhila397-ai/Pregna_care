import cron from "node-cron";
import { container } from "../container/index.js";
import { TYPES } from "../container/types.js";
import { logger } from "../shared/logger/logger.js";
let reminderTask = null;
export const startScheduleReminderJob = () => {
    if (reminderTask) {
        logger.info("Schedule reminder job is already running.");
        return;
    }
    const scheduleReminderService = container.get(TYPES.ScheduleReminderService);
    reminderTask = cron.schedule("* * * * *", async () => {
        try {
            await scheduleReminderService.processDueReminders();
        }
        catch (error) {
            logger.error("Schedule reminder job failed:", error);
        }
    }, {
        timezone: "Asia/Kolkata",
        noOverlap: true
    });
    logger.info("Schedule reminder job started. Timezone: Asia/Kolkata");
};
export const stopScheduleReminderJob = () => {
    if (!reminderTask)
        return;
    reminderTask.stop();
    reminderTask = null;
    logger.info("Schedule reminder job stopped.");
};
//# sourceMappingURL=scheduleReminder.job.js.map