import { z } from 'zod';
export declare const applyDoctorSchema: z.ZodObject<{
    fullName: z.ZodString;
    specialization: z.ZodString;
    qualification: z.ZodString;
    experience: z.ZodCoercedNumber<unknown>;
    registrationNumber: z.ZodString;
    consultationFee: z.ZodCoercedNumber<unknown>;
    clinicName: z.ZodString;
    clinicAddress: z.ZodString;
    availability: z.ZodObject<{
        days: z.ZodArray<z.ZodString>;
        startTime: z.ZodString;
        endTime: z.ZodString;
    }, z.core.$strip>;
}, z.core.$strip>;
export declare const APPOINTMENT_TYPE_VALUES: readonly ["consultation", "antenatal_checkup", "follow_up", "emergency", "routine_antenatal_checkup", "pregnancy_follow_up", "report_review", "test_result_consultation", "additional_monitoring", "other"];
export declare const appointmentIdParamSchema: z.ZodObject<{
    appointmentId: z.ZodString;
}, z.core.$strip>;
export declare const bookAppointmentSchema: z.ZodObject<{
    doctorId: z.ZodOptional<z.ZodString>;
    appointmentDate: z.ZodString;
    timeSlot: z.ZodString;
    appointmentType: z.ZodOptional<z.ZodEnum<{
        follow_up: "follow_up";
        other: "other";
        consultation: "consultation";
        antenatal_checkup: "antenatal_checkup";
        emergency: "emergency";
        routine_antenatal_checkup: "routine_antenatal_checkup";
        pregnancy_follow_up: "pregnancy_follow_up";
        report_review: "report_review";
        test_result_consultation: "test_result_consultation";
        additional_monitoring: "additional_monitoring";
    }>>;
    consultationMode: z.ZodOptional<z.ZodEnum<{
        in_person: "in_person";
        online: "online";
    }>>;
    reason: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export declare const requestAppointmentSchema: z.ZodObject<{
    doctorId: z.ZodOptional<z.ZodString>;
    appointmentDate: z.ZodString;
    timeSlot: z.ZodString;
    appointmentType: z.ZodOptional<z.ZodEnum<{
        follow_up: "follow_up";
        other: "other";
        consultation: "consultation";
        antenatal_checkup: "antenatal_checkup";
        emergency: "emergency";
        routine_antenatal_checkup: "routine_antenatal_checkup";
        pregnancy_follow_up: "pregnancy_follow_up";
        report_review: "report_review";
        test_result_consultation: "test_result_consultation";
        additional_monitoring: "additional_monitoring";
    }>>;
    consultationMode: z.ZodOptional<z.ZodEnum<{
        in_person: "in_person";
        online: "online";
    }>>;
    reason: z.ZodString;
}, z.core.$strip>;
export declare const doctorScheduleAppointmentSchema: z.ZodObject<{
    patientId: z.ZodString;
    appointmentDate: z.ZodString;
    timeSlot: z.ZodString;
    appointmentType: z.ZodEnum<{
        follow_up: "follow_up";
        other: "other";
        consultation: "consultation";
        antenatal_checkup: "antenatal_checkup";
        emergency: "emergency";
        routine_antenatal_checkup: "routine_antenatal_checkup";
        pregnancy_follow_up: "pregnancy_follow_up";
        report_review: "report_review";
        test_result_consultation: "test_result_consultation";
        additional_monitoring: "additional_monitoring";
    }>;
    consultationMode: z.ZodOptional<z.ZodEnum<{
        in_person: "in_person";
        online: "online";
    }>>;
    reason: z.ZodOptional<z.ZodString>;
    followUpInstructions: z.ZodOptional<z.ZodString>;
    recommendedTestsOrReports: z.ZodOptional<z.ZodString>;
    additionalNotes: z.ZodOptional<z.ZodString>;
    recommendedNextVisitDate: z.ZodOptional<z.ZodNullable<z.ZodString>>;
}, z.core.$strip>;
export declare const respondAppointmentRequestSchema: z.ZodObject<{
    action: z.ZodEnum<{
        reject: "reject";
        accept: "accept";
    }>;
    rejectionReason: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export declare const rescheduleAppointmentSchema: z.ZodObject<{
    appointmentDate: z.ZodString;
    timeSlot: z.ZodString;
    consultationMode: z.ZodOptional<z.ZodEnum<{
        in_person: "in_person";
        online: "online";
    }>>;
    reason: z.ZodOptional<z.ZodString>;
    followUpInstructions: z.ZodOptional<z.ZodString>;
    recommendedTestsOrReports: z.ZodOptional<z.ZodString>;
    additionalNotes: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export declare const completeAppointmentSchema: z.ZodObject<{
    consultationNotes: z.ZodOptional<z.ZodString>;
    prescription: z.ZodOptional<z.ZodString>;
    consultationVisibility: z.ZodOptional<z.ZodEnum<{
        private: "private";
        shared_with_patient: "shared_with_patient";
    }>>;
    prescriptionVisibility: z.ZodOptional<z.ZodEnum<{
        private: "private";
        shared_with_patient: "shared_with_patient";
    }>>;
}, z.core.$strip>;
export declare const cancelAppointmentSchema: z.ZodObject<{
    cancelReason: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export declare const requestPrimaryDoctorSchema: z.ZodObject<{
    doctorId: z.ZodString;
    sharePregnancyDetails: z.ZodOptional<z.ZodBoolean>;
    shareMedicalRecordsConsent: z.ZodOptional<z.ZodBoolean>;
}, z.core.$strip>;
export declare const primaryRequestIdParamSchema: z.ZodObject<{
    requestId: z.ZodString;
}, z.core.$strip>;
export declare const patientIdParamSchema: z.ZodObject<{
    patientId: z.ZodString;
}, z.core.$strip>;
export declare const doctorPatientsQuerySchema: z.ZodObject<{
    page: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
    limit: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
    search: z.ZodOptional<z.ZodString>;
    trimester: z.ZodDefault<z.ZodEnum<{
        1: "1";
        2: "2";
        3: "3";
        all: "all";
        unknown: "unknown";
    }>>;
}, z.core.$strip>;
export declare const updatePrimaryDoctorConsentSchema: z.ZodObject<{
    sharePregnancyDetails: z.ZodOptional<z.ZodBoolean>;
    shareMedicalRecordsConsent: z.ZodOptional<z.ZodBoolean>;
}, z.core.$strip>;
export declare const respondPrimaryDoctorRequestSchema: z.ZodObject<{
    action: z.ZodEnum<{
        accept: "accept";
        decline: "decline";
    }>;
    reason: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export declare const submitDoctorReportSchema: z.ZodObject<{
    doctorId: z.ZodString;
    appointmentId: z.ZodOptional<z.ZodString>;
    reason: z.ZodEnum<{
        other: "other";
        unprofessional_behavior: "unprofessional_behavior";
        missed_appointment: "missed_appointment";
        incorrect_prescription: "incorrect_prescription";
        billing_issue: "billing_issue";
    }>;
    description: z.ZodString;
}, z.core.$strip>;
export declare const resolveDoctorReportSchema: z.ZodObject<{
    adminRemarks: z.ZodString;
}, z.core.$strip>;
//# sourceMappingURL=doctor.validator.d.ts.map