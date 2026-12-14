import mongoose, { Schema } from "mongoose";
export const CARE_VISIBILITIES = ["private", "shared_with_patient"];
export const CONSULTATION_TYPES = [
    "routine_antenatal",
    "follow_up",
    "report_review",
    "urgent",
    "other",
];
export const CONSULTATION_RECORD_STATUSES = ["draft", "finalized"];
export const CONSULTATION_AUDIT_ACTIONS = [
    "created",
    "updated",
    "amended",
    "finalized",
    "shared",
];
const ConsultationAuditSchema = new Schema({
    action: {
        type: String,
        enum: [...CONSULTATION_AUDIT_ACTIONS],
        required: true,
    },
    actorId: {
        type: Schema.Types.ObjectId,
        ref: "User",
        required: true,
    },
    actorName: { type: String, trim: true, maxlength: 160 },
    timestamp: { type: Date, default: Date.now, required: true },
    reason: { type: String, trim: true, maxlength: 500 },
    changedFields: { type: [String], default: [] },
    summarySnapshot: { type: String, trim: true, maxlength: 2500 },
}, { _id: false });
const ConsultationNoteSchema = new Schema({
    patientId: {
        type: Schema.Types.ObjectId,
        ref: "User",
        required: true,
        index: true,
    },
    doctorId: {
        type: Schema.Types.ObjectId,
        ref: "User",
        required: true,
        index: true,
    },
    doctorApplicationId: {
        type: Schema.Types.ObjectId,
        ref: "DoctorApplication",
        default: null,
    },
    appointmentId: {
        type: Schema.Types.ObjectId,
        ref: "Appointment",
        default: null,
        index: true,
    },
    consultationDate: {
        type: Date,
        required: true,
    },
    consultationType: {
        type: String,
        enum: [...CONSULTATION_TYPES],
        default: "routine_antenatal",
        required: true,
    },
    pregnancyWeek: {
        type: Number,
        min: 1,
        max: 45,
    },
    trimester: {
        type: Number,
        min: 1,
        max: 3,
    },
    chiefComplaints: {
        type: String,
        trim: true,
        maxlength: 1500,
    },
    summary: {
        type: String,
        required: true,
        trim: true,
        maxlength: 2500,
    },
    symptomsOrConcerns: {
        type: String,
        trim: true,
        maxlength: 1500,
    },
    relevantMedicalHistory: {
        type: String,
        trim: true,
        maxlength: 2000,
    },
    clinicalObservations: {
        type: String,
        trim: true,
        maxlength: 2500,
    },
    examinationFindings: {
        type: String,
        trim: true,
        maxlength: 2000,
    },
    assessment: {
        type: String,
        trim: true,
        maxlength: 2000,
    },
    diagnosis: {
        type: String,
        trim: true,
        maxlength: 1500,
    },
    treatmentPlan: {
        type: String,
        trim: true,
        maxlength: 2000,
    },
    recommendations: {
        type: String,
        trim: true,
        maxlength: 2000,
    },
    patientInstructions: {
        type: String,
        trim: true,
        maxlength: 2000,
    },
    additionalInstructions: {
        type: String,
        trim: true,
        maxlength: 2000,
    },
    followUpRecommended: {
        type: Boolean,
        default: false,
    },
    followUpTimeframe: {
        type: String,
        trim: true,
        maxlength: 160,
    },
    additionalTestsRequired: {
        type: Boolean,
        default: false,
    },
    privateNotes: {
        type: String,
        trim: true,
        maxlength: 3000,
    },
    status: {
        type: String,
        enum: [...CONSULTATION_RECORD_STATUSES],
        default: "draft",
        required: true,
    },
    finalizedAt: {
        type: Date,
        default: null,
    },
    visibility: {
        type: String,
        enum: [...CARE_VISIBILITIES],
        default: "private",
        required: true,
        index: true,
    },
    sharedAt: {
        type: Date,
        default: null,
    },
    sharedBy: {
        type: Schema.Types.ObjectId,
        ref: "User",
        default: null,
    },
    auditHistory: {
        type: [ConsultationAuditSchema],
        default: [],
    },
    deletedAt: {
        type: Date,
        default: null,
        index: true,
    },
}, { timestamps: true });
ConsultationNoteSchema.index({
    patientId: 1,
    visibility: 1,
    deletedAt: 1,
    consultationDate: -1,
});
ConsultationNoteSchema.index({
    doctorId: 1,
    deletedAt: 1,
    consultationDate: -1,
});
export default mongoose.models
    .ConsultationNote ||
    mongoose.model("ConsultationNote", ConsultationNoteSchema);
//# sourceMappingURL=consultationNote.model.js.map