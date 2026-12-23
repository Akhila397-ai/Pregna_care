import { ISubscriptionPlanDocument } from "../../../models/subscriptionPlan.model.js";
import { CreatePlanData, ISubscriptionPlanRepository } from "../interface/ISubscriptionPlan.repository.js";
export declare class SubscriptionPlanRepository implements ISubscriptionPlanRepository {
    createPlan(data: CreatePlanData): Promise<ISubscriptionPlanDocument>;
    findActivePlans(): Promise<ISubscriptionPlanDocument[]>;
    findAllPlans(): Promise<ISubscriptionPlanDocument[]>;
    findPlanById(planId: string): Promise<ISubscriptionPlanDocument | null>;
    updatePlan(planId: string, data: Partial<CreatePlanData & {
        isActive: boolean;
    }>): Promise<ISubscriptionPlanDocument | null>;
}
//# sourceMappingURL=subscriptionPlan.repository.d.ts.map