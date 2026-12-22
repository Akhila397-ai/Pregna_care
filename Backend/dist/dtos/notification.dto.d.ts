import type { NotificationType } from "../models/notification.model.js";
export interface NotificationDTO {
    id: string;
    userId: string;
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
    readAt?: string | null;
    createdAt: string;
}
export interface CreateNotificationInput {
    userId: string;
    type: NotificationType;
    title: string;
    message: string;
    url?: string;
    metadata?: {
        testRequestId?: string;
        appointmentId?: string;
        consultationNoteId?: string;
        prescriptionId?: string;
        patientId?: string;
        doctorId?: string;
        primaryRequestId?: string;
    };
    sendPush?: boolean;
    pushTitle?: string;
    pushBody?: string;
}
//# sourceMappingURL=notification.dto.d.ts.map