import { ScheduleCategory } from "../models/scheduleItem.model.js";

export interface ScheduleItemDTO {
    id: string;
    title: string;
    categoty: ScheduleCategory;
    date: string;
    time?: string;
    notes?: string;
    isCompleted: boolean;
    completedAt?: string;
}

export interface CreateScheduleItemDTO {
    title: string;
    category: ScheduleCategory;
    date: string;
    time?: string;
    notes?: string;
}

export interface UpdateScheduleItemDTO {
    title?: string;
    category?: ScheduleCategory;
    date?: string;
    time?: string | null;
    notes?: string | null;

}