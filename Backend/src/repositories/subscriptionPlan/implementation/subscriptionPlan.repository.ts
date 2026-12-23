import { injectable } from "inversify";
import { Types } from "mongoose";
import subscriptionPlanModel, { ISubscriptionPlanDocument } from "../../../models/subscriptionPlan.model.js";
import { CreatePlanData, ISubscriptionPlanRepository } from "../interface/ISubscriptionPlan.repository.js";



@injectable()
export class SubscriptionPlanRepository implements ISubscriptionPlanRepository {
    async createPlan(data: CreatePlanData): Promise<ISubscriptionPlanDocument> {
       return await subscriptionPlanModel.create({
        name: data.name.trim(),
        description: data.description?.trim(),
        price: data.price,
        currency: data.currency,
        durationDays: data.durationDays,
        features: data.features ?? [],
        isActive: data.isActive ?? true,
       });
    }

    async findActivePlans(): Promise<ISubscriptionPlanDocument[]> {
        return await subscriptionPlanModel.find({ isActive: true }).sort({ price: 1 })
    }

    async findAllPlans(): Promise<ISubscriptionPlanDocument[]> {
        return await subscriptionPlanModel.find({}).sort({ createdAt: -1 });
    }

    async findPlanById(planId: string): Promise<ISubscriptionPlanDocument | null> {
        if (!Types.ObjectId.isValid(planId)) return null
        return await subscriptionPlanModel.findById(planId)
    }

    async updatePlan(planId: string, data: Partial<CreatePlanData & { isActive: boolean; }>): Promise<ISubscriptionPlanDocument | null> {
        if (!Types.ObjectId.isValid(planId)) return null;
        return await subscriptionPlanModel.findByIdAndUpdate(planId, data, { new: true })
    }
}