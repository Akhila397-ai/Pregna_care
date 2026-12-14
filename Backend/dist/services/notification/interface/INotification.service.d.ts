import type { CreateNotificationInput, NotificationDTO } from "../../../dtos/notification.dto.js";
export interface NotifyUserResult {
    notification: NotificationDTO | null;
    pushDelivered: boolean;
}
export interface INotificationService {
    notifyUser(input: CreateNotificationInput): Promise<NotifyUserResult>;
    getUserNotifications(userId: string): Promise<{
        items: NotificationDTO[];
        unreadCount: number;
    }>;
    markAsRead(userId: string, notificationId: string): Promise<NotificationDTO>;
    markAllAsRead(userId: string): Promise<{
        updatedCount: number;
    }>;
}
//# sourceMappingURL=INotification.service.d.ts.map