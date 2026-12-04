import type { IScheduleRepository } from "../../../repositories/schedule/interface/ISchedule.repository.js";
import type { IPushSubscriptionService } from "../..//pushSubscription/interface/IPushSubscription.service.js";
import type { IScheduleReminderService } from "../interface/IScheduleReminder.service.js";
export declare class ScheduleReminderService implements IScheduleReminderService {
    private scheduleRepository;
    private pushSubscriptionService;
    constructor(scheduleRepository: IScheduleRepository, pushSubscriptionService: IPushSubscriptionService);
    processDueReminders(): Promise<void>;
}
//# sourceMappingURL=scheduleReminder.service.d.ts.map