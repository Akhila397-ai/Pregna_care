import { injectable } from "inversify";
import { Types } from "mongoose";
import aiChatModel, {IAiChatDocument, IAiMessage} from "../../../models/aiChat.model.js";
import { CreateAiChatData,IAiChatRepository } from "../interface/IAiChat.repository.js";

@injectable()
export class AiChatRepository implements IAiChatRepository {
    async create(data: CreateAiChatData): Promise<IAiChatDocument> {
    return await aiChatModel.create({
      userId: new Types.ObjectId(data.userId),
      title: data.title,
      messages: data.messages,
    });
  }
   async findByIdForUser(chatId: string, userId: string): Promise<IAiChatDocument | null> {
       if(!Types.ObjectId.isValid(chatId) || !Types.ObjectId.isValid(userId)) return null;
       return await aiChatModel.findOne({
        _id: new Types.ObjectId(chatId),
        userId: new Types.ObjectId(userId),
        isDeleted: false
       })
   }

   async listByUser(userId: string): Promise<IAiChatDocument[]> {
       if(!Types.ObjectId.isValid(userId)) return [];
       return await aiChatModel
       .find({ userId: new Types.ObjectId(userId), isDeleted: false})
       .select("title createdAt updatedAt")
       .sort({ updatedAt: -1})
       .limit(50)
   }

   async appendMessages(chatId: string, userid: string, messages: IAiMessage[]): Promise<IAiChatDocument | null> {
        if (!Types.ObjectId.isValid(chatId) || !Types.ObjectId.isValid(userid)) return null;
    return await aiChatModel.findOneAndUpdate(
      {
        _id: new Types.ObjectId(chatId),
        userId: new Types.ObjectId(userid),
        isDeleted: false,
      },
      { $push: { messages: { $each: messages } } },
      { new: true }
    );
   }

   async softDelete(chatId: string, userId: string): Promise<boolean> {
       if(!Types.ObjectId.isValid(chatId) || !Types.ObjectId.isValid(userId)) return false
       const result =  await aiChatModel.updateOne(
        {_id:new Types.ObjectId(chatId), userId: new Types.ObjectId(userId), isDeleted: false},
        {$set: {isDeleted: true}}
       )
       return result.modifiedCount > 0
   }
}