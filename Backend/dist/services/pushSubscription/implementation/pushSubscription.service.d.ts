import type { IPushSubscriptionRepository, SavePushSubscriptionData } from "../../../repositories/pushSubscription/interface/IPushSubscription.repository.js";
import type { IPushSubscriptionService, PushNotificationPayload } from "../interface/IPushSubscription.service.js";
import type { IPushSubscriptionDocument } from "../../../models/pushSubscription.model.js";
export declare class PushSubscriptionService implements IPushSubscriptionService {
    private pushSubscriptionRepository;
    constructor(pushSubscriptionRepository: IPushSubscriptionRepository);
    subscribe(data: SavePushSubscriptionData): Promise<void>;
    getSubscriptions(userId: string): Promise<IPushSubscriptionDocument[]>;
    unsubscribe(userId: string, endpoint: string): Promise<void>;
    sendNotification(userId: string, payload: PushNotificationPayload): Promise<void>;
}
//# sourceMappingURL=pushSubscription.service.d.ts.map