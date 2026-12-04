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
import { injectable, inject } from "inversify";
import { TYPES } from "../../../container/types.js";
let ScheduleReminderService = class ScheduleReminderService {
    scheduleRepository;
    pushSubscriptionService;
    constructor(scheduleRepository, pushSubscriptionService) {
        this.scheduleRepository = scheduleRepository;
        this.pushSubscriptionService = pushSubscriptionService;
    }
    async processDueReminders() {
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
        const reminders = await this.scheduleRepository.findDueReminders(date, currentTime);
        for (const reminder of reminders) {
            try {
                const claimed = await this.scheduleRepository.claimReminder(reminder._id.toString(), date);
                if (!claimed)
                    continue;
                await this.pushSubscriptionService.sendNotification(reminder.userId.toString(), {
                    title: "PregnaCare Reminder",
                    body: `It's time for: ${reminder.title}`,
                    url: "/schedule"
                });
                console.log(`Reminder sent successfully: ${reminder.title}`);
            }
            catch (error) {
                console.error(`Failed to send reminder: ${reminder.title}`, error);
            }
        }
    }
};
ScheduleReminderService = __decorate([
    injectable(),
    __param(0, inject(TYPES.ScheduleRepository)),
    __param(1, inject(TYPES.PushSubscriptionService)),
    __metadata("design:paramtypes", [Object, Object])
], ScheduleReminderService);
export { ScheduleReminderService };
//# sourceMappingURL=scheduleReminder.service.js.map