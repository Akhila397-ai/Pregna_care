import "reflect-metadata";
import type { IScheduleService } from "../interface/ISchedule.service.js";
import type { IScheduleRepository } from "../../../repositories/schedule/interface/ISchedule.repository.js";
import { CreateScheduleItemDTO, ScheduleItemDTO, UpdateScheduleItemDTO } from "../../../dtos/schedule.dto.js";
export declare class ScheduleSevice implements IScheduleService {
    private scheduleRepository;
    constructor(scheduleRepository: IScheduleRepository);
    getItems(userId: string, date: string): Promise<ScheduleItemDTO[]>;
    getItemsBetweenDates(userId: string, startDate: string, endDate: string): Promise<ScheduleItemDTO[]>;
    createItem(userId: string, dto: CreateScheduleItemDTO): Promise<ScheduleItemDTO>;
    updateItem(userId: string, itemId: string, dto: UpdateScheduleItemDTO): Promise<ScheduleItemDTO>;
    toggleItem(userId: string, itemId: string): Promise<ScheduleItemDTO>;
    deleteItem(userId: string, itemId: string): Promise<void>;
}
//# sourceMappingURL=schedule.service.d.ts.map