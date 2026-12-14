var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
import { injectable } from "inversify";
import { Types } from "mongoose";
import NotificationModel from "../../../models/notification.model.js";
let NotificationRepository = class NotificationRepository {
    async create(data) {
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
    async findByUser(userId, limit = 40) {
        if (!Types.ObjectId.isValid(userId))
            return [];
        return await NotificationModel.find({
            userId: new Types.ObjectId(userId),
        })
            .sort({ createdAt: -1 })
            .limit(limit);
    }
    async markAsRead(notificationId, userId) {
        if (!Types.ObjectId.isValid(notificationId) || !Types.ObjectId.isValid(userId)) {
            return null;
        }
        return await NotificationModel.findOneAndUpdate({
            _id: new Types.ObjectId(notificationId),
            userId: new Types.ObjectId(userId),
        }, {
            $set: {
                isRead: true,
                readAt: new Date(),
            },
        }, { new: true });
    }
    async markAllAsRead(userId) {
        if (!Types.ObjectId.isValid(userId))
            return 0;
        const result = await NotificationModel.updateMany({ userId: new Types.ObjectId(userId), isRead: false }, { $set: { isRead: true, readAt: new Date() } });
        return result.modifiedCount;
    }
};
NotificationRepository = __decorate([
    injectable()
], NotificationRepository);
export { NotificationRepository };
//# sourceMappingURL=notification.repository.js.map