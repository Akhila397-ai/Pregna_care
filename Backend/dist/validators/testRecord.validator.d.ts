import z from "zod";
export declare const createTestRecordSchema: z.ZodObject<{
    patientId: z.ZodString;
    appointmentId: z.ZodOptional<z.ZodString>;
    testName: z.ZodString;
    testType: z.ZodEnum<{
        other: "other";
        blood_test: "blood_test";
        urine_test: "urine_test";
        ultrasound_scan: "ultrasound_scan";
        nt_scan: "nt_scan";
        anomaly_scan: "anomaly_scan";
        growth_scan: "growth_scan";
        gtt: "gtt";
        genetic_screening: "genetic_screening";
        thyroid_test: "thyroid_test";
    }>;
    testDate: z.ZodString;
    testTime: z.ZodOptional<z.ZodString>;
    hospitalName: z.ZodString;
    description: z.ZodOptional<z.ZodString>;
    instructions: z.ZodOptional<z.ZodString>;
    resultsSummary: z.ZodOptional<z.ZodString>;
    status: z.ZodOptional<z.ZodEnum<{
        cancelled: "cancelled";
        scheduled: "scheduled";
        completed: "completed";
        results_available: "results_available";
    }>>;
    reminder: z.ZodOptional<z.ZodObject<{
        enabled: z.ZodBoolean;
        reminderTime: z.ZodOptional<z.ZodString>;
    }, z.z.core.$strip>>;
    notes: z.ZodOptional<z.ZodString>;
}, z.z.core.$strip>;
export declare const updateTestRecordSchema: z.ZodObject<{
    testName: z.ZodOptional<z.ZodString>;
    testType: z.ZodOptional<z.ZodEnum<{
        other: "other";
        blood_test: "blood_test";
        urine_test: "urine_test";
        ultrasound_scan: "ultrasound_scan";
        nt_scan: "nt_scan";
        anomaly_scan: "anomaly_scan";
        growth_scan: "growth_scan";
        gtt: "gtt";
        genetic_screening: "genetic_screening";
        thyroid_test: "thyroid_test";
    }>>;
    testDate: z.ZodOptional<z.ZodString>;
    testTime: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    hospitalName: z.ZodOptional<z.ZodString>;
    description: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    instructions: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    resultsSummary: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    status: z.ZodOptional<z.ZodEnum<{
        cancelled: "cancelled";
        scheduled: "scheduled";
        completed: "completed";
        results_available: "results_available";
    }>>;
    reminder: z.ZodOptional<z.ZodObject<{
        enabled: z.ZodBoolean;
        reminderTime: z.ZodOptional<z.ZodString>;
    }, z.z.core.$strip>>;
    notes: z.ZodOptional<z.ZodNullable<z.ZodString>>;
}, z.z.core.$strip>;
export declare const updateTestStatusSchema: z.ZodObject<{
    status: z.ZodEnum<{
        cancelled: "cancelled";
        scheduled: "scheduled";
        completed: "completed";
        results_available: "results_available";
    }>;
    resultsSummary: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    notes: z.ZodOptional<z.ZodNullable<z.ZodString>>;
}, z.z.core.$strip>;
export declare const testIdParamSchema: z.ZodObject<{
    testId: z.ZodString;
}, z.z.core.$strip>;
export declare const testListQuerySchema: z.ZodObject<{
    page: z.ZodDefault<z.z.ZodCoercedNumber<unknown>>;
    limit: z.ZodDefault<z.z.ZodCoercedNumber<unknown>>;
    patientId: z.ZodOptional<z.ZodString>;
    testType: z.ZodOptional<z.ZodEnum<{
        other: "other";
        blood_test: "blood_test";
        urine_test: "urine_test";
        ultrasound_scan: "ultrasound_scan";
        nt_scan: "nt_scan";
        anomaly_scan: "anomaly_scan";
        growth_scan: "growth_scan";
        gtt: "gtt";
        genetic_screening: "genetic_screening";
        thyroid_test: "thyroid_test";
    }>>;
    status: z.ZodOptional<z.ZodEnum<{
        cancelled: "cancelled";
        scheduled: "scheduled";
        completed: "completed";
        results_available: "results_available";
    }>>;
    startDate: z.ZodOptional<z.ZodString>;
    endDate: z.ZodOptional<z.ZodString>;
    bucket: z.ZodDefault<z.ZodEnum<{
        completed: "completed";
        upcoming: "upcoming";
        all: "all";
    }>>;
    sort: z.ZodDefault<z.ZodEnum<{
        newest: "newest";
        oldest: "oldest";
    }>>;
}, z.z.core.$strip>;
//# sourceMappingURL=testRecord.validator.d.ts.map