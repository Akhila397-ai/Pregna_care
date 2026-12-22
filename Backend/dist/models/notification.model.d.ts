import mongoose, { Document } from "mongoose";
export declare const NOTIFICATION_TYPES: readonly ["TEST_REQUESTED", "TEST_REPORT_SUBMITTED", "REPORT_REVIEWED", "ADDITIONAL_INFO_REQUIRED", "APPOINTMENT_SCHEDULED", "APPOINTMENT_UPDATED", "CONSULTATION_SHARED", "PRESCRIPTION_SHARED", "FOLLOW_UP_RECOMMENDED", "PRIMARY_DOCTOR_REQUEST"];
export type NotificationType = (typeof NOTIFICATION_TYPES)[number];
export interface INotificationDocument extends Document {
    userId: mongoose.Types.ObjectId;
    type: NotificationType;
    title: string;
    message: string;
    url: string;
    metadata?: {
        testRequestId?: string;
        appointmentId?: string;
        consultationNoteId?: string;
        prescriptionId?: string;
        patientId?: string;
        doctorId?: string;
        primaryRequestId?: string;
    };
    isRead: boolean;
    readAt?: Date | null;
    createdAt: Date;
    updatedAt: Date;
}
declare const NotificationModel: mongoose.Model<INotificationDocument, {}, {}, {}, mongoose.Document<unknown, {}, INotificationDocument, {}, mongoose.DefaultSchemaOptions> & INotificationDocument & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}, any, INotificationDocument>;
export default NotificationModel;
//# sourceMappingURL=notification.model.d.ts.map