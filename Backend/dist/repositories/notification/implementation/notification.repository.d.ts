import { INotificationDocument } from "../../../models/notification.model.js";
import type { CreateNotificationRepoData, INotificationRepository } from "../interface/INotification.repository.js";
export declare class NotificationRepository implements INotificationRepository {
    create(data: CreateNotificationRepoData): Promise<INotificationDocument>;
    findByUser(userId: string, limit?: number): Promise<INotificationDocument[]>;
    markAsRead(notificationId: string, userId: string): Promise<INotificationDocument | null>;
    markAllAsRead(userId: string): Promise<number>;
}
//# sourceMappingURL=notification.repository.d.ts.map