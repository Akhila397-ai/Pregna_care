
import cron from "node-cron";

import { container } from "../container/index.js";
import { TYPES } from "../container/types.js";

import type {
    IScheduleReminderService
} from "../services/scheduleReminder/interface/IScheduleReminder.service.js";

let reminderJobStarted = false;

export const startScheduleReminderJob = (): void => {
    if (reminderJobStarted) {
        console.log("Schedule reminder job is already running.");
        return;
    }

    const scheduleReminderService =
        container.get<IScheduleReminderService>(
            TYPES.ScheduleReminderService
        );

    cron.schedule(
        "* * * * *",
        async () => {
            try {
                await scheduleReminderService.processDueReminders();
            } catch (error) {
                console.error(
                    "Schedule reminder job failed:",
                    error
                );
            }
        },
        {
            timezone: "Asia/Kolkata",
            noOverlap: true
        }
    );

    reminderJobStarted = true;

    console.log(
        "Schedule reminder job started. Timezone: Asia/Kolkata"
    );
};

