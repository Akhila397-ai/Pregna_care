export declare const ROUTES: {
    readonly AUTH: {
        readonly BASE: "/api/auth";
        readonly SIGNUP: "/register";
        readonly LOGIN: "/login";
        readonly GOOGLE_LOGIN: "/google";
        readonly VERIFY_OTP: "/verify-otp";
        readonly RESEND_OTP: "/resend-otp";
        readonly FORGOT_PASSWORD: "/forgot-password";
        readonly RESET_PASSWORD: "/reset-password";
        readonly REFRESH_TOKEN: "/refresh-token";
        readonly ME: "/me";
        readonly SET_ONBOARDING: "/set-onboarding";
        readonly PREGNANCY_LMP: "/pregnancy/lmp";
        readonly PREGNANCY_DETAILS: "/pregnancy/details";
        readonly CYCLE_SETUP: "/cycle/setup";
        readonly CYCLE_DETAILS: "/cycle/details";
        readonly EMERGENCY_CONTACTS: "/emergency-contacts";
        readonly EMERGENCY_CONTACT_DETAIL: "/emergency-contacts/:contactId";
        readonly PRIMARY_DOCTOR: "/primary-doctor";
        readonly REQUEST_PRIMARY_DOCTOR: "/primary-doctor/request";
        readonly CANCEL_PRIMARY_DOCTOR_REQUEST: "/primary-doctor/cancel";
        readonly REMOVE_PRIMARY_DOCTOR: "/primary-doctor/remove";
        readonly UPDATE_PRIMARY_DOCTOR_CONSENT: "/primary-doctor/consent";
        readonly LOGOUT: "/logout";
    };
    readonly ADMIN: {
        readonly BASE: "/api/admin";
        readonly DASHBOARD_STATS: "/dashboard/stats";
        readonly USERS: "/users";
        readonly BLOCK_USER: "/users/:userId/block";
        readonly UNBLOCK_USER: "/users/:userId/unblock";
        readonly DELETE_USER: "/users/:userId";
        readonly DOCTORS: "/doctors";
        readonly GETDOCTORDOCUMENT: "/doctors/:doctorId/document/:documentType";
        readonly VERIFY_DOCTOR: "/doctors/:doctorId/verify";
        readonly APPROVE_DOCTOR: "/doctors/:doctorId/approve";
        readonly REJECT_DOCTOR: "/doctors/:doctorId/reject";
        readonly BLOCK_DOCTOR: "/doctors/:doctorId/block";
        readonly UNBLOCK_DOCTOR: "/doctors/:doctorId/unblock";
        readonly DELETE_DOCTOR: "/doctors/:doctorId";
        readonly DOCTOR_REPORTS: "/doctor-reports";
        readonly RESOLVE_DOCTOR_REPORT: "/doctor-reports/:reportId/resolve";
    };
    readonly DOCTOR: {
        readonly BASE: "/api/doctor";
        readonly APPLY: "/apply";
        readonly MY_APPLICATION: "/my-application";
        readonly MY_PROFILE: "/my-profile";
        readonly MY_STATUS: "/my-status";
        readonly MY_DASHBOARD: "/my-dashboard";
        readonly VERIFIED_DOCTORS: "/verified";
        readonly BOOK_APPOINTMENT: "/appointments/book";
        readonly REQUEST_APPOINTMENT: "/appointments/request";
        readonly DOCTOR_SCHEDULE_APPOINTMENT: "/appointments/doctor-schedule";
        readonly PATIENT_APPOINTMENTS: "/appointments/patient";
        readonly DOCTOR_APPOINTMENTS: "/appointments/doctor";
        readonly RESPOND_APPOINTMENT: "/appointments/:appointmentId/respond";
        readonly RESCHEDULE_APPOINTMENT: "/appointments/:appointmentId/reschedule";
        readonly COMPLETE_APPOINTMENT: "/appointments/:appointmentId/complete";
        readonly CANCEL_APPOINTMENT: "/appointments/:appointmentId/cancel";
        readonly PRIMARY_REQUESTS: "/primary-requests";
        readonly RESPOND_PRIMARY_REQUEST: "/primary-requests/:requestId/respond";
        readonly MY_PATIENTS: "/patients";
        readonly PATIENT_OVERVIEW: "/patients/:patientId";
        readonly MY_PATIENT_APPOINTMENTS: "/patients/:patientId/appointments";
        readonly PATIENT_MEDICAL_RECORDS: "/patients/:patientId/medical-records";
        readonly PATIENT_CONSULTATIONS: "/patients/:patientId/consultations";
        readonly PATIENT_CARE_TIMELINE: "/patients/:patientId/care-timeline";
        readonly SUBMIT_REPORT: "/reports";
    };
    readonly SUBSCRIPTION: {
        readonly BASE: "/api/subscription";
        readonly PLANS: "/plans";
        readonly ME: "/me";
        readonly CHECKOUT: "/checkout";
        readonly VERIFY: "/verify";
    };
    readonly SCHEDULE: {
        readonly BASE: "/api/schedule";
        readonly LIST: "/";
        readonly RANGE: "/range";
        readonly ITEM: "/:id";
        readonly TOGGLE: "/:id/toggle";
        readonly PUSH: "/push";
        readonly PUSH_SUBSCRIBE: "/push/subscribe";
        readonly PUSH_UNSUBSCRIBE: "/push/unsubscribe";
    };
    readonly AI: {
        readonly BASE: "/api/ai";
        readonly CHAT: "/chat";
        readonly CHATS: "/chats";
        readonly CHAT_DETAIL: "/chats/:chatId";
    };
    readonly SYMPTOMS: {
        readonly BASE: "/api/symptoms";
        readonly LIST: "/";
        readonly ANALYTICS: "/analytics";
        readonly ITEM: "/:id";
    };
    readonly MEDICAL_RECORDS: {
        readonly BASE: "/api/medical-records";
        readonly LIST: "/";
        readonly PATIENT_RECORDS: "/patient/:patientId";
        readonly ITEM: "/:id";
        readonly VIEW: "/:id/view";
        readonly DOWNLOAD: "/:id/download";
    };
    readonly TESTS: {
        readonly BASE: "/api/tests";
        readonly LIST: "/";
        readonly PATIENTS: "/patients";
        readonly ADMIN_OVERVIEW: "/admin/overview";
        readonly ITEM: "/:testId";
        readonly STATUS: "/:testId/status";
        readonly REPORT: "/:testId/report";
    };
    readonly TEST_REQUESTS: {
        readonly BASE: "/api/test-requests";
        readonly LIST: "/";
        readonly ITEM: "/:requestId";
        readonly CANCEL: "/:requestId/cancel";
        readonly REPORT: "/:requestId/report";
        readonly REVIEW: "/:requestId/review";
    };
    readonly NOTIFICATIONS: {
        readonly BASE: "/api/notifications";
        readonly LIST: "/";
        readonly READ_ALL: "/read-all";
        readonly READ_ONE: "/:notificationId/read";
    };
    readonly PATIENT_CARE: {
        readonly BASE: "/api/patient/care-overview";
        readonly OVERVIEW: "/";
        readonly TIMELINE: "/timeline";
        readonly CONSULTATION_DETAIL: "/consultations/:consultationId";
        readonly PRESCRIPTION_DETAIL: "/prescriptions/:prescriptionId";
        readonly PRESCRIPTION_DOCUMENT: "/prescriptions/:prescriptionId/document";
        readonly FOLLOW_UP_COMPLETE: "/follow-ups/:followUpId/complete";
        readonly FOLLOW_UP_SCHEDULE: "/follow-ups/:followUpId/schedule";
    };
    readonly DOCTOR_CARE: {
        readonly BASE: "/api/doctor/care";
        readonly PATIENT_TIMELINE: "/patients/:patientId/timeline";
        readonly CONSULTATIONS: "/consultations";
        readonly CONSULTATION_ITEM: "/consultations/:consultationId";
        readonly CONSULTATION_SHARE: "/consultations/:consultationId/share";
        readonly PRESCRIPTIONS: "/prescriptions";
        readonly PRESCRIPTION_ITEM: "/prescriptions/:prescriptionId";
        readonly PRESCRIPTION_SHARE: "/prescriptions/:prescriptionId/share";
        readonly PRESCRIPTION_DISCONTINUE: "/prescriptions/:prescriptionId/discontinue";
        readonly PRESCRIPTION_DOCUMENT: "/prescriptions/:prescriptionId/document";
        readonly FOLLOW_UPS: "/follow-ups";
        readonly FOLLOW_UP_ITEM: "/follow-ups/:followUpId";
        readonly FOLLOW_UP_SHARE: "/follow-ups/:followUpId/share";
    };
};
//# sourceMappingURL=routes.d.ts.map