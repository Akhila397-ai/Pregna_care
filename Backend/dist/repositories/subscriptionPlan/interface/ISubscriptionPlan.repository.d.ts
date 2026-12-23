import { ISubscriptionPlanDocument } from "../../../models/subscriptionPlan.model.js";
export interface CreatePlanData {
    name: string;
    description?: string;
    price: number;
    currency?: string;
    durationDays: number;
    features?: string[];
    isActive?: boolean;
}
export interface ISubscriptionPlanRepository {
    createPlan(data: CreatePlanData): Promise<ISubscriptionPlanDocument>;
    findActivePlans(): Promise<ISubscriptionPlanDocument[]>;
    findAllPlans?(): Promise<ISubscriptionPlanDocument[]>;
    findPlanById(planId: string): Promise<ISubscriptionPlanDocument | null>;
    updatePlan(planId: string, data: Partial<CreatePlanData & {
        isActive: boolean;
    }>): Promise<ISubscriptionPlanDocument | null>;
}
//# sourceMappingURL=ISubscriptionPlan.repository.d.ts.map