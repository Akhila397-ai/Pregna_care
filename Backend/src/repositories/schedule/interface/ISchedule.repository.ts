import { IScheduleItemDocument,ScheduleCategory } from "../../../models/scheduleItem.model.js";


export interface CreateScheduleItemData {
    userId: string;
    title: string;
    category: ScheduleCategory;
    date: string;
    time?: string;
    notes?: string;
}

export interface UpdateScheduleItemData {
    title?: string;
    category?: ScheduleCategory;
    date?: string;
    time?: string | null;
    notes?: string | null;
}

export interface IScheduleRepository {
    createitem(data: CreateScheduleItemData): Promise<IScheduleItemDocument>;
    findByUserAndDate(userId: string, date: string): Promise<IScheduleItemDocument[]>;
    countByUserAndDate(userId: string, date: string): Promise<number>;
    findByIdForUser(itemId: string,userId: string): Promise<IScheduleItemDocument | null>;
    updateItem(itemId: string, userId: string, data: UpdateScheduleItemData): Promise<IScheduleItemDocument | null>;
    setCompleted(itemId: string, userId: string, isCompleted: boolean): Promise<IScheduleItemDocument | null>;
    deleteItem(itemId: string, userId: string): Promise<boolean>;
}