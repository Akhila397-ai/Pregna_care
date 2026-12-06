
import { IScheduleItemDocument } from "../models/scheduleItem.model.js";
import { ScheduleItemDTO } from "../dtos/schedule.dto.js";

export const toScheduleItemDTO = (
    item: IScheduleItemDocument
): ScheduleItemDTO => ({
    id: item._id.toString(),

    title: item.title,
    category: item.category,
    date: item.date,

    time: item.time,
    notes: item.notes,

    isCompleted: item.isCompleted,
    completedAt: item.completedAt?.toISOString(),

    reminder: {
        enabled: item.reminder?.enabled ?? false,
        reminderTime: item.reminder?.reminderTime,
        deliveryStatus: item.reminder?.deliveryStatus ?? "pending",
        attempts: item.reminder?.attempts ?? 0,
        lastAttemptAt: item.reminder?.lastAttemptAt
            ? item.reminder.lastAttemptAt.toISOString()
            : null,
        nextRetryAt: item.reminder?.nextRetryAt
            ? item.reminder.nextRetryAt.toISOString()
            : null,
        sentAt: item.reminder?.sentAt
            ? item.reminder.sentAt.toISOString()
            : null,
        lastError: item.reminder?.lastError ?? null
    },

    recurrence: {
        frequency: item.recurrence?.frequency ?? "none",
        endDate: item.recurrence?.endDate
    },

    source: item.source ?? "patient",

    createdAt: item.createdAt.toISOString(),
    updatedAt: item.updatedAt.toISOString()
});
