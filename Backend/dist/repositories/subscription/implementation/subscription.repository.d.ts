import { CreateSubscriptionData, ISubscriptionRepository } from "../interface/ISubscription.repository.js";
import { ISubscriptionDocument } from "../../../models/subscription.model.js";
export declare class SubscriptionRepository implements ISubscriptionRepository {
    creatingPending(data: CreateSubscriptionData): Promise<ISubscriptionDocument>;
    findById(subscriptionId: string): Promise<ISubscriptionDocument | null>;
    findActiveByUser(userId: string): Promise<ISubscriptionDocument | null>;
    findByUser(userId: string): Promise<ISubscriptionDocument[]>;
    activate(subscriptionId: string, startDate: Date, endDate: Date): Promise<ISubscriptionDocument | null>;
    cancel(subscriptionId: string): Promise<ISubscriptionDocument | null>;
    markExpired(): Promise<number>;
}
//# sourceMappingURL=subscription.repository.d.ts.map