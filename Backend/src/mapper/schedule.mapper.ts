import { IScheduleItemDocument } from "../models/scheduleItem.model.js";
import { ScheduleItemDTO } from "../dtos/schedule.dto.js";

export const toScheduleItemDTO = (item: IScheduleItemDocument): ScheduleItemDTO => ({
    id: item._id.toString(),
    title: item.title,
    categoty: item.category,
    date: item.date,
    time: item.time,
    notes: item.notes,
    isCompleted: item.isCompleted,
    completedAt: item.completedAt?.toString(),
})