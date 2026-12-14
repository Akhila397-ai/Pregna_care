import "reflect-metadata";
import type { INotificationRepository } from "../../../repositories/notification/interface/INotification.repository.js";
import type { IPushSubscriptionService } from "../../pushSubscription/interface/IPushSubscription.service.js";
import type { CreateNotificationInput, NotificationDTO } from "../../../dtos/notification.dto.js";
import type { INotificationService, NotifyUserResult } from "../interface/INotification.service.js";
export declare class NotificationService implements INotificationService {
    private notificationRepository;
    private pushSubscriptionService?;
    constructor(notificationRepository: INotificationRepository, pushSubscriptionService?: IPushSubscriptionService | undefined);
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
//# sourceMappingURL=notification.service.d.ts.map