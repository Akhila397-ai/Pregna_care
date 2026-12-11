import mongoose, { Document } from "mongoose";
export declare const SCHEDULE_CATEGORIES: readonly ["medication", "nutrition", "water", "exercise", "appointment", "test_scan", "follow_up", "personal_care", "other"];
export type ScheduleCategory = (typeof SCHEDULE_CATEGORIES)[number];
export type ScheduleSource = "patient" | "template" | "doctor";
export type RecurrenceFrequency = "none" | "daily" | "weekly";
export declare const REMINDER_DELIVERY_STATUSES: readonly ["pending", "processing", "sent", "failed"];
export type ReminderDeliveryStatus = (typeof REMINDER_DELIVERY_STATUSES)[number];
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
        deliveryStatus: ReminderDeliveryStatus;
        attempts: number;
        lastAttemptAt?: Date | null;
        nextRetryAt?: Date | null;
        sentAt?: Date | null;
        leaseExpiresAt?: Date | null;
        lastError?: string | null;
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