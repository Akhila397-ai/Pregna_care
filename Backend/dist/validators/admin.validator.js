import { z } from 'zod';
import { TEST_REQUEST_STATUSES } from '../models/testRequest.model.js';
export const userIdParamSchema = z.object({
    userId: z
        .string()
        .min(1, 'User ID is required.')
        .regex(/^[0-9a-fA-F]{24}$/, 'Invalid user ID format.'),
});
export const doctorIdParamSchema = z.object({
    doctorId: z
        .string()
        .min(1, 'Doctor ID is required.')
        .regex(/^[0-9a-fA-F]{24}$/, 'Invalid doctor ID format.'),
});
export const getDoctorDocumentParamSchema = z.object({
    doctorId: z
        .string()
        .min(1, 'Doctor ID is required.')
        .regex(/^[0-9a-fA-F]{24}$/, 'Invalid doctor ID format.'),
    documentType: z.enum([
        'degreeCertificate',
        'registrationCertificate',
        'governmentId',
    ], {
        message: 'Invalid document type requested.',
    }),
});
export const paginationQuerySchema = z.object({
    page: z.coerce.number().min(1, 'Page must be at least 1.').optional().default(1),
    limit: z.coerce.number().min(1, 'Limit must be at least 1.').max(100, 'Limit cannot exceed 100.').optional().default(10),
    search: z.string().trim().optional(),
    filter: z.string().trim().optional(),
});
export const rejectDoctorSchema = z.object({
    rejectionReason: z
        .string({ message: 'Rejection reason is required.' })
        .trim()
        .min(3, 'Rejection reason must be at least 3 characters.')
        .max(1000, 'Rejection reason cannot exceed 1000 characters.'),
});
export const verifyDoctorSchema = z
    .object({
    action: z.enum(['approve', 'reject', 'more_documents_required', 'under_review'], {
        message: 'Invalid doctor verification action.',
    }),
    remarks: z.string().trim().max(1000, 'Remarks cannot exceed 1000 characters.').optional(),
})
    .superRefine((data, ctx) => {
    if ((data.action === 'reject' || data.action === 'more_documents_required') &&
        (!data.remarks || data.remarks.trim().length < 3)) {
        ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['remarks'],
            message: data.action === 'reject'
                ? 'Rejection reason must be at least 3 characters.'
                : 'Please specify the required documents (at least 3 characters).',
        });
    }
});
export const adminTestRequestQuerySchema = z.object({
    page: z.coerce.number().int().min(1, 'Page must be at least 1.').default(1),
    limit: z.coerce.number().int().min(1).max(50, 'Limit cannot exceed 50.').default(10),
    search: z.string().trim().max(100).optional(),
    status: z.enum(TEST_REQUEST_STATUSES).optional(),
    reportStatus: z
        .enum([
        'uploaded',
        'not_uploaded',
        'awaiting_review',
        'reviewed',
        'additional_info_required',
    ])
        .optional(),
    sort: z.enum(['newest', 'oldest']).default('newest'),
});
export const adminTestRequestIdParamSchema = z.object({
    requestId: z
        .string()
        .min(1, 'Test request ID is required.')
        .regex(/^[0-9a-fA-F]{24}$/, 'Invalid test request ID format.'),
});
export const adminTestRequestReportParamSchema = z.object({
    requestId: z
        .string()
        .min(1, 'Test request ID is required.')
        .regex(/^[0-9a-fA-F]{24}$/, 'Invalid test request ID format.'),
    recordId: z
        .string()
        .min(1, 'Report record ID is required.')
        .regex(/^[0-9a-fA-F]{24}$/, 'Invalid report record ID format.'),
});
export const adminPlanIdParamSchema = z.object({
    planId: z
        .string()
        .min(1, 'Plan ID is required.')
        .regex(/^[0-9a-fA-F]{24}$/, 'Invalid plan ID format.'),
});
export const createSubscriptionPlanSchema = z.object({
    name: z
        .string({ message: 'Plan name is required.' })
        .trim()
        .min(2, 'Plan name must be at least 2 characters.')
        .max(80, 'Plan name cannot exceed 80 characters.'),
    description: z.string().trim().max(500).optional(),
    price: z.coerce
        .number({ message: 'Price must be a valid number.' })
        .min(0, 'Price cannot be negative.'),
    currency: z
        .string()
        .trim()
        .length(3, 'Currency must be a 3-letter ISO code (e.g., INR).')
        .transform((v) => v.toUpperCase())
        .default('INR'),
    durationDays: z.coerce
        .number({ message: 'Duration must be a valid number of days.' })
        .int('Duration must be a whole number of days.')
        .min(1, 'Duration must be at least 1 day.')
        .max(3650, 'Duration cannot exceed 3650 days.'),
    features: z
        .array(z.string().trim().min(1).max(120))
        .max(20, 'Maximum 20 features allowed.')
        .default([]),
    isActive: z.boolean().optional().default(true),
});
export const updateSubscriptionPlanSchema = createSubscriptionPlanSchema
    .partial()
    .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided to update the plan.',
});
export const adminSubscriptionsQuerySchema = z.object({
    page: z.coerce.number().int().min(1, 'Page must be at least 1.').default(1),
    limit: z.coerce.number().int().min(1).max(50, 'Limit cannot exceed 50.').default(10),
    search: z.string().trim().max(100).optional(),
    status: z.enum(['pending', 'active', 'expired', 'cancelled']).optional(),
    sort: z.enum(['newest', 'oldest']).default('newest'),
});
export const adminUserGrowthQuerySchema = z.object({
    period: z.enum(['weekly', 'monthly', 'yearly']).default('monthly'),
});
//# sourceMappingURL=admin.validator.js.map