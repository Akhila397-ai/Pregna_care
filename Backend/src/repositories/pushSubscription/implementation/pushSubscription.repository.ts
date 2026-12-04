
import { injectable } from "inversify";
import { Types } from "mongoose";

import PushSubscription from "../../../models/pushSubscription.model.js";
import type { IPushSubscriptionDocument } from "../../../models/pushSubscription.model.js";

import type {
  IPushSubscriptionRepository,
  SavePushSubscriptionData,
} from "../interface/IPushSubscription.repository.js";

@injectable()
export class PushSubscriptionRepository
  implements IPushSubscriptionRepository
{
  async save(
    data: SavePushSubscriptionData
  ): Promise<IPushSubscriptionDocument> {
    if (!Types.ObjectId.isValid(data.userId)) {
      throw new Error("Invalid user ID");
    }

    return await PushSubscription.findOneAndUpdate(
      { endpoint: data.endpoint },
      {
        $set: {
          userId: new Types.ObjectId(data.userId),
          endpoint: data.endpoint,
          keys: data.keys,
          expirationTime: data.expirationTime ?? null,
          userAgent: data.userAgent,
        },
      },
      {
        new: true,
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      }
    );
  }

  async findByUserId(
    userId: string
  ): Promise<IPushSubscriptionDocument[]> {
    if (!Types.ObjectId.isValid(userId)) {
      return [];
    }

    return await PushSubscription.find({
      userId: new Types.ObjectId(userId),
    });
  }

  async deleteByEndpoint(
    userId: string,
    endpoint: string
  ): Promise<boolean> {
    if (!Types.ObjectId.isValid(userId)) {
      return false;
    }

    const result = await PushSubscription.deleteOne({
      userId: new Types.ObjectId(userId),
      endpoint,
    });

    return result.deletedCount > 0;
  }
}
