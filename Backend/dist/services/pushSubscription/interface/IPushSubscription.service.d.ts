import type { IPushSubscriptionDocument } from "../../../models/pushSubscription.model.js";
import type { SavePushSubscriptionData } from "../../../repositories/pushSubscription/interface/IPushSubscription.repository.js";
export interface PushNotificationPayload {
    title: string;
    body: string;
    url?: string;
}
export interface PushDeliveryResult {
    totalSubscriptions: number;
    deliveredCount: number;
    expiredRemovedCount: number;
    failedCount: number;
    errors: string[];
}
export interface IPushSubscriptionService {
    subscribe(data: SavePushSubscriptionData): Promise<void>;
    getSubscriptions(userId: string): Promise<IPushSubscriptionDocument[]>;
    unsubscribe(userId: string, endpoint: string): Promise<void>;
    sendNotification(userId: string, payload: PushNotificationPayload): Promise<PushDeliveryResult>;
}
//# sourceMappingURL=IPushSubscription.service.d.ts.map