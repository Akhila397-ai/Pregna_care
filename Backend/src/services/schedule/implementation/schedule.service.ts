import "reflect-metadata"
import { injectable, inject } from "inversify"
import {TYPES} from "../../../container/types.js"
import type { IScheduleService } from "../interface/ISchedule.service.js"
import type { IScheduleRepository } from "../../../repositories/schedule/interface/ISchedule.repository.js"
import { toScheduleItemDTO } from "../../../mapper/schedule.mapper.js"
import { CreateScheduleItemDTO, ScheduleItemDTO, UpdateScheduleItemDTO } from "../../../dtos/schedule.dto.js"
import { NotFoundError, ValidationError } from "../../../shared/errors/AppError.js"



const MAX_ITEMS_PER_DAY = 50;

const sortItems = (items: ScheduleItemDTO[]): ScheduleItemDTO[] =>
  [...items].sort((a,b) => {
    if(a.time && b.time) return a.time.localeCompare(b.time);
    if(a.time) return -1;
    if(b.time) return -1;
    return 0;
  })

  @injectable()
  export class ScheduleSevice implements IScheduleService {
    constructor(@inject(TYPES.ScheduleRepository) private scheduleRepository: IScheduleRepository) {}

    async getItems(userId: string, date: string): Promise<ScheduleItemDTO[]> {
        const items = await this.scheduleRepository.findByUserAndDate(userId, date);
        return  sortItems(items.map(toScheduleItemDTO))
    }

    async createItem(userId: string, dto: CreateScheduleItemDTO): Promise<ScheduleItemDTO> {
        const count = await this.scheduleRepository.countByUserAndDate(userId,dto.date);
        if(count >= MAX_ITEMS_PER_DAY) {
            throw new ValidationError(`You can add up to ${MAX_ITEMS_PER_DAY} tasks per day.`)
        }

        const item = await this.scheduleRepository.createitem({ userId, ...dto})
        return toScheduleItemDTO(item)
    }

    async updateItem(userId: string, itemId: string, dto: UpdateScheduleItemDTO): Promise<ScheduleItemDTO> {
        const item = await this.scheduleRepository.updateItem(itemId,userId,dto);
        if(!item) throw new NotFoundError("Task not found")
            return toScheduleItemDTO(item)
    }

    async toggleItem(userId: string, itemId: string): Promise<ScheduleItemDTO> {
        const existing = await this.scheduleRepository.findByIdForUser(itemId,userId)
        if(!existing) throw new NotFoundError("Task not found")
        const updated = await this.scheduleRepository.setCompleted(itemId, userId, !existing.isCompleted);
        if(!updated) throw new NotFoundError("Task not found");
            return toScheduleItemDTO(updated)
        
    }
    async deleteItem(userId: string, itemId: string): Promise<void> {
        const deleted = await this.scheduleRepository.deleteItem(itemId, userId);
        if(!deleted) throw new NotFoundError("Task not found")
    }


  }