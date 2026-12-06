import { IScheduleItemDocument } from "../../../models/scheduleItem.model.js";
import { CreateScheduleItemData, IScheduleRepository, UpdateScheduleItemData } from "../interface/ISchedule.repository.js";
export declare class ScheduleRepository implements IScheduleRepository {
    createitem(data: CreateScheduleItemData): Promise<IScheduleItemDocument>;
    findByUserAndDate(userId: string, date: string): Promise<IScheduleItemDocument[]>;
    findByUserBetweenDates(userId: string, startDate: string, endDate: string): Promise<IScheduleItemDocument[]>;
    countByUserAndDate(userId: string, date: string): Promise<number>;
    findByIdForUser(itemId: string, userId: string): Promise<IScheduleItemDocument | null>;
    updateItem(itemId: string, userId: string, data: UpdateScheduleItemData): Promise<IScheduleItemDocument | null>;
    setCompleted(itemId: string, userId: string, isCompleted: boolean): Promise<IScheduleItemDocument | null>;
    deleteItem(itemId: string, userId: string): Promise<boolean>;
    private buildDueReminderEligibilityFilter;
    findDueReminders(date: string, currentTime: string, now: Date, maxAttempts: number, limit?: number): Promise<IScheduleItemDocument[]>;
    claimReminder(itemId: string, date: string, currentTime: string, now: Date, leaseExpiresAt: Date, maxAttempts: number): Promise<IScheduleItemDocument | null>;
    recoverExpiredLeases(now: Date, maxAttempts: number): Promise<number>;
    markReminderSent(itemId: string, date: string, sentAt: Date): Promise<boolean>;
    scheduleReminderRetry(itemId: string, expectedAttempt: number, nextRetryAt: Date, errorMessage: string): Promise<boolean>;
    markReminderFailed(itemId: string, expectedAttempt: number, errorMessage: string): Promise<boolean>;
}
//# sourceMappingURL=schedule.repository.d.ts.map