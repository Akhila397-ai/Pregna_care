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
                reminderTime: data.reminder?.reminderTime,
                lastSentFor: null,
                deliveryStatus: "pending",
                attempts: 0,
                lastAttemptAt: null,
                nextRetryAt: null,
                sentAt: null,
                leaseExpiresAt: null,
                lastError: null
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
        if (data.title !== undefined)
            $set.title = data.title;
        if (data.category !== undefined)
            $set.category = data.category;
        if (data.date !== undefined)
            $set.date = data.date;
        if (data.time === null) {
            $unset.time = 1;
        }
        else if (data.time !== undefined) {
            $set.time = data.time;
        }
        if (data.notes === null) {
            $unset.notes = 1;
        }
        else if (data.notes !== undefined) {
            $set.notes = data.notes;
        }
        if (data.reminder !== undefined) {
            $set["reminder.enabled"] = data.reminder.enabled;
            if (data.reminder.reminderTime !== undefined) {
                $set["reminder.reminderTime"] = data.reminder.reminderTime;
            }
            else if (!data.reminder.enabled) {
                $unset["reminder.reminderTime"] = 1;
            }
        }
        if (data.recurrence !== undefined) {
            $set["recurrence.frequency"] = data.recurrence.frequency;
            if (data.recurrence.endDate !== undefined) {
                $set["recurrence.endDate"] = data.recurrence.endDate;
            }
            else {
                $unset["recurrence.endDate"] = 1;
            }
        }
        if (data.resetReminderDelivery) {
            $set["reminder.deliveryStatus"] = "pending";
            $set["reminder.attempts"] = 0;
            $set["reminder.lastSentFor"] = null;
            $set["reminder.lastAttemptAt"] = null;
            $set["reminder.nextRetryAt"] = null;
            $set["reminder.sentAt"] = null;
            $set["reminder.leaseExpiresAt"] = null;
            $set["reminder.lastError"] = null;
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
                    completedAt: new Date(),
                    "reminder.leaseExpiresAt": null,
                    "reminder.nextRetryAt": null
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
                deletedAt: new Date(),
                "reminder.leaseExpiresAt": null,
                "reminder.nextRetryAt": null
            }
        });
        return result.modifiedCount > 0;
    }
    buildDueReminderEligibilityFilter(date, currentTime, now, maxAttempts) {
        return {
            date,
            "reminder.enabled": true,
            "reminder.reminderTime": {
                $lte: currentTime
            },
            "reminder.lastSentFor": {
                $ne: date
            },
            isCompleted: false,
            deletedAt: null,
            $and: [
                {
                    $or: [
                        { "reminder.attempts": { $exists: false } },
                        { "reminder.attempts": { $lt: maxAttempts } }
                    ]
                },
                {
                    $or: [
                        { "reminder.deliveryStatus": { $exists: false } },
                        {
                            "reminder.deliveryStatus": "pending",
                            $or: [
                                { "reminder.nextRetryAt": null },
                                { "reminder.nextRetryAt": { $exists: false } },
                                { "reminder.nextRetryAt": { $lte: now } }
                            ]
                        },
                        {
                            "reminder.deliveryStatus": "processing",
                            "reminder.leaseExpiresAt": { $lte: now }
                        }
                    ]
                }
            ]
        };
    }
    // FIND TASKS WITH DUE REMINDERS
    async findDueReminders(date, currentTime, now, maxAttempts, limit = 100) {
        return await scheduleItemModel
            .find(this.buildDueReminderEligibilityFilter(date, currentTime, now, maxAttempts))
            .sort({ "reminder.nextRetryAt": 1, "reminder.reminderTime": 1 })
            .limit(limit);
    }
    // ATOMICALLY CLAIM A REMINDER WITH PROCESSING LEASE
    async claimReminder(itemId, date, currentTime, now, leaseExpiresAt, maxAttempts) {
        if (!Types.ObjectId.isValid(itemId)) {
            return null;
        }
        return await scheduleItemModel.findOneAndUpdate({
            _id: new Types.ObjectId(itemId),
            ...this.buildDueReminderEligibilityFilter(date, currentTime, now, maxAttempts)
        }, {
            $set: {
                "reminder.deliveryStatus": "processing",
                "reminder.lastAttemptAt": now,
                "reminder.leaseExpiresAt": leaseExpiresAt
            },
            $inc: {
                "reminder.attempts": 1
            }
        }, {
            new: true
        });
    }
    // FINALIZE STUCK PROCESSING REMINDERS WHOSE LEASE EXPIRED AT MAX ATTEMPTS
    async recoverExpiredLeases(now, maxAttempts) {
        const result = await scheduleItemModel.updateMany({
            deletedAt: null,
            "reminder.deliveryStatus": "processing",
            "reminder.leaseExpiresAt": { $lte: now },
            "reminder.attempts": { $gte: maxAttempts }
        }, {
            $set: {
                "reminder.deliveryStatus": "failed",
                "reminder.nextRetryAt": null,
                "reminder.leaseExpiresAt": null,
                "reminder.lastError": "Processing lease expired after reaching maximum delivery attempts."
            }
        });
        return result.modifiedCount;
    }
    async markReminderSent(itemId, date, sentAt) {
        if (!Types.ObjectId.isValid(itemId)) {
            return false;
        }
        const result = await scheduleItemModel.updateOne({
            _id: new Types.ObjectId(itemId),
            deletedAt: null
        }, {
            $set: {
                "reminder.deliveryStatus": "sent",
                "reminder.lastSentFor": date,
                "reminder.sentAt": sentAt,
                "reminder.nextRetryAt": null,
                "reminder.leaseExpiresAt": null,
                "reminder.lastError": null
            }
        });
        return result.modifiedCount > 0;
    }
    async scheduleReminderRetry(itemId, expectedAttempt, nextRetryAt, errorMessage) {
        if (!Types.ObjectId.isValid(itemId)) {
            return false;
        }
        const result = await scheduleItemModel.updateOne({
            _id: new Types.ObjectId(itemId),
            deletedAt: null,
            "reminder.deliveryStatus": "processing",
            "reminder.attempts": expectedAttempt
        }, {
            $set: {
                "reminder.deliveryStatus": "pending",
                "reminder.nextRetryAt": nextRetryAt,
                "reminder.leaseExpiresAt": null,
                "reminder.lastError": errorMessage.slice(0, 500)
            }
        });
        return result.modifiedCount > 0;
    }
    async markReminderFailed(itemId, expectedAttempt, errorMessage) {
        if (!Types.ObjectId.isValid(itemId)) {
            return false;
        }
        const result = await scheduleItemModel.updateOne({
            _id: new Types.ObjectId(itemId),
            deletedAt: null,
            "reminder.deliveryStatus": "processing",
            "reminder.attempts": expectedAttempt
        }, {
            $set: {
                "reminder.deliveryStatus": "failed",
                "reminder.nextRetryAt": null,
                "reminder.leaseExpiresAt": null,
                "reminder.lastError": errorMessage.slice(0, 500)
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