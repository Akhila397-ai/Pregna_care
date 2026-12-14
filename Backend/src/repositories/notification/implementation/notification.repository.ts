import { injectable } from "inversify";
import { Types } from "mongoose";
import NotificationModel, {
  INotificationDocument,
} from "../../../models/notification.model.js";
import type {
  CreateNotificationRepoData,
  INotificationRepository,
} from "../interface/INotification.repository.js";

@injectable()
export class NotificationRepository implements INotificationRepository {
  async create(data: CreateNotificationRepoData): Promise<INotificationDocument> {
    return await NotificationModel.create({
      userId: new Types.ObjectId(data.userId),
      type: data.type,
      title: data.title,
      message: data.message,
      url: data.url,
      metadata: data.metadata,
      isRead: false,
      readAt: null,
    });
  }

  async findByUser(
    userId: string,
    limit = 40
  ): Promise<INotificationDocument[]> {
    if (!Types.ObjectId.isValid(userId)) return [];
    return await NotificationModel.find({
      userId: new Types.ObjectId(userId),
    })
      .sort({ createdAt: -1 })
      .limit(limit);
  }

  async markAsRead(
    notificationId: string,
    userId: string
  ): Promise<INotificationDocument | null> {
    if (!Types.ObjectId.isValid(notificationId) || !Types.ObjectId.isValid(userId)) {
      return null;
    }

    return await NotificationModel.findOneAndUpdate(
      {
        _id: new Types.ObjectId(notificationId),
        userId: new Types.ObjectId(userId),
      },
      {
        $set: {
          isRead: true,
          readAt: new Date(),
        },
      },
      { new: true }
    );
  }

  async markAllAsRead(userId: string): Promise<number> {
    if (!Types.ObjectId.isValid(userId)) return 0;

    const result = await NotificationModel.updateMany(
      { userId: new Types.ObjectId(userId), isRead: false },
      { $set: { isRead: true, readAt: new Date() } }
    );
    return result.modifiedCount;
  }
}
