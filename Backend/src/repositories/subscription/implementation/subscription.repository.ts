import { injectable } from "inversify";
import { Types } from "mongoose";
import subscriptionPlanModel, {ISubscriptionPlanDocument} from "../../../models/subscriptionPlan.model.js";
import { CreateSubscriptionData, ISubscriptionRepository } from "../interface/ISubscription.repository.js";
import subscriptionModel, { ISubscriptionDocument } from "../../../models/subscription.model.js";


const PLAN_FIELDS = "name description price currency durationDays features isActive";

@injectable()
export class SubscriptionRepository implements ISubscriptionRepository {
    async creatingPending(data: CreateSubscriptionData): Promise<ISubscriptionDocument> {
        return await subscriptionModel.create({
            userId: new Types.ObjectId(data.userId),
            planId: new Types.ObjectId(data.planId),
            status: "pending"
        });
    }

    async findById(subscriptionId: string): Promise<ISubscriptionDocument | null> {
        if(!Types.ObjectId.isValid(subscriptionId)) return null;
        return await subscriptionModel.findById(subscriptionId).populate("planId",PLAN_FIELDS)
    }

    async findActiveByUser(userId: string): Promise<ISubscriptionDocument | null> {
        if(!Types.ObjectId.isValid(userId)) return null;
        return await subscriptionModel.findOne({
            userId: new Types.ObjectId(userId),
            status: "active",
            endDate: { $gt: new Date() },
        })
        .populate("planId", PLAN_FIELDS)
        .sort({ endDate: -1})
    }

    async findByUser(userId: string): Promise<ISubscriptionDocument[]> {
        if(!Types.ObjectId.isValid(userId)) return [];
        return await subscriptionModel.find({ userId: new Types.ObjectId(userId)})
         .populate("planId", PLAN_FIELDS)
    }

    async activate(subscriptionId: string, startDate: Date, endDate: Date): Promise<ISubscriptionDocument | null> {
        if(! Types.ObjectId.isValid(subscriptionId)) return null;
        return await subscriptionModel.findByIdAndUpdate(
            subscriptionId,
            { status: "active", startDate, endDate},
            { new: true}
        ).populate("planId", PLAN_FIELDS)
    }

    async cancel(subscriptionId: string): Promise<ISubscriptionDocument | null> {
        if(!Types.ObjectId.isValid(subscriptionId)) return null;
        return await subscriptionModel.findByIdAndUpdate(
            subscriptionId,
            { status: "cancelled", cancelledAt: new Date()},
            { new: true}
        ).populate("planId",PLAN_FIELDS)
    }

    async markExpired(): Promise<number> {
        const result = await subscriptionModel.updateMany(
            { status: "active", endDate: { $lte: new Date()}},
            {status: "expired"}
        );
        return result.modifiedCount;
    }
}