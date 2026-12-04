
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
        reminderTime: item.reminder?.reminderTime
    },

    recurrence: {
        frequency: item.recurrence?.frequency ?? "none",
        endDate: item.recurrence?.endDate
    },

    source: item.source ?? "patient",

    createdAt: item.createdAt.toISOString(),
    updatedAt: item.updatedAt.toISOString()
});
