import { injectable, inject } from "inversify";

import { TYPES } from "../../../container/types.js";

import type {
    IScheduleRepository
} from "../../../repositories/schedule/interface/ISchedule.repository.js";

import type {
    IPushSubscriptionService
} from "../..//pushSubscription/interface/IPushSubscription.service.js";

import type {
    IScheduleReminderService
} from "../interface/IScheduleReminder.service.js";

@injectable()
export class ScheduleReminderService
    implements IScheduleReminderService {

    constructor(
        @inject(TYPES.ScheduleRepository)
        private scheduleRepository: IScheduleRepository,

        @inject(TYPES.PushSubscriptionService)
        private pushSubscriptionService: IPushSubscriptionService
    ) {}

    async processDueReminders(): Promise<void> {
        const now = new Date();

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

        const reminders =
            await this.scheduleRepository.findDueReminders(
                date,
                currentTime
            );

        for (const reminder of reminders) {
            try {
                const claimed =
                    await this.scheduleRepository.claimReminder(
                        reminder._id.toString(),
                        date
                    );

                if (!claimed) continue;

                await this.pushSubscriptionService.sendNotification(
                    reminder.userId.toString(),
                    {
                        title: "PregnaCare Reminder",
                        body: `It's time for: ${reminder.title}`,
                        url: "/schedule"
                    }
                );

                console.log(
                    `Reminder sent successfully: ${reminder.title}`
                );

            } catch (error) {
                console.error(
                    `Failed to send reminder: ${reminder.title}`,
                    error
                );
            }
        }
    }
}