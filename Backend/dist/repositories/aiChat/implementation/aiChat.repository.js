var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
import { injectable } from "inversify";
import { Types } from "mongoose";
import aiChatModel from "../../../models/aiChat.model.js";
let AiChatRepository = class AiChatRepository {
    async create(data) {
        return await aiChatModel.create({
            userId: new Types.ObjectId(data.userId),
            title: data.title,
            messages: data.messages,
        });
    }
    async findByIdForUser(chatId, userId) {
        if (!Types.ObjectId.isValid(chatId) || !Types.ObjectId.isValid(userId))
            return null;
        return await aiChatModel.findOne({
            _id: new Types.ObjectId(chatId),
            userId: new Types.ObjectId(userId),
            isDeleted: false
        });
    }
    async listByUser(userId) {
        if (!Types.ObjectId.isValid(userId))
            return [];
        return await aiChatModel
            .find({ userId: new Types.ObjectId(userId), isDeleted: false })
            .select("title createdAt updatedAt")
            .sort({ updatedAt: -1 })
            .limit(50);
    }
    async appendMessages(chatId, userid, messages) {
        if (!Types.ObjectId.isValid(chatId) || !Types.ObjectId.isValid(userid))
            return null;
        return await aiChatModel.findOneAndUpdate({
            _id: new Types.ObjectId(chatId),
            userId: new Types.ObjectId(userid),
            isDeleted: false,
        }, { $push: { messages: { $each: messages } } }, { new: true });
    }
    async softDelete(chatId, userId) {
        if (!Types.ObjectId.isValid(chatId) || !Types.ObjectId.isValid(userId))
            return false;
        const result = await aiChatModel.updateOne({ _id: new Types.ObjectId(chatId), userId: new Types.ObjectId(userId), isDeleted: false }, { $set: { isDeleted: true } });
        return result.modifiedCount > 0;
    }
};
AiChatRepository = __decorate([
    injectable()
], AiChatRepository);
export { AiChatRepository };
//# sourceMappingURL=aiChat.repository.js.map