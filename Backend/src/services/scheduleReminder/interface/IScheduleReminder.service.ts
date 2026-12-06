export interface IScheduleReminderService {
    processDueReminders(now?: Date): Promise<void>;
}