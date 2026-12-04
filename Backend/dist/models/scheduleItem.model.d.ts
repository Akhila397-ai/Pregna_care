import mongoose, { Document } from "mongoose";
export declare const SCHEDULE_CATEGORIES: readonly ["medication", "nutrition", "water", "exercise", "appointment", "personal_care", "other"];
export type ScheduleCategory = (typeof SCHEDULE_CATEGORIES)[number];
export type ScheduleSource = "patient" | "template" | "doctor";
export type RecurrenceFrequency = "none" | "daily" | "weekly";
export interface IScheduleItemDocument extends Document {
    userId: mongoose.Types.ObjectId;
    title: string;
    category: ScheduleCategory;
    date: string;
    time?: string;
    notes?: string;
    isCompleted: boolean;
    completedAt?: Date;
    reminder: {
        enabled: boolean;
        reminderTime?: string;
        lastSentFor?: string | null;
    };
    recurrence: {
        frequency: RecurrenceFrequency;
        endDate?: string;
    };
    source: ScheduleSource;
    deletedAt?: Date;
    createdAt: Date;
    updatedAt: Date;
}
declare const _default: mongoose.Model<IScheduleItemDocument, {}, {}, {}, mongoose.Document<unknown, {}, IScheduleItemDocument, {}, mongoose.DefaultSchemaOptions> & IScheduleItemDocument & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}, any, IScheduleItemDocument>;
export default _default;
//# sourceMappingURL=scheduleItem.model.d.ts.map