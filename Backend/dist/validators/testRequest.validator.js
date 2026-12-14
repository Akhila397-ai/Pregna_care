import z from "zod";
import { Types } from "mongoose";
import { TEST_REQUEST_CATEGORIES, TEST_REQUEST_PRIORITIES, TEST_REQUEST_STATUSES, } from "../models/testRequest.model.js";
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
export const testRequestItemSchema = z
    .object({
    testName: z
        .string()
        .trim()
        .min(1, "Test name is required.")
        .max(120, "Test name must be 120 characters or fewer."),
    category: z.enum(TEST_REQUEST_CATEGORIES, {
        message: "Please select a valid test category.",
    }),
    priority: z.enum(TEST_REQUEST_PRIORITIES).default("routine"),
    fastingRequired: z.boolean().default(false),
    instructions: z.string().trim().max(1000).optional(),
    requestedDate: dateField,
    dueDate: dateField.optional(),
    notes: z.string().trim().max(1000).optional(),
})
    .superRefine((value, ctx) => {
    if (value.dueDate && value.dueDate < value.requestedDate) {
        ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "Recommended due date cannot be earlier than requested date.",
            path: ["dueDate"],
        });
    }
});
export const createTestRequestOrderSchema = z
    .object({
    patientId: objectIdField("patient ID"),
    idempotencyKey: z.string().trim().min(1).max(100).optional(),
    items: z
        .array(testRequestItemSchema)
        .min(1, "Please add at least one test or scan to the order.")
        .max(15, "You can order at most 15 tests in a single request batch."),
})
    .superRefine((value, ctx) => {
    const seen = new Set();
    value.items.forEach((item, index) => {
        const key = `${item.testName.trim().toLowerCase()}::${item.requestedDate}`;
        if (seen.has(key)) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: `Duplicate test "${item.testName}" for the same requested date in this order.`,
                path: ["items", index, "testName"],
            });
        }
        seen.add(key);
    });
});
export const testRequestIdParamSchema = z.object({
    requestId: objectIdField("test request ID"),
});
export const cancelTestRequestSchema = z.object({
    cancelReason: z.string().trim().max(500).optional(),
});
export const submitTestRequestReportSchema = z.object({
    reportDate: dateField,
    patientNotes: z.string().trim().max(1000).optional(),
});
export const reviewTestRequestSchema = z
    .object({
    action: z.enum(["mark_reviewed", "request_additional_info"], {
        message: "Please select a valid review action.",
    }),
    clinicalObservations: z.string().trim().max(2000).optional(),
    findings: z.string().trim().max(2000).optional(),
    recommendations: z.string().trim().max(2000).optional(),
    additionalInstructions: z.string().trim().max(1500).optional(),
    additionalInfoMessage: z.string().trim().max(1000).optional(),
    additionalTestsRequired: z.boolean().optional().default(false),
    followUpRecommended: z.boolean().optional().default(false),
    sharedWithPatient: z.boolean().optional().default(true),
})
    .superRefine((value, ctx) => {
    if (value.action === "request_additional_info") {
        const msg = (value.additionalInfoMessage || value.additionalInstructions || "").trim();
        if (msg.length < 3) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: "Please describe what additional information or clarification is required.",
                path: ["additionalInfoMessage"],
            });
        }
        return;
    }
    const hasClinicalEntry = Boolean(value.clinicalObservations?.trim()) ||
        Boolean(value.findings?.trim()) ||
        Boolean(value.recommendations?.trim()) ||
        Boolean(value.additionalInstructions?.trim());
    if (!hasClinicalEntry) {
        ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "Please enter clinical observations, findings, or recommendations before marking as reviewed.",
            path: ["clinicalObservations"],
        });
    }
});
export const testRequestListQuerySchema = z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(20),
    patientId: objectIdField("patient ID").optional(),
    category: z.enum(TEST_REQUEST_CATEGORIES).optional(),
    priority: z.enum(TEST_REQUEST_PRIORITIES).optional(),
    status: z.enum(TEST_REQUEST_STATUSES).optional(),
    sort: z.enum(["newest", "oldest"]).default("newest"),
});
//# sourceMappingURL=testRequest.validator.js.map