export interface IScheduleReminderService {
    processDueReminders(): Promise<void>;
}