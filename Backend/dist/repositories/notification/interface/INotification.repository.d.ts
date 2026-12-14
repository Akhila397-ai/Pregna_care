import type { INotificationDocument, NotificationType } from "../../../models/notification.model.js";
export interface CreateNotificationRepoData {
    userId: string;
    type: NotificationType;
    title: string;
    message: string;
    url: string;
    metadata?: {
        testRequestId?: string;
        appointmentId?: string;
        patientId?: string;
        doctorId?: string;
    };
}
export interface INotificationRepository {
    create(data: CreateNotificationRepoData): Promise<INotificationDocument>;
    findByUser(userId: string, limit?: number): Promise<INotificationDocument[]>;
    markAsRead(notificationId: string, userId: string): Promise<INotificationDocument | null>;
    markAllAsRead(userId: string): Promise<number>;
}
//# sourceMappingURL=INotification.repository.d.ts.map