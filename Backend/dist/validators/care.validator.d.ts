import z from "zod";
export declare const createConsultationNoteSchema: z.ZodObject<{
    patientId: z.ZodString;
    appointmentId: z.ZodOptional<z.ZodString>;
    consultationDate: z.ZodString;
    summary: z.ZodString;
    symptomsOrConcerns: z.ZodOptional<z.ZodString>;
    diagnosis: z.ZodOptional<z.ZodString>;
    treatmentPlan: z.ZodOptional<z.ZodString>;
    recommendations: z.ZodOptional<z.ZodString>;
    patientInstructions: z.ZodOptional<z.ZodString>;
    privateNotes: z.ZodOptional<z.ZodString>;
    visibility: z.ZodOptional<z.ZodEnum<{
        private: "private";
        shared_with_patient: "shared_with_patient";
    }>>;
}, z.z.core.$strip>;
export declare const updateConsultationNoteSchema: z.ZodObject<{
    appointmentId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    consultationDate: z.ZodOptional<z.ZodString>;
    summary: z.ZodOptional<z.ZodString>;
    symptomsOrConcerns: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    diagnosis: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    treatmentPlan: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    recommendations: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    patientInstructions: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    privateNotes: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    visibility: z.ZodOptional<z.ZodEnum<{
        private: "private";
        shared_with_patient: "shared_with_patient";
    }>>;
}, z.z.core.$strip>;
export declare const createPrescriptionSchema: z.ZodObject<{
    patientId: z.ZodString;
    appointmentId: z.ZodOptional<z.ZodString>;
    consultationNoteId: z.ZodOptional<z.ZodString>;
    prescriptionDate: z.ZodString;
    medications: z.ZodArray<z.ZodObject<{
        medicationName: z.ZodString;
        dosage: z.ZodString;
        frequency: z.ZodString;
        duration: z.ZodString;
        instructions: z.ZodOptional<z.ZodString>;
    }, z.z.core.$strip>>;
    generalInstructions: z.ZodOptional<z.ZodString>;
    status: z.ZodOptional<z.ZodEnum<{
        active: "active";
        cancelled: "cancelled";
        completed: "completed";
        draft: "draft";
    }>>;
    visibility: z.ZodOptional<z.ZodEnum<{
        private: "private";
        shared_with_patient: "shared_with_patient";
    }>>;
}, z.z.core.$strip>;
export declare const updatePrescriptionSchema: z.ZodObject<{
    appointmentId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    consultationNoteId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    prescriptionDate: z.ZodOptional<z.ZodString>;
    medications: z.ZodOptional<z.ZodArray<z.ZodObject<{
        medicationName: z.ZodString;
        dosage: z.ZodString;
        frequency: z.ZodString;
        duration: z.ZodString;
        instructions: z.ZodOptional<z.ZodString>;
    }, z.z.core.$strip>>>;
    generalInstructions: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    status: z.ZodOptional<z.ZodEnum<{
        active: "active";
        cancelled: "cancelled";
        completed: "completed";
        draft: "draft";
    }>>;
    visibility: z.ZodOptional<z.ZodEnum<{
        private: "private";
        shared_with_patient: "shared_with_patient";
    }>>;
}, z.z.core.$strip>;
export declare const createFollowUpSchema: z.ZodObject<{
    patientId: z.ZodString;
    appointmentId: z.ZodOptional<z.ZodString>;
    testRecordId: z.ZodOptional<z.ZodString>;
    consultationNoteId: z.ZodOptional<z.ZodString>;
    title: z.ZodString;
    description: z.ZodOptional<z.ZodString>;
    recommendedDate: z.ZodOptional<z.ZodString>;
    timeframe: z.ZodOptional<z.ZodString>;
    status: z.ZodOptional<z.ZodEnum<{
        pending: "pending";
        cancelled: "cancelled";
        scheduled: "scheduled";
        completed: "completed";
    }>>;
    visibility: z.ZodOptional<z.ZodEnum<{
        private: "private";
        shared_with_patient: "shared_with_patient";
    }>>;
    reminder: z.ZodOptional<z.ZodObject<{
        enabled: z.ZodBoolean;
        reminderTime: z.ZodOptional<z.ZodString>;
    }, z.z.core.$strip>>;
}, z.z.core.$strip>;
export declare const updateFollowUpSchema: z.ZodObject<{
    appointmentId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    testRecordId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    consultationNoteId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    title: z.ZodOptional<z.ZodString>;
    description: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    recommendedDate: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    timeframe: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    status: z.ZodOptional<z.ZodEnum<{
        pending: "pending";
        cancelled: "cancelled";
        scheduled: "scheduled";
        completed: "completed";
    }>>;
    visibility: z.ZodOptional<z.ZodEnum<{
        private: "private";
        shared_with_patient: "shared_with_patient";
    }>>;
    reminder: z.ZodOptional<z.ZodObject<{
        enabled: z.ZodBoolean;
        reminderTime: z.ZodOptional<z.ZodString>;
    }, z.z.core.$strip>>;
}, z.z.core.$strip>;
export declare const consultationIdParamSchema: z.ZodObject<{
    consultationId: z.ZodString;
}, z.z.core.$strip>;
export declare const prescriptionIdParamSchema: z.ZodObject<{
    prescriptionId: z.ZodString;
}, z.z.core.$strip>;
export declare const followUpIdParamSchema: z.ZodObject<{
    followUpId: z.ZodString;
}, z.z.core.$strip>;
//# sourceMappingURL=care.validator.d.ts.map