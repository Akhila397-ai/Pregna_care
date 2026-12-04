
import {
    CreateScheduleItemDTO,
    ScheduleItemDTO,
    UpdateScheduleItemDTO
} from "../../../dtos/schedule.dto.js";

export interface IScheduleService {

    getItems(
        userId: string,
        date: string
    ): Promise<ScheduleItemDTO[]>;

    getItemsBetweenDates(
        userId: string,
        startDate: string,
        endDate: string
    ): Promise<ScheduleItemDTO[]>;

    createItem(
        userId: string,
        dto: CreateScheduleItemDTO
    ): Promise<ScheduleItemDTO>;

    updateItem(
        userId: string,
        itemId: string,
        dto: UpdateScheduleItemDTO
    ): Promise<ScheduleItemDTO>;

    toggleItem(
        userId: string,
        itemId: string
    ): Promise<ScheduleItemDTO>;

    deleteItem(
        userId: string,
        itemId: string
    ): Promise<void>;
    
}
