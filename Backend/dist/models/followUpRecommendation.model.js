import mongoose, { Schema } from "mongoose";
import { CARE_VISIBILITIES } from "./consultationNote.model.js";
export const FOLLOW_UP_STATUSES = [
    "pending",
    "scheduled",
    "completed",
    "cancelled",
];
const FollowUpRecommendationSchema = new Schema({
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
    },
    testRecordId: {
        type: Schema.Types.ObjectId,
        ref: "TestRecord",
        default: null,
    },
    consultationNoteId: {
        type: Schema.Types.ObjectId,
        ref: "ConsultationNote",
        default: null,
    },
    scheduleItemId: {
        type: Schema.Types.ObjectId,
        ref: "ScheduleItem",
        default: null,
        index: true,
    },
    title: {
        type: String,
        required: true,
        trim: true,
        maxlength: 160,
    },
    description: {
        type: String,
        trim: true,
        maxlength: 1500,
    },
    recommendedDate: {
        type: Date,
        default: null,
    },
    timeframe: {
        type: String,
        trim: true,
        maxlength: 120,
    },
    status: {
        type: String,
        enum: [...FOLLOW_UP_STATUSES],
        default: "pending",
        required: true,
        index: true,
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
    reminder: {
        enabled: {
            type: Boolean,
            default: false,
        },
        reminderTime: {
            type: String,
        },
    },
    completedAt: {
        type: Date,
        default: null,
    },
    cancelledAt: {
        type: Date,
        default: null,
    },
    deletedAt: {
        type: Date,
        default: null,
        index: true,
    },
}, { timestamps: true });
FollowUpRecommendationSchema.index({
    patientId: 1,
    visibility: 1,
    deletedAt: 1,
    recommendedDate: 1,
});
FollowUpRecommendationSchema.index({
    doctorId: 1,
    deletedAt: 1,
    createdAt: -1,
});
export default mongoose.models
    .FollowUpRecommendation ||
    mongoose.model("FollowUpRecommendation", FollowUpRecommendationSchema);
//# sourceMappingURL=followUpRecommendation.model.js.map