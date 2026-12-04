import type { IPushSubscriptionDocument } from "../../../models/pushSubscription.model.js";
import type { IPushSubscriptionRepository, SavePushSubscriptionData } from "../interface/IPushSubscription.repository.js";
export declare class PushSubscriptionRepository implements IPushSubscriptionRepository {
    save(data: SavePushSubscriptionData): Promise<IPushSubscriptionDocument>;
    findByUserId(userId: string): Promise<IPushSubscriptionDocument[]>;
    deleteByEndpoint(userId: string, endpoint: string): Promise<boolean>;
}
//# sourceMappingURL=pushSubscription.repository.d.ts.map