import { z } from 'zod';
import { Types } from 'mongoose';
export const applyDoctorSchema = z.object({
    fullName: z
        .string()
        .trim()
        .min(1, 'Please enter your full name.')
        .min(2, 'Full name must contain at least 2 characters.')
        .max(100, 'Full name cannot exceed 100 characters.'),
    specialization: z
        .string()
        .trim()
        .min(1, 'Please select or enter your medical specialization.')
        .min(2, 'Specialization must contain at least 2 characters.'),
    qualification: z
        .string()
        .trim()
        .min(1, 'Please enter your medical qualification (e.g., MBBS, MD).')
        .min(2, 'Qualification must contain at least 2 characters.'),
    experience: z.coerce
        .number()
        .min(0, 'Years of experience cannot be negative.'),
    registrationNumber: z
        .string()
        .trim()
        .min(1, 'Please enter your medical registration number.')
        .min(2, 'Medical registration number must contain at least 2 characters.'),
    consultationFee: z.coerce
        .number()
        .min(0, 'Consultation fee cannot be negative.'),
    clinicName: z
        .string()
        .trim()
        .min(1, 'Please enter your clinic or hospital name.')
        .min(2, 'Clinic/Hospital name must contain at least 2 characters.'),
    clinicAddress: z
        .string()
        .trim()
        .min(1, 'Please enter your clinic or hospital address.')
        .min(2, 'Clinic address must contain at least 2 characters.'),
    availability: z.object({
        days: z
            .array(z.string())
            .min(1, 'Please select at least one available day.'),
        startTime: z
            .string()
            .min(1, 'Please enter your available start time.'),
        endTime: z
            .string()
            .min(1, 'Please enter your available end time.'),
    }),
});
const CANONICAL_WEEKDAYS = {
    mon: 'Monday',
    monday: 'Monday',
    tue: 'Tuesday',
    tuesday: 'Tuesday',
    wed: 'Wednesday',
    wednesday: 'Wednesday',
    thu: 'Thursday',
    thursday: 'Thursday',
    fri: 'Friday',
    friday: 'Friday',
    sat: 'Saturday',
    saturday: 'Saturday',
    sun: 'Sunday',
    sunday: 'Sunday',
};
const parseTimeMinutesForValidator = (raw) => {
    const match = /^(\d{1,2}):(\d{2})(?:\s*(AM|PM))?$/i.exec(raw.trim());
    if (!match)
        return null;
    let hours = Number(match[1]);
    const minutes = Number(match[2]);
    const meridiem = match[3]?.toUpperCase();
    if (minutes < 0 || minutes > 59)
        return null;
    if (meridiem) {
        if (hours < 1 || hours > 12)
            return null;
        if (meridiem === 'AM')
            hours = hours === 12 ? 0 : hours;
        else
            hours = hours === 12 ? 12 : hours + 12;
    }
    else if (hours < 0 || hours > 23) {
        return null;
    }
    return hours * 60 + minutes;
};
export const doctorAvailabilitySchema = z
    .object({
    days: z
        .array(z.string().trim().min(1))
        .min(1, 'Please select at least one available weekday.')
        .superRefine((days, ctx) => {
        const seen = new Set();
        for (const day of days) {
            const canonical = CANONICAL_WEEKDAYS[day.toLowerCase()];
            if (!canonical) {
                ctx.addIssue({
                    code: 'custom',
                    message: `Invalid weekday "${day}". Choose Monday through Sunday.`,
                });
                return;
            }
            if (seen.has(canonical)) {
                ctx.addIssue({
                    code: 'custom',
                    message: `Duplicate weekday "${canonical}" is not allowed.`,
                });
                return;
            }
            seen.add(canonical);
        }
    })
        .transform((days) => days.map((d) => CANONICAL_WEEKDAYS[d.toLowerCase()])),
    startTime: z
        .string()
        .trim()
        .min(1, 'Please select a start time.')
        .refine((v) => parseTimeMinutesForValidator(v) !== null, {
        message: 'Invalid start time format (expected HH:MM or hh:mm AM/PM).',
    }),
    endTime: z
        .string()
        .trim()
        .min(1, 'Please select an end time.')
        .refine((v) => parseTimeMinutesForValidator(v) !== null, {
        message: 'Invalid end time format (expected HH:MM or hh:mm AM/PM).',
    }),
})
    .superRefine((val, ctx) => {
    const startMins = parseTimeMinutesForValidator(val.startTime);
    const endMins = parseTimeMinutesForValidator(val.endTime);
    if (startMins !== null && endMins !== null && startMins >= endMins) {
        ctx.addIssue({
            code: 'custom',
            path: ['endTime'],
            message: 'End time must be later than start time.',
        });
    }
});
export const updateDoctorProfileSchema = z.object({
    fullName: z
        .string()
        .trim()
        .min(2, 'Full name must contain at least 2 characters.')
        .max(100, 'Full name cannot exceed 100 characters.'),
    specialization: z
        .string()
        .trim()
        .min(2, 'Specialization must contain at least 2 characters.')
        .max(100, 'Specialization cannot exceed 100 characters.'),
    qualification: z
        .string()
        .trim()
        .min(2, 'Qualification must contain at least 2 characters.')
        .max(150, 'Qualification cannot exceed 150 characters.'),
    experience: z.coerce
        .number()
        .min(0, 'Years of experience cannot be negative.')
        .max(70, 'Years of experience cannot exceed 70.'),
    bio: z
        .string()
        .trim()
        .max(1000, 'Professional bio cannot exceed 1000 characters.')
        .optional(),
    consultationFee: z.coerce
        .number()
        .min(0, 'Consultation fee cannot be negative.')
        .max(100000, 'Consultation fee cannot exceed 100,000.'),
    clinicName: z
        .string()
        .trim()
        .min(2, 'Clinic or hospital name must contain at least 2 characters.')
        .max(150, 'Clinic name cannot exceed 150 characters.'),
    clinicAddress: z
        .string()
        .trim()
        .min(2, 'Clinic address must contain at least 2 characters.')
        .max(300, 'Clinic address cannot exceed 300 characters.'),
    phone: z
        .string()
        .trim()
        .max(25, 'Phone number cannot exceed 25 characters.')
        .refine((val) => val.length === 0 || (val.length >= 6 && /^[0-9+\s()-]+$/.test(val)), 'Please enter a valid contact phone number.')
        .optional(),
    availability: doctorAvailabilitySchema,
});
export const APPOINTMENT_TYPE_VALUES = [
    'consultation',
    'antenatal_checkup',
    'follow_up',
    'emergency',
    'routine_antenatal_checkup',
    'pregnancy_follow_up',
    'report_review',
    'test_result_consultation',
    'additional_monitoring',
    'other',
];
export const appointmentIdParamSchema = z.object({
    appointmentId: z
        .string()
        .trim()
        .refine((val) => Types.ObjectId.isValid(val), 'Invalid appointment ID.'),
});
export const bookAppointmentSchema = z.object({
    doctorId: z
        .string()
        .trim()
        .refine((val) => !val || Types.ObjectId.isValid(val), 'Please select a valid doctor.')
        .optional(),
    appointmentDate: z
        .string()
        .min(1, 'Please select an appointment date.')
        .refine((val) => !isNaN(Date.parse(val)), {
        message: 'Please enter a valid appointment date.',
    }),
    timeSlot: z
        .string()
        .trim()
        .min(1, 'Please select a time slot.')
        .max(40, 'Time slot cannot exceed 40 characters.'),
    appointmentType: z
        .enum(APPOINTMENT_TYPE_VALUES)
        .optional(),
    consultationMode: z
        .enum(['in_person', 'online'])
        .optional(),
    reason: z
        .string()
        .trim()
        .max(500, 'Reason cannot exceed 500 characters.')
        .optional(),
});
export const requestAppointmentSchema = z.object({
    doctorId: z
        .string()
        .trim()
        .refine((val) => !val || Types.ObjectId.isValid(val), 'Please select a valid doctor.')
        .optional(),
    appointmentDate: z
        .string()
        .min(1, 'Please select a preferred appointment date.')
        .refine((val) => !isNaN(Date.parse(val)), {
        message: 'Please enter a valid appointment date.',
    }),
    timeSlot: z
        .string()
        .trim()
        .min(1, 'Please select a preferred time slot.')
        .max(40, 'Time slot cannot exceed 40 characters.'),
    appointmentType: z
        .enum(APPOINTMENT_TYPE_VALUES)
        .optional(),
    consultationMode: z
        .enum(['in_person', 'online'])
        .optional(),
    reason: z
        .string()
        .trim()
        .min(3, 'Please provide a brief reason for your consultation request.')
        .max(500, 'Reason cannot exceed 500 characters.'),
});
export const doctorScheduleAppointmentSchema = z.object({
    patientId: z
        .string()
        .trim()
        .refine((val) => Types.ObjectId.isValid(val), 'Invalid patient ID.'),
    appointmentDate: z
        .string()
        .min(1, 'Please select an appointment date.')
        .refine((val) => !isNaN(Date.parse(val)), {
        message: 'Please enter a valid appointment date.',
    }),
    timeSlot: z
        .string()
        .trim()
        .min(1, 'Please select an appointment time.')
        .max(40, 'Time cannot exceed 40 characters.'),
    appointmentType: z.enum(APPOINTMENT_TYPE_VALUES, {
        message: 'Please select a valid appointment type.',
    }),
    consultationMode: z
        .enum(['in_person', 'online'])
        .optional(),
    reason: z
        .string()
        .trim()
        .max(500, 'Reason cannot exceed 500 characters.')
        .optional(),
    followUpInstructions: z
        .string()
        .trim()
        .max(1500, 'Follow-up instructions cannot exceed 1500 characters.')
        .optional(),
    recommendedTestsOrReports: z
        .string()
        .trim()
        .max(1000, 'Recommended tests or reports cannot exceed 1000 characters.')
        .optional(),
    additionalNotes: z
        .string()
        .trim()
        .max(1500, 'Additional notes cannot exceed 1500 characters.')
        .optional(),
    recommendedNextVisitDate: z
        .string()
        .refine((val) => !val || !isNaN(Date.parse(val)), {
        message: 'Please enter a valid recommended next visit date.',
    })
        .nullable()
        .optional(),
});
export const respondAppointmentRequestSchema = z.object({
    action: z.enum(['accept', 'reject']),
    rejectionReason: z
        .string()
        .trim()
        .max(500, 'Rejection reason cannot exceed 500 characters.')
        .optional(),
});
export const rescheduleAppointmentSchema = z.object({
    appointmentDate: z
        .string()
        .min(1, 'Please select a new appointment date.')
        .refine((val) => !isNaN(Date.parse(val)), {
        message: 'Please enter a valid appointment date.',
    }),
    timeSlot: z
        .string()
        .trim()
        .min(1, 'Please select a new time slot.')
        .max(40, 'Time slot cannot exceed 40 characters.'),
    consultationMode: z
        .enum(['in_person', 'online'])
        .optional(),
    reason: z
        .string()
        .trim()
        .max(500, 'Reschedule reason cannot exceed 500 characters.')
        .optional(),
    followUpInstructions: z
        .string()
        .trim()
        .max(1500, 'Follow-up instructions cannot exceed 1500 characters.')
        .optional(),
    recommendedTestsOrReports: z
        .string()
        .trim()
        .max(1000, 'Recommended tests or reports cannot exceed 1000 characters.')
        .optional(),
    additionalNotes: z
        .string()
        .trim()
        .max(1500, 'Additional notes cannot exceed 1500 characters.')
        .optional(),
});
export const completeAppointmentSchema = z.object({
    consultationNotes: z
        .string()
        .trim()
        .max(2000, 'Consultation notes cannot exceed 2000 characters.')
        .optional(),
    prescription: z
        .string()
        .trim()
        .max(2000, 'Prescription cannot exceed 2000 characters.')
        .optional(),
    consultationVisibility: z
        .enum(['private', 'shared_with_patient'])
        .optional(),
    prescriptionVisibility: z
        .enum(['private', 'shared_with_patient'])
        .optional(),
});
export const cancelAppointmentSchema = z.object({
    cancelReason: z
        .string()
        .trim()
        .max(500, 'Cancellation reason cannot exceed 500 characters.')
        .optional(),
});
export const requestPrimaryDoctorSchema = z.object({
    doctorId: z
        .string()
        .trim()
        .refine((val) => Types.ObjectId.isValid(val), 'Please select a valid doctor.'),
    sharePregnancyDetails: z.boolean().optional(),
    shareMedicalRecordsConsent: z.boolean().optional(),
});
export const primaryRequestIdParamSchema = z.object({
    requestId: z
        .string()
        .trim()
        .refine((val) => Types.ObjectId.isValid(val), 'Invalid primary doctor request ID.'),
});
export const patientIdParamSchema = z.object({
    patientId: z
        .string()
        .trim()
        .refine((val) => Types.ObjectId.isValid(val), 'Invalid patient ID.'),
});
export const doctorPatientsQuerySchema = z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(12),
    search: z.string().trim().max(120).optional(),
    trimester: z.enum(['all', '1', '2', '3', 'unknown']).default('all'),
});
export const updatePrimaryDoctorConsentSchema = z
    .object({
    sharePregnancyDetails: z.boolean().optional(),
    shareMedicalRecordsConsent: z.boolean().optional(),
})
    .refine((data) => data.sharePregnancyDetails !== undefined ||
    data.shareMedicalRecordsConsent !== undefined, 'Please specify at least one sharing preference to update.');
export const respondPrimaryDoctorRequestSchema = z.object({
    action: z.enum(['accept', 'decline']),
    reason: z
        .string()
        .trim()
        .max(500, 'Reason cannot exceed 500 characters.')
        .optional(),
});
export const submitDoctorReportSchema = z.object({
    doctorId: z
        .string()
        .trim()
        .min(1, 'Doctor ID is required.'),
    appointmentId: z
        .string()
        .trim()
        .optional(),
    reason: z.enum([
        'unprofessional_behavior',
        'missed_appointment',
        'incorrect_prescription',
        'billing_issue',
        'other',
    ], {
        message: 'Please select a valid report reason.',
    }),
    description: z
        .string()
        .trim()
        .min(1, 'Please describe the issue.')
        .min(5, 'Description must contain at least 5 characters.')
        .max(2000, 'Description cannot exceed 2000 characters.'),
});
export const doctorReportIdParamSchema = z.object({
    reportId: z
        .string()
        .trim()
        .refine((val) => Types.ObjectId.isValid(val), 'Invalid doctor report ID.'),
});
export const adminDoctorReportsQuerySchema = z.object({
    page: z.coerce.number().int().min(1, 'Page must be at least 1.').default(1),
    limit: z.coerce.number().int().min(1).max(50, 'Limit cannot exceed 50.').default(10),
    search: z.string().trim().max(100).optional(),
    status: z.enum(['submitted', 'under_investigation', 'resolved']).optional(),
    reason: z
        .enum([
        'unprofessional_behavior',
        'missed_appointment',
        'incorrect_prescription',
        'billing_issue',
        'other',
    ])
        .optional(),
    sort: z.enum(['newest', 'oldest']).default('newest'),
});
export const resolveDoctorReportSchema = z.object({
    adminRemarks: z
        .string()
        .trim()
        .min(1, 'Admin remarks are required.')
        .max(1000, 'Remarks cannot exceed 1000 characters.'),
    status: z.enum(['under_investigation', 'resolved']).optional().default('resolved'),
});
export const doctorDocumentTypeParamSchema = z.object({
    documentType: z.enum(['degreeCertificate', 'registrationCertificate', 'governmentId'], {
        message: 'Invalid document type requested.',
    }),
});
//# sourceMappingURL=doctor.validator.js.map