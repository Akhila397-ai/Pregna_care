var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
import { injectable } from "inversify";
import { Types } from "mongoose";
import scheduleItemModel from "../../../models/scheduleItem.model.js";
const validIds = (...ids) => ids.every((id) => Types.ObjectId.isValid(id));
const ownerFilter = (itemId, userId) => ({
    _id: new Types.ObjectId(itemId),
    userId: new Types.ObjectId(userId),
    deletedAt: null
});
let ScheduleRepository = class ScheduleRepository {
    // CREATE TASK
    async createitem(data) {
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
    async findByUserAndDate(userId, date) {
        if (!validIds(userId))
            return [];
        return await scheduleItemModel
            .find({
            userId: new Types.ObjectId(userId),
            date,
            deletedAt: null
        })
            .sort({ time: 1, createdAt: 1 });
    }
    // GET TASKS BETWEEN TWO DATES
    async findByUserBetweenDates(userId, startDate, endDate) {
        if (!validIds(userId))
            return [];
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
    async countByUserAndDate(userId, date) {
        if (!validIds(userId))
            return 0;
        return await scheduleItemModel.countDocuments({
            userId: new Types.ObjectId(userId),
            date,
            deletedAt: null
        });
    }
    // FIND TASK BY ID AND OWNER
    async findByIdForUser(itemId, userId) {
        if (!validIds(itemId, userId))
            return null;
        return await scheduleItemModel.findOne(ownerFilter(itemId, userId));
    }
    // UPDATE TASK
    async updateItem(itemId, userId, data) {
        if (!validIds(itemId, userId))
            return null;
        const $set = {};
        const $unset = {};
        for (const [key, value] of Object.entries(data)) {
            if (value === undefined)
                continue;
            if (value === null) {
                $unset[key] = 1;
            }
            else {
                $set[key] = value;
            }
        }
        const update = {};
        if (Object.keys($set).length > 0) {
            update.$set = $set;
        }
        if (Object.keys($unset).length > 0) {
            update.$unset = $unset;
        }
        if (Object.keys(update).length === 0) {
            return await scheduleItemModel.findOne(ownerFilter(itemId, userId));
        }
        return await scheduleItemModel.findOneAndUpdate(ownerFilter(itemId, userId), update, {
            new: true,
            runValidators: true
        });
    }
    // COMPLETE OR UNCOMPLETE TASK
    async setCompleted(itemId, userId, isCompleted) {
        if (!validIds(itemId, userId))
            return null;
        const update = isCompleted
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
        return await scheduleItemModel.findOneAndUpdate(ownerFilter(itemId, userId), update, {
            new: true
        });
    }
    // SOFT DELETE TASK
    async deleteItem(itemId, userId) {
        if (!validIds(itemId, userId))
            return false;
        const result = await scheduleItemModel.updateOne(ownerFilter(itemId, userId), {
            $set: {
                deletedAt: new Date()
            }
        });
        return result.modifiedCount > 0;
    }
    // FIND TASKS WITH DUE REMINDERS
    async findDueReminders(date, currentTime) {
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
    async claimReminder(itemId, date) {
        if (!Types.ObjectId.isValid(itemId)) {
            return false;
        }
        const result = await scheduleItemModel.updateOne({
            _id: new Types.ObjectId(itemId),
            date,
            "reminder.enabled": true,
            "reminder.lastSentFor": {
                $ne: date
            },
            isCompleted: false,
            deletedAt: null
        }, {
            $set: {
                "reminder.lastSentFor": date
            }
        });
        return result.modifiedCount > 0;
    }
};
ScheduleRepository = __decorate([
    injectable()
], ScheduleRepository);
export { ScheduleRepository };
//# sourceMappingURL=schedule.repository.js.map