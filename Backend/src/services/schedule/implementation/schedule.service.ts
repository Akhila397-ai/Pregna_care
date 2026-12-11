
import "reflect-metadata";

import { injectable, inject } from "inversify";

import { TYPES } from "../../../container/types.js";

import type { IScheduleService } from "../interface/ISchedule.service.js";

import type {
    IScheduleRepository
} from "../../../repositories/schedule/interface/ISchedule.repository.js";

import {
    CreateScheduleItemDTO,
    ScheduleItemDTO,
    UpdateScheduleItemDTO
} from "../../../dtos/schedule.dto.js";

import { toScheduleItemDTO } from "../../../mapper/schedule.mapper.js";
import FollowUpRecommendationModel from "../../../models/followUpRecommendation.model.js";

import {
    NotFoundError,
    ValidationError
} from "../../../shared/errors/AppError.js";


const MAX_ITEMS_PER_DAY = 50;


// Sort tasks by date and time
const sortItems = (items: ScheduleItemDTO[]): ScheduleItemDTO[] => {
    return [...items].sort((a, b) => {
        const dateComparison = a.date.localeCompare(b.date);

        if (dateComparison !== 0) {
            return dateComparison;
        }

        if (a.time && b.time) {
            return a.time.localeCompare(b.time);
        }

        if (a.time) return -1;
        if (b.time) return 1;

        return 0;
    });
};


// Validate reminder configuration
const validateReminder = (
    reminder?: CreateScheduleItemDTO["reminder"]
): void => {
    if (!reminder) return;

    if (reminder.enabled && !reminder.reminderTime) {
        throw new ValidationError(
            "Reminder time is required when reminders are enabled."
        );
    }
};


// Validate recurrence configuration
const validateRecurrence = (
    recurrence: CreateScheduleItemDTO["recurrence"],
    taskDate: string
): void => {
    if (!recurrence) return;

    if (
        recurrence.frequency === "none" &&
        recurrence.endDate
    ) {
        throw new ValidationError(
            "End date is only allowed for recurring tasks."
        );
    }

    if (
        recurrence.endDate &&
        recurrence.endDate < taskDate
    ) {
        throw new ValidationError(
            "Recurrence end date cannot be before the task date."
        );
    }
};


@injectable()
export class ScheduleSevice implements IScheduleService {

    constructor(
        @inject(TYPES.ScheduleRepository)
        private scheduleRepository: IScheduleRepository
    ) {}


    // GET TASKS FOR SELECTED DATE
    async getItems(
        userId: string,
        date: string
    ): Promise<ScheduleItemDTO[]> {

        const items =
            await this.scheduleRepository.findByUserAndDate(
                userId,
                date
            );

        return sortItems(items.map(toScheduleItemDTO));
    }


    // GET TASKS BETWEEN TWO DATES
    async getItemsBetweenDates(
        userId: string,
        startDate: string,
        endDate: string
    ): Promise<ScheduleItemDTO[]> {

        if (startDate > endDate) {
            throw new ValidationError(
                "Start date cannot be after end date."
            );
        }

        const items =
            await this.scheduleRepository.findByUserBetweenDates(
                userId,
                startDate,
                endDate
            );

        return sortItems(items.map(toScheduleItemDTO));
    }


    // CREATE TASK
    async createItem(
        userId: string,
        dto: CreateScheduleItemDTO
    ): Promise<ScheduleItemDTO> {

        const count =
            await this.scheduleRepository.countByUserAndDate(
                userId,
                dto.date
            );

        if (count >= MAX_ITEMS_PER_DAY) {
            throw new ValidationError(
                `You can add up to ${MAX_ITEMS_PER_DAY} tasks per day.`
            );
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
    async updateItem(
        userId: string,
        itemId: string,
        dto: UpdateScheduleItemDTO
    ): Promise<ScheduleItemDTO> {

        const existing =
            await this.scheduleRepository.findByIdForUser(
                itemId,
                userId
            );

        if (!existing) {
            throw new NotFoundError("Task not found.");
        }

        // Check daily limit when moving task to another date
        if (dto.date && dto.date !== existing.date) {

            const count =
                await this.scheduleRepository.countByUserAndDate(
                    userId,
                    dto.date
                );

            if (count >= MAX_ITEMS_PER_DAY) {
                throw new ValidationError(
                    `You can add up to ${MAX_ITEMS_PER_DAY} tasks per day.`
                );
            }
        }

        if (dto.reminder !== undefined) {
            validateReminder(dto.reminder);
        }

        if (dto.recurrence !== undefined) {
            validateRecurrence(
                dto.recurrence,
                dto.date ?? existing.date
            );
        }

        const dateChanged =
            dto.date !== undefined && dto.date !== existing.date;
        const reminderEnabledChanged =
            dto.reminder !== undefined &&
            dto.reminder.enabled !== (existing.reminder?.enabled ?? false);
        const reminderTimeChanged =
            dto.reminder !== undefined &&
            dto.reminder.reminderTime !== existing.reminder?.reminderTime;

        const resetReminderDelivery =
            dateChanged || reminderEnabledChanged || reminderTimeChanged;

        const updated =
            await this.scheduleRepository.updateItem(
                itemId,
                userId,
                {
                    ...dto,
                    resetReminderDelivery
                }
            );

        if (!updated) {
            throw new NotFoundError("Task not found.");
        }

        if (existing.category === "follow_up" && existing.source === "doctor") {
            const nextCompleted = Boolean(updated.isCompleted);
            await FollowUpRecommendationModel.updateMany(
                {
                    scheduleItemId: existing._id,
                    deletedAt: null,
                    status: { $ne: "cancelled" },
                },
                {
                    $set: {
                        status: nextCompleted ? "completed" : "scheduled",
                        completedAt: nextCompleted ? new Date() : null,
                    },
                }
            ).catch(() => {});
        }

        return toScheduleItemDTO(updated);
    }


    // COMPLETE OR UNCOMPLETE TASK
    async toggleItem(
        userId: string,
        itemId: string
    ): Promise<ScheduleItemDTO> {

        const existing =
            await this.scheduleRepository.findByIdForUser(
                itemId,
                userId
            );

        if (!existing) {
            throw new NotFoundError("Task not found.");
        }

        const updated =
            await this.scheduleRepository.setCompleted(
                itemId,
                userId,
                !existing.isCompleted
            );

        if (!updated) {
            throw new NotFoundError("Task not found.");
        }

        if (existing.category === "follow_up" && existing.source === "doctor") {
            const nextCompleted = Boolean(updated.isCompleted);
            await FollowUpRecommendationModel.updateMany(
                {
                    scheduleItemId: existing._id,
                    deletedAt: null,
                    status: { $ne: "cancelled" },
                },
                {
                    $set: {
                        status: nextCompleted ? "completed" : "scheduled",
                        completedAt: nextCompleted ? new Date() : null,
                    },
                }
            ).catch(() => {});
        }

        return toScheduleItemDTO(updated);
    }


    // SOFT DELETE TASK
    async deleteItem(
        userId: string,
        itemId: string
    ): Promise<void> {

        const deleted =
            await this.scheduleRepository.deleteItem(
                itemId,
                userId
            );

        if (!deleted) {
            throw new NotFoundError("Task not found.");
        }
    }

}
