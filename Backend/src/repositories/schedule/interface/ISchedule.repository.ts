
import {
    IScheduleItemDocument,
    ScheduleCategory,
    RecurrenceFrequency,
    ScheduleSource
} from "../../../models/scheduleItem.model.js";

export interface CreateScheduleItemData {
    userId: string;
    title: string;
    category: ScheduleCategory;
    date: string;
    time?: string;
    notes?: string;

    reminder?: {
        enabled: boolean;
        reminderTime?: string;
    };

    recurrence?: {
        frequency: RecurrenceFrequency;
        endDate?: string;
    };

    source?: ScheduleSource;
}

export interface UpdateScheduleItemData {
    title?: string;
    category?: ScheduleCategory;
    date?: string;
    time?: string | null;
    notes?: string | null;

    reminder?: {
        enabled: boolean;
        reminderTime?: string;
    };

    recurrence?: {
        frequency: RecurrenceFrequency;
        endDate?: string;
    };

    resetReminderDelivery?: boolean;
}

export interface IScheduleRepository {

    createitem(
        data: CreateScheduleItemData
    ): Promise<IScheduleItemDocument>;

    findByUserAndDate(
        userId: string,
        date: string
    ): Promise<IScheduleItemDocument[]>;

    findByUserBetweenDates(
        userId: string,
        startDate: string,
        endDate: string
    ): Promise<IScheduleItemDocument[]>;

    countByUserAndDate(
        userId: string,
        date: string
    ): Promise<number>;

    findByIdForUser(
        itemId: string,
        userId: string
    ): Promise<IScheduleItemDocument | null>;

    updateItem(
        itemId: string,
        userId: string,
        data: UpdateScheduleItemData
    ): Promise<IScheduleItemDocument | null>;

    setCompleted(
        itemId: string,
        userId: string,
        isCompleted: boolean
    ): Promise<IScheduleItemDocument | null>;

    deleteItem(
        itemId: string,
        userId: string
    ): Promise<boolean>;

    findDueReminders(
        date: string,
        currentTime: string,
        now: Date,
        maxAttempts: number,
        limit?: number
    ): Promise<IScheduleItemDocument[]>;

    claimReminder(
        itemId: string,
        date: string,
        currentTime: string,
        now: Date,
        leaseExpiresAt: Date,
        maxAttempts: number
    ): Promise<IScheduleItemDocument | null>;

    recoverExpiredLeases(
        now: Date,
        maxAttempts: number
    ): Promise<number>;

    markReminderSent(
        itemId: string,
        date: string,
        sentAt: Date
    ): Promise<boolean>;

    scheduleReminderRetry(
        itemId: string,
        expectedAttempt: number,
        nextRetryAt: Date,
        errorMessage: string
    ): Promise<boolean>;

    markReminderFailed(
        itemId: string,
        expectedAttempt: number,
        errorMessage: string
    ): Promise<boolean>;
    }
