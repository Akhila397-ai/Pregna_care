import type { IPushSubscriptionDocument } from "../../../models/pushSubscription.model.js";
export interface SavePushSubscriptionData {
    userId: string;
    endpoint: string;
    keys: {
        p256dh: string;
        auth: string;
    };
    expirationTime?: number | null;
    userAgent?: string;
}
export interface IPushSubscriptionRepository {
    save(data: SavePushSubscriptionData): Promise<IPushSubscriptionDocument>;
    findByUserId(userId: string): Promise<IPushSubscriptionDocument[]>;
    deleteByEndpoint(userId: string, endpoint: string): Promise<boolean>;
}
//# sourceMappingURL=IPushSubscription.repository.d.ts.map