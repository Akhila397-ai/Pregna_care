import z from "zod";
import { SCHEDULE_CATEGORIES } from "../models/scheduleItem.model.js";

const dateField = z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format.")
    .refine((value) => !Number.isNaN(Date.parse(value)), "Please enter valid date")

const timeField = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Time must be in HH:mm format.");

const titleField = z.string().trim().min(1, "Title is required.").max(100, "Title must be 100 characters or fewer.");

const notesField = z.string().trim().max(500, "Notes must be 500 characters or fewer.");

export const dateQuerySchema = z.object({ date: dateField});

export const createScheduleItemSchema = z.object({
    title: titleField,
    category: z.enum(SCHEDULE_CATEGORIES),
    date: dateField,
    time: timeField.optional(),
    notes: notesField.optional()
})

export const updateScheduleItemSchema = z
  .object({
    title: titleField,
    category: z.enum(SCHEDULE_CATEGORIES),
    date: dateField,
    time: timeField.nullable(),
    notes: notesField.nullable(),
  })
  .partial()
  .refine((value) => Object.keys(value).length > 0, "Nothing to update.");