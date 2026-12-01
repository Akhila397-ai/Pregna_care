import ISubscriptionPlanDocumentModel, { ISubscriptionPlanDocument } from "../../../models/subscriptionPlan.model.js";
import { ISubscriptionDocument } from "../../../models/subscription.model.js";

export interface CreatePlanData {
    name: string;
    description?: string;
    price: number;
    currency?: string;
    durationDays: number;
    features?: string[];
};

export interface ISubscriptionPlanRepository {
    createPlan(data: CreatePlanData): Promise<ISubscriptionPlanDocument>;
    findActivePlans(): Promise<ISubscriptionPlanDocument[]>;
    findPlanById(planId: string): Promise<ISubscriptionPlanDocument | null>;
    updatePlan(planId: string, data: Partial<CreatePlanData & { isActive: boolean }>): Promise<ISubscriptionPlanDocument | null>;
}