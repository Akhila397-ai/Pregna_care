var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
import "reflect-metadata";
import { injectable, inject } from "inversify";
import { TYPES } from "../../../container/types.js";
import { toScheduleItemDTO } from "../../../mapper/schedule.mapper.js";
import FollowUpRecommendationModel from "../../../models/followUpRecommendation.model.js";
import { NotFoundError, ValidationError } from "../../../shared/errors/AppError.js";
const MAX_ITEMS_PER_DAY = 50;
// Sort tasks by date and time
const sortItems = (items) => {
    return [...items].sort((a, b) => {
        const dateComparison = a.date.localeCompare(b.date);
        if (dateComparison !== 0) {
            return dateComparison;
        }
        if (a.time && b.time) {
            return a.time.localeCompare(b.time);
        }
        if (a.time)
            return -1;
        if (b.time)
            return 1;
        return 0;
    });
};
// Validate reminder configuration
const validateReminder = (reminder) => {
    if (!reminder)
        return;
    if (reminder.enabled && !reminder.reminderTime) {
        throw new ValidationError("Reminder time is required when reminders are enabled.");
    }
};
// Validate recurrence configuration
const validateRecurrence = (recurrence, taskDate) => {
    if (!recurrence)
        return;
    if (recurrence.frequency === "none" &&
        recurrence.endDate) {
        throw new ValidationError("End date is only allowed for recurring tasks.");
    }
    if (recurrence.endDate &&
        recurrence.endDate < taskDate) {
        throw new ValidationError("Recurrence end date cannot be before the task date.");
    }
};
let ScheduleSevice = class ScheduleSevice {
    scheduleRepository;
    constructor(scheduleRepository) {
        this.scheduleRepository = scheduleRepository;
    }
    // GET TASKS FOR SELECTED DATE
    async getItems(userId, date) {
        const items = await this.scheduleRepository.findByUserAndDate(userId, date);
        return sortItems(items.map(toScheduleItemDTO));
    }
    // GET TASKS BETWEEN TWO DATES
    async getItemsBetweenDates(userId, startDate, endDate) {
        if (startDate > endDate) {
            throw new ValidationError("Start date cannot be after end date.");
        }
        const items = await this.scheduleRepository.findByUserBetweenDates(userId, startDate, endDate);
        return sortItems(items.map(toScheduleItemDTO));
    }
    // CREATE TASK
    async createItem(userId, dto) {
        const count = await this.scheduleRepository.countByUserAndDate(userId, dto.date);
        if (count >= MAX_ITEMS_PER_DAY) {
            throw new ValidationError(`You can add up to ${MAX_ITEMS_PER_DAY} tasks per day.`);
        }
        validateReminder(dto.reminder);
        validateRecurrence(dto.recurrence, dto.date);
        const item = await this.scheduleRepository.createitem({
            userId,
            ...dto,
            reminder: {
                enabled: dto.reminder?.enabled ?? false,
                reminderTime: dto.reminder?.reminderTime
            },
            recurrence: {
                frequency: dto.recurrence?.frequency ?? "none",
                endDate: dto.recurrence?.endDate
            },
            source: "patient"
        });
        return toScheduleItemDTO(item);
    }
    // UPDATE TASK
    async updateItem(userId, itemId, dto) {
        const existing = await this.scheduleRepository.findByIdForUser(itemId, userId);
        if (!existing) {
            throw new NotFoundError("Task not found.");
        }
        // Check daily limit when moving task to another date
        if (dto.date && dto.date !== existing.date) {
            const count = await this.scheduleRepository.countByUserAndDate(userId, dto.date);
            if (count >= MAX_ITEMS_PER_DAY) {
                throw new ValidationError(`You can add up to ${MAX_ITEMS_PER_DAY} tasks per day.`);
            }
        }
        if (dto.reminder !== undefined) {
            validateReminder(dto.reminder);
        }
        if (dto.recurrence !== undefined) {
            validateRecurrence(dto.recurrence, dto.date ?? existing.date);
        }
        const dateChanged = dto.date !== undefined && dto.date !== existing.date;
        const reminderEnabledChanged = dto.reminder !== undefined &&
            dto.reminder.enabled !== (existing.reminder?.enabled ?? false);
        const reminderTimeChanged = dto.reminder !== undefined &&
            dto.reminder.reminderTime !== existing.reminder?.reminderTime;
        const resetReminderDelivery = dateChanged || reminderEnabledChanged || reminderTimeChanged;
        const updated = await this.scheduleRepository.updateItem(itemId, userId, {
            ...dto,
            resetReminderDelivery
        });
        if (!updated) {
            throw new NotFoundError("Task not found.");
        }
        if (existing.category === "follow_up" && existing.source === "doctor") {
            const nextCompleted = Boolean(updated.isCompleted);
            await FollowUpRecommendationModel.updateMany({
                scheduleItemId: existing._id,
                deletedAt: null,
                status: { $ne: "cancelled" },
            }, {
                $set: {
                    status: nextCompleted ? "completed" : "scheduled",
                    completedAt: nextCompleted ? new Date() : null,
                },
            }).catch(() => { });
        }
        return toScheduleItemDTO(updated);
    }
    // COMPLETE OR UNCOMPLETE TASK
    async toggleItem(userId, itemId) {
        const existing = await this.scheduleRepository.findByIdForUser(itemId, userId);
        if (!existing) {
            throw new NotFoundError("Task not found.");
        }
        const updated = await this.scheduleRepository.setCompleted(itemId, userId, !existing.isCompleted);
        if (!updated) {
            throw new NotFoundError("Task not found.");
        }
        if (existing.category === "follow_up" && existing.source === "doctor") {
            const nextCompleted = Boolean(updated.isCompleted);
            await FollowUpRecommendationModel.updateMany({
                scheduleItemId: existing._id,
                deletedAt: null,
                status: { $ne: "cancelled" },
            }, {
                $set: {
                    status: nextCompleted ? "completed" : "scheduled",
                    completedAt: nextCompleted ? new Date() : null,
                },
            }).catch(() => { });
        }
        return toScheduleItemDTO(updated);
    }
    // SOFT DELETE TASK
    async deleteItem(userId, itemId) {
        const deleted = await this.scheduleRepository.deleteItem(itemId, userId);
        if (!deleted) {
            throw new NotFoundError("Task not found.");
        }
    }
};
ScheduleSevice = __decorate([
    injectable(),
    __param(0, inject(TYPES.ScheduleRepository)),
    __metadata("design:paramtypes", [Object])
], ScheduleSevice);
export { ScheduleSevice };
//# sourceMappingURL=schedule.service.js.map