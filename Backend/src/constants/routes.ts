export const ROUTES = {

  AUTH: {
    BASE:               '/api/auth',
    SIGNUP:             '/register',
    LOGIN:              '/login',
    GOOGLE_LOGIN:       '/google',
    VERIFY_OTP:         '/verify-otp',
    RESEND_OTP:         '/resend-otp',
    FORGOT_PASSWORD:    '/forgot-password',
    RESET_PASSWORD:     '/reset-password',
    REFRESH_TOKEN:      '/refresh-token',
    ME:                 '/me',
    PROFILE:            '/profile',
    CHANGE_PASSWORD:    '/change-password',
    SET_ONBOARDING:     '/set-onboarding',
    PREGNANCY_LMP:      '/pregnancy/lmp',
    PREGNANCY_DETAILS:  '/pregnancy/details',
    CYCLE_SETUP:        '/cycle/setup',
    CYCLE_DETAILS:      '/cycle/details',
    EMERGENCY_CONTACTS: '/emergency-contacts',
    EMERGENCY_CONTACT_DETAIL: '/emergency-contacts/:contactId',
    PRIMARY_DOCTOR:     '/primary-doctor',
    REQUEST_PRIMARY_DOCTOR: '/primary-doctor/request',
    CANCEL_PRIMARY_DOCTOR_REQUEST: '/primary-doctor/cancel',
    REMOVE_PRIMARY_DOCTOR: '/primary-doctor/remove',
    UPDATE_PRIMARY_DOCTOR_CONSENT: '/primary-doctor/consent',
    LOGOUT: "/logout",
  },

  ADMIN: {
    BASE:               '/api/admin',
    DASHBOARD_STATS:    '/dashboard/stats',

    // ── User Management ────────────────────────
    USERS:              '/users',
    BLOCK_USER:         '/users/:userId/block',
    UNBLOCK_USER:       '/users/:userId/unblock',
    DELETE_USER:        '/users/:userId',

    // ── Doctor Management ──────────────────────
    DOCTORS:            '/doctors',
    GETDOCTORDOCUMENT:   '/doctors/:doctorId/document/:documentType',
    GETDOCTORDOCUMENT_FILE: '/doctors/:doctorId/document/:documentType/file',
    VERIFY_DOCTOR: '/doctors/:doctorId/verify',
    APPROVE_DOCTOR:     '/doctors/:doctorId/approve',
    REJECT_DOCTOR:      '/doctors/:doctorId/reject',
    BLOCK_DOCTOR:       '/doctors/:doctorId/block',
    UNBLOCK_DOCTOR:     '/doctors/:doctorId/unblock',
    DELETE_DOCTOR:      '/doctors/:doctorId',
    DOCTOR_REPORTS:     '/doctor-reports',
    DOCTOR_REPORTS_OVERVIEW: '/doctor-reports/overview',
    DOCTOR_REPORT_DETAIL: '/doctor-reports/:reportId',
    RESOLVE_DOCTOR_REPORT: '/doctor-reports/:reportId/resolve',
    TEST_REQUESTS:      '/test-requests',
    TEST_REQUEST_DETAIL: '/test-requests/:requestId',
    TEST_REQUEST_REPORT_FILE: '/test-requests/:requestId/reports/:recordId/file',
    PREMIUM_OVERVIEW:   '/premium/overview',
    PREMIUM_PLANS:      '/premium/plans',
    PREMIUM_PLAN_DETAIL: '/premium/plans/:planId',
    PREMIUM_SUBSCRIPTIONS: '/premium/subscriptions',
    ANALYTICS_USER_GROWTH: '/analytics/user-growth',
  },

  DOCTOR: {
    BASE:               '/api/doctor',
    APPLY:              '/apply',
    RESUBMIT_DOCUMENTS: '/resubmit-documents',
    MY_APPLICATION:     '/my-application',  // GET  — check application status
    MY_PROFILE:         '/my-profile', 
    MY_STATUS:          '/my-status',
    MY_DASHBOARD:       '/my-dashboard',
    MY_DOCUMENT_FILE:   '/my-documents/:documentType/file',
    VERIFIED_DOCTORS:   '/verified',
    
    // ── Appointments ───────────────────────────
    BOOK_APPOINTMENT:           '/appointments/book',
    REQUEST_APPOINTMENT:        '/appointments/request',
    DOCTOR_SCHEDULE_APPOINTMENT:'/appointments/doctor-schedule',
    PATIENT_APPOINTMENTS:       '/appointments/patient',
    DOCTOR_APPOINTMENTS:        '/appointments/doctor',
    RESPOND_APPOINTMENT:        '/appointments/:appointmentId/respond',
    RESCHEDULE_APPOINTMENT:     '/appointments/:appointmentId/reschedule',
    COMPLETE_APPOINTMENT:       '/appointments/:appointmentId/complete',
    CANCEL_APPOINTMENT:         '/appointments/:appointmentId/cancel',

    // ── Primary Doctor Requests (Doctor Side) ──
    PRIMARY_REQUESTS:   '/primary-requests',
    RESPOND_PRIMARY_REQUEST: '/primary-requests/:requestId/respond',

    // ── Patient-Wise Doctor Dashboard ───────────
    MY_PATIENTS:              '/patients',
    PATIENT_OVERVIEW:         '/patients/:patientId',
    MY_PATIENT_APPOINTMENTS:  '/patients/:patientId/appointments',
    PATIENT_MEDICAL_RECORDS:  '/patients/:patientId/medical-records',
    PATIENT_CONSULTATIONS:    '/patients/:patientId/consultations',
    PATIENT_CARE_TIMELINE:    '/patients/:patientId/care-timeline',

    // ── Issue Reporting ────────────────────────
    SUBMIT_REPORT:      '/reports',

  
  },
      SUBSCRIPTION: {
    BASE:     '/api/subscription',
    PLANS:    '/plans',
    ME:       '/me',
    CHECKOUT: '/checkout',
    VERIFY:   '/verify',
  },

  SCHEDULE: {
  BASE: "/api/schedule",
  LIST: "/",
  RANGE: "/range",
  ITEM: "/:id",
  TOGGLE: "/:id/toggle",
  PUSH: "/push",
  PUSH_SUBSCRIBE: "/push/subscribe",
  PUSH_UNSUBSCRIBE: "/push/unsubscribe",
},
AI: {
  BASE: "/api/ai",
  CHAT: '/chat',
  CHATS: "/chats",
  CHAT_DETAIL: '/chats/:chatId',
},

SYMPTOMS: {
  BASE: "/api/symptoms",
  LIST: "/",
  ANALYTICS: "/analytics",
  ITEM: "/:id",
},

MEDICAL_RECORDS: {
  BASE: "/api/medical-records",
  LIST: "/",
  PATIENT_RECORDS: "/patient/:patientId",
  ITEM: "/:id",
  VIEW: "/:id/view",
  DOWNLOAD: "/:id/download",
},

TESTS: {
  BASE: "/api/tests",
  LIST: "/",
  PATIENTS: "/patients",
  ADMIN_OVERVIEW: "/admin/overview",
  ITEM: "/:testId",
  STATUS: "/:testId/status",
  REPORT: "/:testId/report",
},

TEST_REQUESTS: {
  BASE: "/api/test-requests",
  LIST: "/",
  ITEM: "/:requestId",
  CANCEL: "/:requestId/cancel",
  REPORT: "/:requestId/report",
  REVIEW: "/:requestId/review",
},

NOTIFICATIONS: {
  BASE: "/api/notifications",
  LIST: "/",
  READ_ALL: "/read-all",
  READ_ONE: "/:notificationId/read",
  PREFERENCES: "/preferences",
},

PATIENT_CARE: {
  BASE: "/api/patient/care-overview",
  OVERVIEW: "/",
  TIMELINE: "/timeline",
  CONSULTATION_DETAIL: "/consultations/:consultationId",
  PRESCRIPTION_DETAIL: "/prescriptions/:prescriptionId",
  PRESCRIPTION_DOCUMENT: "/prescriptions/:prescriptionId/document",
  FOLLOW_UP_COMPLETE: "/follow-ups/:followUpId/complete",
  FOLLOW_UP_SCHEDULE: "/follow-ups/:followUpId/schedule",
},

DOCTOR_CARE: {
  BASE: "/api/doctor/care",
  PATIENT_TIMELINE: "/patients/:patientId/timeline",
  CONSULTATIONS: "/consultations",
  CONSULTATION_ITEM: "/consultations/:consultationId",
  CONSULTATION_SHARE: "/consultations/:consultationId/share",
  PRESCRIPTIONS: "/prescriptions",
  PRESCRIPTION_ITEM: "/prescriptions/:prescriptionId",
  PRESCRIPTION_SHARE: "/prescriptions/:prescriptionId/share",
  PRESCRIPTION_DISCONTINUE: "/prescriptions/:prescriptionId/discontinue",
  PRESCRIPTION_DOCUMENT: "/prescriptions/:prescriptionId/document",
  FOLLOW_UPS: "/follow-ups",
  FOLLOW_UP_ITEM: "/follow-ups/:followUpId",
  FOLLOW_UP_SHARE: "/follow-ups/:followUpId/share",
}
  

} as const;