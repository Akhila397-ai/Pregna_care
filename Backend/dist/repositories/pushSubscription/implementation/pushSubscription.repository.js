var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
import { injectable } from "inversify";
import { Types } from "mongoose";
import PushSubscription from "../../../models/pushSubscription.model.js";
let PushSubscriptionRepository = class PushSubscriptionRepository {
    async save(data) {
        if (!Types.ObjectId.isValid(data.userId)) {
            throw new Error("Invalid user ID");
        }
        return await PushSubscription.findOneAndUpdate({ endpoint: data.endpoint }, {
            $set: {
                userId: new Types.ObjectId(data.userId),
                endpoint: data.endpoint,
                keys: data.keys,
                expirationTime: data.expirationTime ?? null,
                userAgent: data.userAgent,
            },
        }, {
            new: true,
            upsert: true,
            runValidators: true,
            setDefaultsOnInsert: true,
        });
    }
    async findByUserId(userId) {
        if (!Types.ObjectId.isValid(userId)) {
            return [];
        }
        return await PushSubscription.find({
            userId: new Types.ObjectId(userId),
        });
    }
    async deleteByEndpoint(userId, endpoint) {
        if (!Types.ObjectId.isValid(userId)) {
            return false;
        }
        const result = await PushSubscription.deleteOne({
            userId: new Types.ObjectId(userId),
            endpoint,
        });
        return result.deletedCount > 0;
    }
};
PushSubscriptionRepository = __decorate([
    injectable()
], PushSubscriptionRepository);
export { PushSubscriptionRepository };
//# sourceMappingURL=pushSubscription.repository.js.map