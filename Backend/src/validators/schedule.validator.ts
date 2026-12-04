
import z from "zod";
import { SCHEDULE_CATEGORIES } from "../models/scheduleItem.model.js";

const dateField = z
    .string()
    .regex(
        /^\d{4}-\d{2}-\d{2}$/,
        "Date must be in YYYY-MM-DD format."
    )
    .refine(
        (value) => {
            const date = new Date(`${value}T00:00:00.000Z`);

            return (
                !Number.isNaN(date.getTime()) &&
                date.toISOString().slice(0, 10) === value
            );
        },
        "Please enter a valid date."
    );

const timeField = z
    .string()
    .regex(
        /^([01]\d|2[0-3]):[0-5]\d$/,
        "Time must be in HH:mm format."
    );

const titleField = z
    .string()
    .trim()
    .min(1, "Title is required.")
    .max(100, "Title must be 100 characters or fewer.");

const notesField = z
    .string()
    .trim()
    .max(500, "Notes must be 500 characters or fewer.");

const reminderSchema = z.object({
    enabled: z.boolean(),
    reminderTime: timeField.optional()
}).superRefine((value, ctx) => {
    if (value.enabled && !value.reminderTime) {
        ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "Reminder time is required when reminders are enabled.",
            path: ["reminderTime"]
        });
    }
});

const recurrenceSchema = z.object({
    frequency: z.enum(["none", "daily", "weekly"]),
    endDate: dateField.optional()
}).superRefine((value, ctx) => {
    if (value.endDate && value.frequency === "none") {
        ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "An end date requires a recurring frequency.",
            path: ["endDate"]
        });
    }
});

export const dateQuerySchema = z.object({
    date: dateField
});


export const dateRangeQuerySchema = z.object({
    startDate: dateField,
    endDate: dateField
}).refine(
    (value) => value.startDate <= value.endDate,
    {
        message: "Start date cannot be after end date.",
        path: ["startDate"]
    }
);


export const createScheduleItemSchema = z.object({
    title: titleField,
    category: z.enum(SCHEDULE_CATEGORIES),
    date: dateField,
    time: timeField.optional(),
    notes: notesField.optional(),
    reminder: reminderSchema.optional(),
    recurrence: recurrenceSchema.optional()
});

export const updateScheduleItemSchema = z
    .object({
        title: titleField,
        category: z.enum(SCHEDULE_CATEGORIES),
        date: dateField,
        time: timeField.nullable(),
        notes: notesField.nullable(),
        reminder: reminderSchema,
        recurrence: recurrenceSchema
    })
    .partial()
    .refine(
        (value) => Object.keys(value).length > 0,
        "Nothing to update."
    );
