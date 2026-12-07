import z from "zod";
import { Types } from "mongoose";
import { SYMPTOM_CATEGORIES, SYMPTOM_SEVERITIES, } from "../models/symptom.model.js";
const dateField = z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format.")
    .refine((value) => {
    const parsed = new Date(`${value}T00:00:00.000Z`);
    return (!Number.isNaN(parsed.getTime()) &&
        parsed.toISOString().slice(0, 10) === value);
}, "Please enter a valid date.");
const timeField = z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Time must be in HH:mm format.");
const symptomNameField = z
    .string()
    .trim()
    .min(1, "Symptom name is required.")
    .max(100, "Symptom name must be 100 characters or fewer.");
const notesField = z
    .string()
    .trim()
    .max(1000, "Notes must be 1000 characters or fewer.");
export const createSymptomSchema = z.object({
    symptomName: symptomNameField,
    category: z.enum(SYMPTOM_CATEGORIES, {
        message: "Please select a valid symptom category.",
    }),
    severity: z.enum(SYMPTOM_SEVERITIES, {
        message: "Please select a valid severity level.",
    }),
    date: dateField,
    time: timeField,
    notes: notesField.optional(),
});
export const updateSymptomSchema = z
    .object({
    symptomName: symptomNameField,
    category: z.enum(SYMPTOM_CATEGORIES, {
        message: "Please select a valid symptom category.",
    }),
    severity: z.enum(SYMPTOM_SEVERITIES, {
        message: "Please select a valid severity level.",
    }),
    date: dateField,
    time: timeField,
    notes: notesField.nullable(),
})
    .partial()
    .refine((value) => Object.keys(value).length > 0, "Nothing to update.");
export const symptomIdParamSchema = z.object({
    id: z
        .string()
        .trim()
        .refine((value) => Types.ObjectId.isValid(value), "Invalid symptom ID."),
});
export const symptomListQuerySchema = z
    .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(10),
    startDate: dateField.optional(),
    endDate: dateField.optional(),
    category: z.enum(SYMPTOM_CATEGORIES).optional(),
    severity: z.enum(SYMPTOM_SEVERITIES).optional(),
    sort: z.enum(["newest", "oldest"]).default("newest"),
})
    .refine((value) => !value.startDate || !value.endDate || value.startDate <= value.endDate, {
    message: "Start date cannot be after end date.",
    path: ["startDate"],
});
export const symptomAnalyticsQuerySchema = z
    .object({
    startDate: dateField.optional(),
    endDate: dateField.optional(),
})
    .refine((value) => !value.startDate || !value.endDate || value.startDate <= value.endDate, {
    message: "Start date cannot be after end date.",
    path: ["startDate"],
});
//# sourceMappingURL=symptom.validator.js.map