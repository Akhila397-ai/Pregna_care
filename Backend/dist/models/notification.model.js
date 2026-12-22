import mongoose, { Schema } from "mongoose";
export const NOTIFICATION_TYPES = [
    "TEST_REQUESTED",
    "TEST_REPORT_SUBMITTED",
    "REPORT_REVIEWED",
    "ADDITIONAL_INFO_REQUIRED",
    "APPOINTMENT_SCHEDULED",
    "APPOINTMENT_UPDATED",
    "CONSULTATION_SHARED",
    "PRESCRIPTION_SHARED",
    "FOLLOW_UP_RECOMMENDED",
    "PRIMARY_DOCTOR_REQUEST",
];
const NotificationSchema = new Schema({
    userId: {
        type: Schema.Types.ObjectId,
        ref: "User",
        required: true,
        index: true,
    },
    type: {
        type: String,
        enum: [...NOTIFICATION_TYPES],
        required: true,
    },
    title: {
        type: String,
        required: true,
        trim: true,
        maxlength: 160,
    },
    message: {
        type: String,
        required: true,
        trim: true,
        maxlength: 500,
    },
    url: {
        type: String,
        trim: true,
        default: "/dashboard/notifications",
    },
    metadata: {
        testRequestId: { type: String, trim: true },
        appointmentId: { type: String, trim: true },
        consultationNoteId: { type: String, trim: true },
        prescriptionId: { type: String, trim: true },
        patientId: { type: String, trim: true },
        doctorId: { type: String, trim: true },
        primaryRequestId: { type: String, trim: true },
    },
    isRead: {
        type: Boolean,
        default: false,
        index: true,
    },
    readAt: {
        type: Date,
        default: null,
    },
}, { timestamps: true });
NotificationSchema.index({ userId: 1, createdAt: -1 });
NotificationSchema.index({ userId: 1, isRead: 1, createdAt: -1 });
const NotificationModel = mongoose.models.Notification ||
    mongoose.model("Notification", NotificationSchema);
export default NotificationModel;
//# sourceMappingURL=notification.model.js.map