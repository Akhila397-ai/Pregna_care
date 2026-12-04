import { Request, Response } from "express";
export interface IScheduleController {
    getItems(req: Request, res: Response): Promise<void>;
    getItemsBetweenDates(req: Request, res: Response): Promise<void>;
    createItems(req: Request, res: Response): Promise<void>;
    updateItems(req: Request, res: Response): Promise<void>;
    toggleItem(req: Request, res: Response): Promise<void>;
    deleteItems(req: Request, res: Response): Promise<void>;
}
//# sourceMappingURL=ISchedule.controller.d.ts.map