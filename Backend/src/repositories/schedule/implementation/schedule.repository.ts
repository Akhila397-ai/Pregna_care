
import { injectable } from "inversify";
import { Types, UpdateQuery } from "mongoose";

import scheduleItemModel, {
    IScheduleItemDocument
} from "../../../models/scheduleItem.model.js";

import {
    CreateScheduleItemData,
    IScheduleRepository,
    UpdateScheduleItemData
} from "../interface/ISchedule.repository.js";


const validIds = (...ids: string[]): boolean =>
    ids.every((id) => Types.ObjectId.isValid(id));


const ownerFilter = (itemId: string, userId: string) => ({
    _id: new Types.ObjectId(itemId),
    userId: new Types.ObjectId(userId),
    deletedAt: null
});


@injectable()
export class ScheduleRepository implements IScheduleRepository {

    // CREATE TASK
    async createitem(
        data: CreateScheduleItemData
    ): Promise<IScheduleItemDocument> {

        return await scheduleItemModel.create({
            userId: new Types.ObjectId(data.userId),

            title: data.title,
            category: data.category,
            date: data.date,
            time: data.time,
            notes: data.notes,

            reminder: {
                enabled: data.reminder?.enabled ?? false,
                reminderTime: data.reminder?.reminderTime
            },

            recurrence: {
                frequency: data.recurrence?.frequency ?? "none",
                endDate: data.recurrence?.endDate
            },

            source: data.source ?? "patient",

            isCompleted: false
        });
    }


    // GET TASKS FOR A PARTICULAR DATE
    async findByUserAndDate(
        userId: string,
        date: string
    ): Promise<IScheduleItemDocument[]> {

        if (!validIds(userId)) return [];

        return await scheduleItemModel
            .find({
                userId: new Types.ObjectId(userId),
                date,
                deletedAt: null
            })
            .sort({ time: 1, createdAt: 1 });
    }


    // GET TASKS BETWEEN TWO DATES
    async findByUserBetweenDates(
        userId: string,
        startDate: string,
        endDate: string
    ): Promise<IScheduleItemDocument[]> {

        if (!validIds(userId)) return [];

        return await scheduleItemModel
            .find({
                userId: new Types.ObjectId(userId),

                date: {
                    $gte: startDate,
                    $lte: endDate
                },

                deletedAt: null
            })
            .sort({ date: 1, time: 1, createdAt: 1 });
    }


    // COUNT TASKS FOR A PARTICULAR DATE
    async countByUserAndDate(
        userId: string,
        date: string
    ): Promise<number> {

        if (!validIds(userId)) return 0;

        return await scheduleItemModel.countDocuments({
            userId: new Types.ObjectId(userId),
            date,
            deletedAt: null
        });
    }


    // FIND TASK BY ID AND OWNER
    async findByIdForUser(
        itemId: string,
        userId: string
    ): Promise<IScheduleItemDocument | null> {

        if (!validIds(itemId, userId)) return null;

        return await scheduleItemModel.findOne(
            ownerFilter(itemId, userId)
        );
    }


    // UPDATE TASK
    async updateItem(
        itemId: string,
        userId: string,
        data: UpdateScheduleItemData
    ): Promise<IScheduleItemDocument | null> {

        if (!validIds(itemId, userId)) return null;

        const $set: Record<string, unknown> = {};
        const $unset: Record<string, 1> = {};

        for (const [key, value] of Object.entries(data)) {

            if (value === undefined) continue;

            if (value === null) {
                $unset[key] = 1;
            } else {
                $set[key] = value;
            }
        }

        const update: UpdateQuery<IScheduleItemDocument> = {};

        if (Object.keys($set).length > 0) {
            update.$set = $set;
        }

        if (Object.keys($unset).length > 0) {
            update.$unset = $unset;
        }

        if (Object.keys(update).length === 0) {
            return await scheduleItemModel.findOne(
                ownerFilter(itemId, userId)
            );
        }

        return await scheduleItemModel.findOneAndUpdate(
            ownerFilter(itemId, userId),
            update,
            {
                new: true,
                runValidators: true
            }
        );
    }


    // COMPLETE OR UNCOMPLETE TASK
    async setCompleted(
        itemId: string,
        userId: string,
        isCompleted: boolean
    ): Promise<IScheduleItemDocument | null> {

        if (!validIds(itemId, userId)) return null;

        const update: UpdateQuery<IScheduleItemDocument> =
            isCompleted
                ? {
                    $set: {
                        isCompleted: true,
                        completedAt: new Date()
                    }
                }
                : {
                    $set: {
                        isCompleted: false
                    },
                    $unset: {
                        completedAt: 1
                    }
                };

        return await scheduleItemModel.findOneAndUpdate(
            ownerFilter(itemId, userId),
            update,
            {
                new: true
            }
        );
    }


    // SOFT DELETE TASK
    async deleteItem(
        itemId: string,
        userId: string
    ): Promise<boolean> {

        if (!validIds(itemId, userId)) return false;

        const result = await scheduleItemModel.updateOne(
            ownerFilter(itemId, userId),
            {
                $set: {
                    deletedAt: new Date()
                }
            }
        );

        return result.modifiedCount > 0;
    }

    // FIND TASKS WITH DUE REMINDERS
async findDueReminders(
    date: string,
    currentTime: string
): Promise<IScheduleItemDocument[]> {
    return await scheduleItemModel.find({
        date,
        "reminder.enabled": true,
        "reminder.reminderTime": {
            $lte: currentTime
        },
        "reminder.lastSentFor": {
            $ne: date
        },
        isCompleted: false,
        deletedAt: null
    });
}


// ATOMICALLY CLAIM A REMINDER TO PREVENT DUPLICATES
async claimReminder(
    itemId: string,
    date: string
): Promise<boolean> {
    if (!Types.ObjectId.isValid(itemId)) {
        return false;
    }

    const result = await scheduleItemModel.updateOne(
        {
            _id: new Types.ObjectId(itemId),
            date,
            "reminder.enabled": true,
            "reminder.lastSentFor": {
                $ne: date
            },
            isCompleted: false,
            deletedAt: null
        },
        {
            $set: {
                "reminder.lastSentFor": date
            }
        }
    );

    return result.modifiedCount > 0;
}

}
