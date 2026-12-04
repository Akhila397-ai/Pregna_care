import "reflect-metadata";
import { Request, Response } from "express";
import type { IScheduleService } from "../../../services/schedule/interface/ISchedule.service.js";
import type { IScheduleController } from "../interface/ISchedule.controller.js";
export declare class ScheduleController implements IScheduleController {
    private scheduleService;
    constructor(scheduleService: IScheduleService);
    getItems: (req: Request, res: Response) => Promise<void>;
    getItemsBetweenDates: (req: Request, res: Response) => Promise<void>;
    createItems: (req: Request, res: Response) => Promise<void>;
    updateItems: (req: Request, res: Response) => Promise<void>;
    toggleItem: (req: Request, res: Response) => Promise<void>;
    deleteItems: (req: Request, res: Response) => Promise<void>;
    private _handleError;
}
//# sourceMappingURL=schedule.controller.d.ts.map