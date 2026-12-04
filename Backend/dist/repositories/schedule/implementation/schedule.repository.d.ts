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
    findDueReminders(date: string, currentTime: string): Promise<IScheduleItemDocument[]>;
    claimReminder(itemId: string, date: string): Promise<boolean>;
}
//# sourceMappingURL=schedule.repository.d.ts.map