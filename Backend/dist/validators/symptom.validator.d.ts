import z from "zod";
export declare const createSymptomSchema: z.ZodObject<{
    symptomName: z.ZodString;
    category: z.ZodEnum<{
        other: "other";
        digestive: "digestive";
        physical: "physical";
        emotional: "emotional";
        pregnancy_related: "pregnancy_related";
    }>;
    severity: z.ZodEnum<{
        mild: "mild";
        moderate: "moderate";
        severe: "severe";
        very_severe: "very_severe";
    }>;
    date: z.ZodString;
    time: z.ZodString;
    notes: z.ZodOptional<z.ZodString>;
}, z.z.core.$strip>;
export declare const updateSymptomSchema: z.ZodObject<{
    symptomName: z.ZodOptional<z.ZodString>;
    category: z.ZodOptional<z.ZodEnum<{
        other: "other";
        digestive: "digestive";
        physical: "physical";
        emotional: "emotional";
        pregnancy_related: "pregnancy_related";
    }>>;
    severity: z.ZodOptional<z.ZodEnum<{
        mild: "mild";
        moderate: "moderate";
        severe: "severe";
        very_severe: "very_severe";
    }>>;
    date: z.ZodOptional<z.ZodString>;
    time: z.ZodOptional<z.ZodString>;
    notes: z.ZodOptional<z.ZodNullable<z.ZodString>>;
}, z.z.core.$strip>;
export declare const symptomIdParamSchema: z.ZodObject<{
    id: z.ZodString;
}, z.z.core.$strip>;
export declare const symptomListQuerySchema: z.ZodObject<{
    page: z.ZodDefault<z.z.ZodCoercedNumber<unknown>>;
    limit: z.ZodDefault<z.z.ZodCoercedNumber<unknown>>;
    startDate: z.ZodOptional<z.ZodString>;
    endDate: z.ZodOptional<z.ZodString>;
    category: z.ZodOptional<z.ZodEnum<{
        other: "other";
        digestive: "digestive";
        physical: "physical";
        emotional: "emotional";
        pregnancy_related: "pregnancy_related";
    }>>;
    severity: z.ZodOptional<z.ZodEnum<{
        mild: "mild";
        moderate: "moderate";
        severe: "severe";
        very_severe: "very_severe";
    }>>;
    sort: z.ZodDefault<z.ZodEnum<{
        newest: "newest";
        oldest: "oldest";
    }>>;
}, z.z.core.$strip>;
export declare const symptomAnalyticsQuerySchema: z.ZodObject<{
    startDate: z.ZodOptional<z.ZodString>;
    endDate: z.ZodOptional<z.ZodString>;
}, z.z.core.$strip>;
//# sourceMappingURL=symptom.validator.d.ts.map