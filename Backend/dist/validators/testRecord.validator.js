import z from "zod";
import { Types } from "mongoose";
import { TEST_STATUSES, TEST_TYPES } from "../models/testRecord.model.js";
const objectIdField = (label) => z
    .string()
    .trim()
    .refine((value) => Types.ObjectId.isValid(value), `Invalid ${label}.`);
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
const reminderSchema = z
    .object({
    enabled: z.boolean(),
    reminderTime: timeField.optional(),
})
    .superRefine((value, ctx) => {
    if (value.enabled && !value.reminderTime) {
        ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "Reminder time is required when reminders are enabled.",
            path: ["reminderTime"],
        });
    }
});
export const createTestRecordSchema = z.object({
    patientId: objectIdField("patient ID"),
    appointmentId: objectIdField("appointment ID").optional(),
    testName: z
        .string()
        .trim()
        .min(1, "Test name is required.")
        .max(120, "Test name must be 120 characters or fewer."),
    testType: z.enum(TEST_TYPES, {
        message: "Please select a valid test type.",
    }),
    testDate: dateField,
    testTime: timeField.optional(),
    hospitalName: z
        .string()
        .trim()
        .min(1, "Hospital or laboratory name is required.")
        .max(160, "Hospital or laboratory name must be 160 characters or fewer."),
    description: z.string().trim().max(1000).optional(),
    instructions: z.string().trim().max(1000).optional(),
    resultsSummary: z.string().trim().max(2000).optional(),
    status: z.enum(TEST_STATUSES).optional(),
    reminder: reminderSchema.optional(),
    notes: z.string().trim().max(1000).optional(),
});
export const updateTestRecordSchema = z
    .object({
    testName: z.string().trim().min(1).max(120),
    testType: z.enum(TEST_TYPES),
    testDate: dateField,
    testTime: timeField.nullable(),
    hospitalName: z.string().trim().min(1).max(160),
    description: z.string().trim().max(1000).nullable(),
    instructions: z.string().trim().max(1000).nullable(),
    resultsSummary: z.string().trim().max(2000).nullable(),
    status: z.enum(TEST_STATUSES),
    reminder: reminderSchema,
    notes: z.string().trim().max(1000).nullable(),
})
    .partial()
    .refine((value) => Object.keys(value).length > 0, "Nothing to update.");
export const updateTestStatusSchema = z.object({
    status: z.enum(TEST_STATUSES, {
        message: "Please select a valid test status.",
    }),
    resultsSummary: z.string().trim().max(2000).nullable().optional(),
    notes: z.string().trim().max(1000).nullable().optional(),
});
export const testIdParamSchema = z.object({
    testId: objectIdField("test ID"),
});
export const testListQuerySchema = z
    .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(12),
    patientId: objectIdField("patient ID").optional(),
    testType: z.enum(TEST_TYPES).optional(),
    status: z.enum(TEST_STATUSES).optional(),
    startDate: dateField.optional(),
    endDate: dateField.optional(),
    bucket: z.enum(["upcoming", "completed", "all"]).default("all"),
    sort: z.enum(["newest", "oldest"]).default("newest"),
})
    .refine((value) => !value.startDate || !value.endDate || value.startDate <= value.endDate, {
    message: "Start date cannot be after end date.",
    path: ["startDate"],
});
//# sourceMappingURL=testRecord.validator.js.map