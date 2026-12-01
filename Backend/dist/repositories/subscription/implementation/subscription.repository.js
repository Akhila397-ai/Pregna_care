var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
import { injectable } from "inversify";
import { Types } from "mongoose";
import subscriptionModel from "../../../models/subscription.model.js";
const PLAN_FIELDS = "name description price currency durationDays features isActive";
let SubscriptionRepository = class SubscriptionRepository {
    async creatingPending(data) {
        return await subscriptionModel.create({
            userId: new Types.ObjectId(data.userId),
            planId: new Types.ObjectId(data.planId),
            status: "pending"
        });
    }
    async findById(subscriptionId) {
        if (!Types.ObjectId.isValid(subscriptionId))
            return null;
        return await subscriptionModel.findById(subscriptionId).populate("planId", PLAN_FIELDS);
    }
    async findActiveByUser(userId) {
        if (!Types.ObjectId.isValid(userId))
            return null;
        return await subscriptionModel.findOne({
            userId: new Types.ObjectId(userId),
            status: "active",
            endDate: { $gt: new Date() },
        })
            .populate("planId", PLAN_FIELDS)
            .sort({ endDate: -1 });
    }
    async findByUser(userId) {
        if (!Types.ObjectId.isValid(userId))
            return [];
        return await subscriptionModel.find({ userId: new Types.ObjectId(userId) })
            .populate("planId", PLAN_FIELDS);
    }
    async activate(subscriptionId, startDate, endDate) {
        if (!Types.ObjectId.isValid(subscriptionId))
            return null;
        return await subscriptionModel.findByIdAndUpdate(subscriptionId, { status: "active", startDate, endDate }, { new: true }).populate("planId", PLAN_FIELDS);
    }
    async cancel(subscriptionId) {
        if (!Types.ObjectId.isValid(subscriptionId))
            return null;
        return await subscriptionModel.findByIdAndUpdate(subscriptionId, { status: "cancelled", cancelledAt: new Date() }, { new: true }).populate("planId", PLAN_FIELDS);
    }
    async markExpired() {
        const result = await subscriptionModel.updateMany({ status: "active", endDate: { $lte: new Date() } }, { status: "expired" });
        return result.modifiedCount;
    }
};
SubscriptionRepository = __decorate([
    injectable()
], SubscriptionRepository);
export { SubscriptionRepository };
//# sourceMappingURL=subscription.repository.js.map