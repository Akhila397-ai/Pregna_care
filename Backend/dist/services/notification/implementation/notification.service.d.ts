import "reflect-metadata";
import type { INotificationRepository } from "../../../repositories/notification/interface/INotification.repository.js";
import type { IUserRepository } from "../../../repositories/auth/interface/IUser.repository.js";
import type { IDoctorRepository } from "../../../repositories/doctor/interface/IDoctor.repository.js";
import type { IPushSubscriptionService } from "../../pushSubscription/interface/IPushSubscription.service.js";
import type { CreateNotificationInput, NotificationDTO } from "../../../dtos/notification.dto.js";
import type { INotificationService, NotificationPreferencesDTO, NotifyUserResult } from "../interface/INotification.service.js";
export declare class NotificationService implements INotificationService {
    private notificationRepository;
    private pushSubscriptionService?;
    private userRepository?;
    private doctorRepository?;
    constructor(notificationRepository: INotificationRepository, pushSubscriptionService?: IPushSubscriptionService | undefined, userRepository?: IUserRepository | undefined, doctorRepository?: IDoctorRepository | undefined);
    private _assertActiveRecipientAccess;
    notifyUser(input: CreateNotificationInput): Promise<NotifyUserResult>;
    getUserNotifications(userId: string): Promise<{
        items: NotificationDTO[];
        unreadCount: number;
    }>;
    markAsRead(userId: string, notificationId: string): Promise<NotificationDTO>;
    markAllAsRead(userId: string): Promise<{
        updatedCount: number;
    }>;
    getNotificationPreferences(userId: string): Promise<NotificationPreferencesDTO>;
    updateNotificationPreferences(userId: string, pushNotificationsEnabled: boolean): Promise<NotificationPreferencesDTO>;
}
//# sourceMappingURL=notification.service.d.ts.map