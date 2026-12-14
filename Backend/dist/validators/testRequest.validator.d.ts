import z from "zod";
export declare const testRequestItemSchema: z.ZodObject<{
    testName: z.ZodString;
    category: z.ZodEnum<{
        other: "other";
        blood_test: "blood_test";
        urine_test: "urine_test";
        ultrasound_scan: "ultrasound_scan";
    }>;
    priority: z.ZodDefault<z.ZodEnum<{
        urgent: "urgent";
        routine: "routine";
    }>>;
    fastingRequired: z.ZodDefault<z.ZodBoolean>;
    instructions: z.ZodOptional<z.ZodString>;
    requestedDate: z.ZodString;
    dueDate: z.ZodOptional<z.ZodString>;
    notes: z.ZodOptional<z.ZodString>;
}, z.z.core.$strip>;
export declare const createTestRequestOrderSchema: z.ZodObject<{
    patientId: z.ZodString;
    idempotencyKey: z.ZodOptional<z.ZodString>;
    items: z.ZodArray<z.ZodObject<{
        testName: z.ZodString;
        category: z.ZodEnum<{
            other: "other";
            blood_test: "blood_test";
            urine_test: "urine_test";
            ultrasound_scan: "ultrasound_scan";
        }>;
        priority: z.ZodDefault<z.ZodEnum<{
            urgent: "urgent";
            routine: "routine";
        }>>;
        fastingRequired: z.ZodDefault<z.ZodBoolean>;
        instructions: z.ZodOptional<z.ZodString>;
        requestedDate: z.ZodString;
        dueDate: z.ZodOptional<z.ZodString>;
        notes: z.ZodOptional<z.ZodString>;
    }, z.z.core.$strip>>;
}, z.z.core.$strip>;
export declare const testRequestIdParamSchema: z.ZodObject<{
    requestId: z.ZodString;
}, z.z.core.$strip>;
export declare const cancelTestRequestSchema: z.ZodObject<{
    cancelReason: z.ZodOptional<z.ZodString>;
}, z.z.core.$strip>;
export declare const submitTestRequestReportSchema: z.ZodObject<{
    reportDate: z.ZodString;
    patientNotes: z.ZodOptional<z.ZodString>;
}, z.z.core.$strip>;
export declare const reviewTestRequestSchema: z.ZodObject<{
    action: z.ZodEnum<{
        mark_reviewed: "mark_reviewed";
        request_additional_info: "request_additional_info";
    }>;
    clinicalObservations: z.ZodOptional<z.ZodString>;
    findings: z.ZodOptional<z.ZodString>;
    recommendations: z.ZodOptional<z.ZodString>;
    additionalInstructions: z.ZodOptional<z.ZodString>;
    additionalInfoMessage: z.ZodOptional<z.ZodString>;
    additionalTestsRequired: z.ZodDefault<z.ZodOptional<z.ZodBoolean>>;
    followUpRecommended: z.ZodDefault<z.ZodOptional<z.ZodBoolean>>;
    sharedWithPatient: z.ZodDefault<z.ZodOptional<z.ZodBoolean>>;
}, z.z.core.$strip>;
export declare const testRequestListQuerySchema: z.ZodObject<{
    page: z.ZodDefault<z.z.ZodCoercedNumber<unknown>>;
    limit: z.ZodDefault<z.z.ZodCoercedNumber<unknown>>;
    patientId: z.ZodOptional<z.ZodString>;
    category: z.ZodOptional<z.ZodEnum<{
        other: "other";
        blood_test: "blood_test";
        urine_test: "urine_test";
        ultrasound_scan: "ultrasound_scan";
    }>>;
    priority: z.ZodOptional<z.ZodEnum<{
        urgent: "urgent";
        routine: "routine";
    }>>;
    status: z.ZodOptional<z.ZodEnum<{
        REQUESTED: "REQUESTED";
        CANCELLED: "CANCELLED";
        AWAITING_REPORT: "AWAITING_REPORT";
        REPORT_SUBMITTED: "REPORT_SUBMITTED";
        ADDITIONAL_INFO_REQUIRED: "ADDITIONAL_INFO_REQUIRED";
        REVIEWED: "REVIEWED";
    }>>;
    sort: z.ZodDefault<z.ZodEnum<{
        newest: "newest";
        oldest: "oldest";
    }>>;
}, z.z.core.$strip>;
//# sourceMappingURL=testRequest.validator.d.ts.map