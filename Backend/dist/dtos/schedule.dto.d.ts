import { ScheduleCategory, ScheduleSource, RecurrenceFrequency, ReminderDeliveryStatus } from "../models/scheduleItem.model.js";
export interface ScheduleReminderDTO {
    enabled: boolean;
    reminderTime?: string;
}
export interface ScheduleReminderStatusDTO extends ScheduleReminderDTO {
    deliveryStatus?: ReminderDeliveryStatus;
    attempts?: number;
    lastAttemptAt?: string | null;
    nextRetryAt?: string | null;
    sentAt?: string | null;
    lastError?: string | null;
}
export interface ScheduleRecurrenceDTO {
    frequency: RecurrenceFrequency;
    endDate?: string;
}
export interface ScheduleItemDTO {
    id: string;
    title: string;
    category: ScheduleCategory;
    date: string;
    time?: string;
    notes?: string;
    isCompleted: boolean;
    completedAt?: string;
    reminder: ScheduleReminderStatusDTO;
    recurrence: ScheduleRecurrenceDTO;
    source: ScheduleSource;
    createdAt: string;
    updatedAt: string;
}
export interface CreateScheduleItemDTO {
    title: string;
    category: ScheduleCategory;
    date: string;
    time?: string;
    notes?: string;
    reminder?: ScheduleReminderDTO;
    recurrence?: ScheduleRecurrenceDTO;
}
export interface UpdateScheduleItemDTO {
    title?: string;
    category?: ScheduleCategory;
    date?: string;
    time?: string | null;
    notes?: string | null;
    reminder?: ScheduleReminderDTO;
    recurrence?: ScheduleRecurrenceDTO;
}
//# sourceMappingURL=schedule.dto.d.ts.map