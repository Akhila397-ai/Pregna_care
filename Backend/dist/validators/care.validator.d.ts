import z from "zod";
export declare const createConsultationNoteSchema: z.ZodObject<{
    patientId: z.ZodString;
    appointmentId: z.ZodOptional<z.ZodString>;
    consultationDate: z.ZodString;
    consultationType: z.ZodOptional<z.ZodEnum<{
        follow_up: "follow_up";
        other: "other";
        report_review: "report_review";
        routine_antenatal: "routine_antenatal";
        urgent: "urgent";
    }>>;
    pregnancyWeek: z.ZodOptional<z.ZodNumber>;
    trimester: z.ZodOptional<z.ZodNumber>;
    chiefComplaints: z.ZodOptional<z.ZodString>;
    summary: z.ZodString;
    symptomsOrConcerns: z.ZodOptional<z.ZodString>;
    relevantMedicalHistory: z.ZodOptional<z.ZodString>;
    clinicalObservations: z.ZodOptional<z.ZodString>;
    examinationFindings: z.ZodOptional<z.ZodString>;
    assessment: z.ZodOptional<z.ZodString>;
    diagnosis: z.ZodOptional<z.ZodString>;
    treatmentPlan: z.ZodOptional<z.ZodString>;
    recommendations: z.ZodOptional<z.ZodString>;
    patientInstructions: z.ZodOptional<z.ZodString>;
    additionalInstructions: z.ZodOptional<z.ZodString>;
    followUpRecommended: z.ZodOptional<z.ZodBoolean>;
    followUpTimeframe: z.ZodOptional<z.ZodString>;
    additionalTestsRequired: z.ZodOptional<z.ZodBoolean>;
    privateNotes: z.ZodOptional<z.ZodString>;
    status: z.ZodOptional<z.ZodEnum<{
        draft: "draft";
        finalized: "finalized";
    }>>;
    visibility: z.ZodOptional<z.ZodEnum<{
        private: "private";
        shared_with_patient: "shared_with_patient";
    }>>;
}, z.z.core.$strip>;
export declare const updateConsultationNoteSchema: z.ZodObject<{
    appointmentId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    consultationDate: z.ZodOptional<z.ZodString>;
    consultationType: z.ZodOptional<z.ZodEnum<{
        follow_up: "follow_up";
        other: "other";
        report_review: "report_review";
        routine_antenatal: "routine_antenatal";
        urgent: "urgent";
    }>>;
    pregnancyWeek: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
    trimester: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
    chiefComplaints: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    summary: z.ZodOptional<z.ZodString>;
    symptomsOrConcerns: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    relevantMedicalHistory: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    clinicalObservations: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    examinationFindings: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    assessment: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    diagnosis: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    treatmentPlan: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    recommendations: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    patientInstructions: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    additionalInstructions: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    followUpRecommended: z.ZodOptional<z.ZodBoolean>;
    followUpTimeframe: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    additionalTestsRequired: z.ZodOptional<z.ZodBoolean>;
    privateNotes: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    status: z.ZodOptional<z.ZodEnum<{
        draft: "draft";
        finalized: "finalized";
    }>>;
    visibility: z.ZodOptional<z.ZodEnum<{
        private: "private";
        shared_with_patient: "shared_with_patient";
    }>>;
    amendmentReason: z.ZodOptional<z.ZodString>;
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
        route: z.ZodOptional<z.ZodEnum<{
            other: "other";
            oral: "oral";
            topical: "topical";
            intravenous: "intravenous";
            intramuscular: "intramuscular";
            subcutaneous: "subcutaneous";
            inhalation: "inhalation";
            ophthalmic: "ophthalmic";
            otic: "otic";
            nasal: "nasal";
        }>>;
        duration: z.ZodString;
        startDate: z.ZodOptional<z.ZodString>;
        endDate: z.ZodOptional<z.ZodString>;
        mealTiming: z.ZodOptional<z.ZodEnum<{
            before_food: "before_food";
            after_food: "after_food";
            with_food: "with_food";
            anytime: "anytime";
        }>>;
        instructions: z.ZodOptional<z.ZodString>;
        status: z.ZodOptional<z.ZodEnum<{
            active: "active";
            discontinued: "discontinued";
        }>>;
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
    doctorVerified: z.ZodOptional<z.ZodBoolean>;
}, z.z.core.$strip>;
export declare const updatePrescriptionSchema: z.ZodObject<{
    appointmentId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    consultationNoteId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    prescriptionDate: z.ZodOptional<z.ZodString>;
    medications: z.ZodOptional<z.ZodArray<z.ZodObject<{
        medicationName: z.ZodString;
        dosage: z.ZodString;
        frequency: z.ZodString;
        route: z.ZodOptional<z.ZodEnum<{
            other: "other";
            oral: "oral";
            topical: "topical";
            intravenous: "intravenous";
            intramuscular: "intramuscular";
            subcutaneous: "subcutaneous";
            inhalation: "inhalation";
            ophthalmic: "ophthalmic";
            otic: "otic";
            nasal: "nasal";
        }>>;
        duration: z.ZodString;
        startDate: z.ZodOptional<z.ZodString>;
        endDate: z.ZodOptional<z.ZodString>;
        mealTiming: z.ZodOptional<z.ZodEnum<{
            before_food: "before_food";
            after_food: "after_food";
            with_food: "with_food";
            anytime: "anytime";
        }>>;
        instructions: z.ZodOptional<z.ZodString>;
        status: z.ZodOptional<z.ZodEnum<{
            active: "active";
            discontinued: "discontinued";
        }>>;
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
    doctorVerified: z.ZodOptional<z.ZodBoolean>;
    amendmentReason: z.ZodOptional<z.ZodString>;
}, z.z.core.$strip>;
export declare const discontinuePrescriptionSchema: z.ZodObject<{
    medicationIndex: z.ZodOptional<z.ZodNumber>;
    reason: z.ZodString;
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
export declare const timelinePatientIdParamSchema: z.ZodObject<{
    patientId: z.ZodString;
}, z.z.core.$strip>;
export declare const careTimelineQuerySchema: z.ZodObject<{
    category: z.ZodDefault<z.ZodOptional<z.ZodEnum<{
        all: "all";
        appointments: "appointments";
        tests: "tests";
        consultations: "consultations";
        medical_reports: "medical_reports";
        prescriptions: "prescriptions";
        relationships: "relationships";
        pregnancy_milestones: "pregnancy_milestones";
    }>>>;
    sort: z.ZodDefault<z.ZodOptional<z.ZodEnum<{
        newest: "newest";
        oldest: "oldest";
    }>>>;
    startDate: z.ZodOptional<z.ZodString>;
    endDate: z.ZodOptional<z.ZodString>;
    page: z.ZodDefault<z.ZodOptional<z.z.ZodCoercedNumber<unknown>>>;
    limit: z.ZodDefault<z.ZodOptional<z.z.ZodCoercedNumber<unknown>>>;
}, z.z.core.$strip>;
//# sourceMappingURL=care.validator.d.ts.map