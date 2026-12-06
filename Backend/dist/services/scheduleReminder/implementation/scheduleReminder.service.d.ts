import type { IScheduleRepository } from "../../../repositories/schedule/interface/ISchedule.repository.js";
import type { IPushSubscriptionService } from "../../pushSubscription/interface/IPushSubscription.service.js";
import type { IScheduleReminderService } from "../interface/IScheduleReminder.service.js";
export declare const getIstDateAndTime: (now: Date) => {
    date: string;
    currentTime: string;
};
export declare const calculateExponentialBackoffMs: (attemptNumber: number, baseDelayMs: number) => number;
export declare class ScheduleReminderService implements IScheduleReminderService {
    private scheduleRepository;
    private pushSubscriptionService;
    constructor(scheduleRepository: IScheduleRepository, pushSubscriptionService: IPushSubscriptionService);
    processDueReminders(now?: Date): Promise<void>;
}
//# sourceMappingURL=scheduleReminder.service.d.ts.map