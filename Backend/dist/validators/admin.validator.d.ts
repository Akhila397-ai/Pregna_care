import { z } from 'zod';
export declare const userIdParamSchema: z.ZodObject<{
    userId: z.ZodString;
}, z.core.$strip>;
export declare const doctorIdParamSchema: z.ZodObject<{
    doctorId: z.ZodString;
}, z.core.$strip>;
export declare const getDoctorDocumentParamSchema: z.ZodObject<{
    doctorId: z.ZodString;
    documentType: z.ZodEnum<{
        degreeCertificate: "degreeCertificate";
        registrationCertificate: "registrationCertificate";
        governmentId: "governmentId";
    }>;
}, z.core.$strip>;
export declare const paginationQuerySchema: z.ZodObject<{
    page: z.ZodDefault<z.ZodOptional<z.ZodCoercedNumber<unknown>>>;
    limit: z.ZodDefault<z.ZodOptional<z.ZodCoercedNumber<unknown>>>;
    search: z.ZodOptional<z.ZodString>;
    filter: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export declare const rejectDoctorSchema: z.ZodObject<{
    rejectionReason: z.ZodString;
}, z.core.$strip>;
export declare const verifyDoctorSchema: z.ZodObject<{
    action: z.ZodEnum<{
        under_review: "under_review";
        more_documents_required: "more_documents_required";
        approve: "approve";
        reject: "reject";
    }>;
    remarks: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export declare const adminTestRequestQuerySchema: z.ZodObject<{
    page: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
    limit: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
    search: z.ZodOptional<z.ZodString>;
    status: z.ZodOptional<z.ZodEnum<{
        REQUESTED: "REQUESTED";
        CANCELLED: "CANCELLED";
        AWAITING_REPORT: "AWAITING_REPORT";
        REPORT_SUBMITTED: "REPORT_SUBMITTED";
        ADDITIONAL_INFO_REQUIRED: "ADDITIONAL_INFO_REQUIRED";
        REVIEWED: "REVIEWED";
    }>>;
    reportStatus: z.ZodOptional<z.ZodEnum<{
        reviewed: "reviewed";
        additional_info_required: "additional_info_required";
        uploaded: "uploaded";
        not_uploaded: "not_uploaded";
        awaiting_review: "awaiting_review";
    }>>;
    sort: z.ZodDefault<z.ZodEnum<{
        newest: "newest";
        oldest: "oldest";
    }>>;
}, z.core.$strip>;
export declare const adminTestRequestIdParamSchema: z.ZodObject<{
    requestId: z.ZodString;
}, z.core.$strip>;
export declare const adminTestRequestReportParamSchema: z.ZodObject<{
    requestId: z.ZodString;
    recordId: z.ZodString;
}, z.core.$strip>;
export declare const adminPlanIdParamSchema: z.ZodObject<{
    planId: z.ZodString;
}, z.core.$strip>;
export declare const createSubscriptionPlanSchema: z.ZodObject<{
    name: z.ZodString;
    description: z.ZodOptional<z.ZodString>;
    price: z.ZodCoercedNumber<unknown>;
    currency: z.ZodDefault<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>>;
    durationDays: z.ZodCoercedNumber<unknown>;
    features: z.ZodDefault<z.ZodArray<z.ZodString>>;
    isActive: z.ZodDefault<z.ZodOptional<z.ZodBoolean>>;
}, z.core.$strip>;
export declare const updateSubscriptionPlanSchema: z.ZodObject<{
    name: z.ZodOptional<z.ZodString>;
    description: z.ZodOptional<z.ZodOptional<z.ZodString>>;
    price: z.ZodOptional<z.ZodCoercedNumber<unknown>>;
    currency: z.ZodOptional<z.ZodDefault<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>>>;
    durationDays: z.ZodOptional<z.ZodCoercedNumber<unknown>>;
    features: z.ZodOptional<z.ZodDefault<z.ZodArray<z.ZodString>>>;
    isActive: z.ZodOptional<z.ZodDefault<z.ZodOptional<z.ZodBoolean>>>;
}, z.core.$strip>;
export declare const adminSubscriptionsQuerySchema: z.ZodObject<{
    page: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
    limit: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
    search: z.ZodOptional<z.ZodString>;
    status: z.ZodOptional<z.ZodEnum<{
        pending: "pending";
        active: "active";
        expired: "expired";
        cancelled: "cancelled";
    }>>;
    sort: z.ZodDefault<z.ZodEnum<{
        newest: "newest";
        oldest: "oldest";
    }>>;
}, z.core.$strip>;
export declare const adminUserGrowthQuerySchema: z.ZodObject<{
    period: z.ZodDefault<z.ZodEnum<{
        weekly: "weekly";
        monthly: "monthly";
        yearly: "yearly";
    }>>;
}, z.core.$strip>;
//# sourceMappingURL=admin.validator.d.ts.map