import { injectable } from "inversify";
import { Types, UpdateQuery } from "mongoose";
import scheduleItemModel, {IScheduleItemDocument} from "../../../models/scheduleItem.model.js";
import { CreateScheduleItemData, IScheduleRepository, UpdateScheduleItemData } from "../interface/ISchedule.repository.js";

const validIds = (...ids: string[]): boolean => ids.every((id) => Types.ObjectId.isValid(id));

const ownerFilter = (itemId: string, userId: string) => ({
  _id: new Types.ObjectId(itemId),
  userId: new Types.ObjectId(userId),
});

@injectable()
export class ScheduleRepository implements IScheduleRepository {
    async createitem(data: CreateScheduleItemData): Promise<IScheduleItemDocument> {
        return await scheduleItemModel.create({
            userId: new Types.ObjectId(data.userId),
            title: data.title,
            category: data.category,
            date: data.date,
            time: data.time,
            notes: data.notes,
        })
    }

    async findByUserAndDate(userId: string, date: string): Promise<IScheduleItemDocument[]> {
        if(!validIds(userId)) return [];
        return await scheduleItemModel.find({ userId: new Types.ObjectId(userId), date}).sort({ createdAt: 1})
    }

    async countByUserAndDate(userId: string, date: string): Promise<number> {
        if(!validIds(userId)) return 0;
        return await scheduleItemModel.countDocuments({ userId: new Types.ObjectId(userId), date});
    }

    async findByIdForUser(itemId: string, userId: string): Promise<IScheduleItemDocument | null> {
        if(!validIds(itemId, userId)) return null;
        return await scheduleItemModel.findOne(ownerFilter(itemId, userId));
    }

    async updateItem(itemId: string, userId: string, data: UpdateScheduleItemData): Promise<IScheduleItemDocument | null> {
        if(!validIds(itemId, userId)) return null;

        const $set: Record<string, unknown> = {};
        const $unset: Record<string, 1> = {};

        for(const [key, value] of Object.entries(data)){
            if(value === undefined) continue;
            if(value === null ) $unset[key] = 1;
            else $set[key] = value;
        }

        const update: UpdateQuery<IScheduleItemDocument> = {};
        if(Object.keys($set).length > 0) update.$set = $set;
        if(Object.keys($unset).length > 0) update.$unset = $unset;

        if(Object.keys(update).length === 0){
            return await scheduleItemModel.findOne(ownerFilter(itemId, userId))
        }

         return await scheduleItemModel.findOneAndUpdate(ownerFilter(itemId, userId), update, { new: true });
    }

    async setCompleted(itemId: string, userId: string, isCompleted: boolean): Promise<IScheduleItemDocument | null> {
        if(!validIds(itemId, userId)) return null;

        const update: UpdateQuery<IScheduleItemDocument> = isCompleted
        ? {$set: { isCompleted: true, completedAt: new Date()}}
        : {$set: { isCompleted: false}, $unset: { completedAt: 1}}

        return await scheduleItemModel.findOneAndUpdate(ownerFilter(itemId,userId),update, { new : true})
    }

    async deleteItem(itemId: string, userId: string): Promise<boolean> {
        if(!validIds(itemId, userId)) return false;
        const result = await scheduleItemModel.deleteOne(ownerFilter(itemId, userId));
        return result.deletedCount > 0;
    }
}