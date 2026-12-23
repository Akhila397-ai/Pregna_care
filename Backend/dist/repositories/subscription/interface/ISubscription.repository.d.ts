import { ISubscriptionDocument } from "../../../models/subscription.model.js";
import type { AdminPremiumOverviewDTO, AdminSubscriptionItemDTO, AdminSubscriptionsQueryDTO } from "../../../dtos/admin.dto.js";
export interface CreateSubscriptionData {
    userId: string;
    planId: string;
}
export interface ISubscriptionRepository {
    creatingPending(data: CreateSubscriptionData): Promise<ISubscriptionDocument>;
    findById(subscriptionId: string): Promise<ISubscriptionDocument | null>;
    findActiveByUser(userId: string): Promise<ISubscriptionDocument | null>;
    findByUser(userId: string): Promise<ISubscriptionDocument[]>;
    activate(subscriptionId: string, startDate: Date, endDate: Date): Promise<ISubscriptionDocument | null>;
    cancel(subscriptionId: string): Promise<ISubscriptionDocument | null>;
    markExpired(): Promise<number>;
    getAdminOverviewStats?(): Promise<AdminPremiumOverviewDTO>;
    findPaginatedForAdmin?(query: AdminSubscriptionsQueryDTO): Promise<{
        items: AdminSubscriptionItemDTO[];
        total: number;
    }>;
}
//# sourceMappingURL=ISubscription.repository.d.ts.map