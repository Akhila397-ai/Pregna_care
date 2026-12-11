import z from "zod";
export declare const createMedicalRecordSchema: z.ZodObject<{
    title: z.ZodString;
    category: z.ZodEnum<{
        other: "other";
        consultation: "consultation";
        prescription: "prescription";
        ultrasound: "ultrasound";
        blood_test: "blood_test";
        lab_report: "lab_report";
        scan: "scan";
    }>;
    documentDate: z.ZodString;
    description: z.ZodOptional<z.ZodString>;
}, z.z.core.$strip>;
export declare const medicalRecordQuerySchema: z.ZodObject<{
    page: z.ZodDefault<z.z.ZodCoercedNumber<unknown>>;
    limit: z.ZodDefault<z.z.ZodCoercedNumber<unknown>>;
    category: z.ZodOptional<z.ZodEnum<{
        other: "other";
        consultation: "consultation";
        prescription: "prescription";
        ultrasound: "ultrasound";
        blood_test: "blood_test";
        lab_report: "lab_report";
        scan: "scan";
    }>>;
    startDate: z.ZodOptional<z.ZodString>;
    endDate: z.ZodOptional<z.ZodString>;
    search: z.ZodOptional<z.ZodString>;
    sort: z.ZodDefault<z.ZodEnum<{
        newest: "newest";
        oldest: "oldest";
        upload_newest: "upload_newest";
        upload_oldest: "upload_oldest";
    }>>;
}, z.z.core.$strip>;
export declare const medicalRecordIdParamSchema: z.ZodObject<{
    id: z.ZodString;
}, z.z.core.$strip>;
export declare const medicalRecordPatientParamSchema: z.ZodObject<{
    patientId: z.ZodString;
}, z.z.core.$strip>;
//# sourceMappingURL=medicalRecord.validator.d.ts.map