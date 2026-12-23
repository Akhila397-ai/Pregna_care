var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
import { injectable } from "inversify";
import { Types } from "mongoose";
import subscriptionPlanModel from "../../../models/subscriptionPlan.model.js";
let SubscriptionPlanRepository = class SubscriptionPlanRepository {
    async createPlan(data) {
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
    async findActivePlans() {
        return await subscriptionPlanModel.find({ isActive: true }).sort({ price: 1 });
    }
    async findAllPlans() {
        return await subscriptionPlanModel.find({}).sort({ createdAt: -1 });
    }
    async findPlanById(planId) {
        if (!Types.ObjectId.isValid(planId))
            return null;
        return await subscriptionPlanModel.findById(planId);
    }
    async updatePlan(planId, data) {
        if (!Types.ObjectId.isValid(planId))
            return null;
        return await subscriptionPlanModel.findByIdAndUpdate(planId, data, { new: true });
    }
};
SubscriptionPlanRepository = __decorate([
    injectable()
], SubscriptionPlanRepository);
export { SubscriptionPlanRepository };
//# sourceMappingURL=subscriptionPlan.repository.js.map