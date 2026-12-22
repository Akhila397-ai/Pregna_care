import { Request, Response } from "express";
export interface INotificationController {
    getMyNotifications(req: Request, res: Response): Promise<void>;
    markAsRead(req: Request, res: Response): Promise<void>;
    markAllAsRead(req: Request, res: Response): Promise<void>;
    getPreferences(req: Request, res: Response): Promise<void>;
    updatePreferences(req: Request, res: Response): Promise<void>;
}
//# sourceMappingURL=INotification.controller.d.ts.map