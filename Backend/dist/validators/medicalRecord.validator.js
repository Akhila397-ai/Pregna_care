import z from "zod";
import { Types } from "mongoose";
import { MEDICAL_RECORD_CATEGORIES } from "../models/medicalRecord.model.js";
const dateField = z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format.")
    .refine((value) => {
    const parsed = new Date(`${value}T00:00:00.000Z`);
    return (!Number.isNaN(parsed.getTime()) &&
        parsed.toISOString().slice(0, 10) === value);
}, "Please enter a valid date.");
export const createMedicalRecordSchema = z.object({
    title: z
        .string()
        .trim()
        .min(1, "Document title is required.")
        .max(120, "Document title must be 120 characters or fewer."),
    category: z.enum(MEDICAL_RECORD_CATEGORIES, {
        message: "Please select a valid document category.",
    }),
    documentDate: dateField,
    description: z
        .string()
        .trim()
        .max(1000, "Description must be 1000 characters or fewer.")
        .optional(),
});
export const medicalRecordQuerySchema = z
    .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(12),
    category: z.enum(MEDICAL_RECORD_CATEGORIES).optional(),
    startDate: dateField.optional(),
    endDate: dateField.optional(),
    search: z.string().trim().max(100).optional(),
    sort: z
        .enum(["newest", "oldest", "upload_newest", "upload_oldest"])
        .default("newest"),
})
    .refine((value) => !value.startDate || !value.endDate || value.startDate <= value.endDate, {
    message: "Start date cannot be after end date.",
    path: ["startDate"],
});
export const medicalRecordIdParamSchema = z.object({
    id: z
        .string()
        .trim()
        .refine((value) => Types.ObjectId.isValid(value), "Invalid medical record ID."),
});
export const medicalRecordPatientParamSchema = z.object({
    patientId: z
        .string()
        .trim()
        .refine((value) => Types.ObjectId.isValid(value), "Invalid patient ID."),
});
//# sourceMappingURL=medicalRecord.validator.js.map