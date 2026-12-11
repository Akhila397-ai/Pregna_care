import z from "zod";
import { Types } from "mongoose";
import { CARE_VISIBILITIES } from "../models/consultationNote.model.js";
import { PRESCRIPTION_STATUSES } from "../models/prescription.model.js";
import { FOLLOW_UP_STATUSES } from "../models/followUpRecommendation.model.js";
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
const medicationItemSchema = z.object({
    medicationName: z
        .string()
        .trim()
        .min(1, "Medication name is required.")
        .max(160),
    dosage: z.string().trim().min(1, "Dosage is required.").max(120),
    frequency: z.string().trim().min(1, "Frequency is required.").max(120),
    duration: z.string().trim().min(1, "Duration is required.").max(120),
    instructions: z.string().trim().max(500).optional(),
});
export const createConsultationNoteSchema = z.object({
    patientId: objectIdField("patient ID"),
    appointmentId: objectIdField("appointment ID").optional(),
    consultationDate: dateField,
    summary: z
        .string()
        .trim()
        .min(1, "Consultation summary is required.")
        .max(2500),
    symptomsOrConcerns: z.string().trim().max(1500).optional(),
    diagnosis: z.string().trim().max(1500).optional(),
    treatmentPlan: z.string().trim().max(2000).optional(),
    recommendations: z.string().trim().max(2000).optional(),
    patientInstructions: z.string().trim().max(2000).optional(),
    privateNotes: z.string().trim().max(3000).optional(),
    visibility: z.enum(CARE_VISIBILITIES).optional(),
});
export const updateConsultationNoteSchema = z
    .object({
    appointmentId: objectIdField("appointment ID").nullable(),
    consultationDate: dateField,
    summary: z.string().trim().min(1).max(2500),
    symptomsOrConcerns: z.string().trim().max(1500).nullable(),
    diagnosis: z.string().trim().max(1500).nullable(),
    treatmentPlan: z.string().trim().max(2000).nullable(),
    recommendations: z.string().trim().max(2000).nullable(),
    patientInstructions: z.string().trim().max(2000).nullable(),
    privateNotes: z.string().trim().max(3000).nullable(),
    visibility: z.enum(CARE_VISIBILITIES),
})
    .partial()
    .refine((val) => Object.keys(val).length > 0, "Nothing to update.");
export const createPrescriptionSchema = z
    .object({
    patientId: objectIdField("patient ID"),
    appointmentId: objectIdField("appointment ID").optional(),
    consultationNoteId: objectIdField("consultation note ID").optional(),
    prescriptionDate: dateField,
    medications: z
        .array(medicationItemSchema)
        .min(1, "At least one medication is required.")
        .max(25, "A maximum of 25 medications is allowed."),
    generalInstructions: z.string().trim().max(2000).optional(),
    status: z.enum(PRESCRIPTION_STATUSES).optional(),
    visibility: z.enum(CARE_VISIBILITIES).optional(),
})
    .superRefine((value, ctx) => {
    if (value.status === "draft" &&
        value.visibility === "shared_with_patient") {
        ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "Draft prescriptions cannot be shared with patients.",
            path: ["visibility"],
        });
    }
});
export const updatePrescriptionSchema = z
    .object({
    appointmentId: objectIdField("appointment ID").nullable(),
    consultationNoteId: objectIdField("consultation note ID").nullable(),
    prescriptionDate: dateField,
    medications: z.array(medicationItemSchema).min(1).max(25),
    generalInstructions: z.string().trim().max(2000).nullable(),
    status: z.enum(PRESCRIPTION_STATUSES),
    visibility: z.enum(CARE_VISIBILITIES),
})
    .partial()
    .refine((val) => Object.keys(val).length > 0, "Nothing to update.");
export const createFollowUpSchema = z.object({
    patientId: objectIdField("patient ID"),
    appointmentId: objectIdField("appointment ID").optional(),
    testRecordId: objectIdField("test record ID").optional(),
    consultationNoteId: objectIdField("consultation note ID").optional(),
    title: z
        .string()
        .trim()
        .min(1, "Recommendation title is required.")
        .max(160),
    description: z.string().trim().max(1500).optional(),
    recommendedDate: dateField.optional(),
    timeframe: z.string().trim().max(120).optional(),
    status: z.enum(FOLLOW_UP_STATUSES).optional(),
    visibility: z.enum(CARE_VISIBILITIES).optional(),
    reminder: reminderSchema.optional(),
});
export const updateFollowUpSchema = z
    .object({
    appointmentId: objectIdField("appointment ID").nullable(),
    testRecordId: objectIdField("test record ID").nullable(),
    consultationNoteId: objectIdField("consultation note ID").nullable(),
    title: z.string().trim().min(1).max(160),
    description: z.string().trim().max(1500).nullable(),
    recommendedDate: dateField.nullable(),
    timeframe: z.string().trim().max(120).nullable(),
    status: z.enum(FOLLOW_UP_STATUSES),
    visibility: z.enum(CARE_VISIBILITIES),
    reminder: reminderSchema,
})
    .partial()
    .refine((val) => Object.keys(val).length > 0, "Nothing to update.");
export const consultationIdParamSchema = z.object({
    consultationId: objectIdField("consultation ID"),
});
export const prescriptionIdParamSchema = z.object({
    prescriptionId: objectIdField("prescription ID"),
});
export const followUpIdParamSchema = z.object({
    followUpId: objectIdField("follow-up ID"),
});
//# sourceMappingURL=care.validator.js.map