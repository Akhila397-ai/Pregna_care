import "reflect-metadata";
import { Request, Response } from "express";
import type { INotificationService } from "../../../services/notification/interface/INotification.service.js";
import type { INotificationController } from "../interface/INotification.controller.js";
export declare class NotificationController implements INotificationController {
    private notificationService;
    constructor(notificationService: INotificationService);
    private _handleError;
    getMyNotifications: (req: Request, res: Response) => Promise<void>;
    markAsRead: (req: Request, res: Response) => Promise<void>;
    markAllAsRead: (req: Request, res: Response) => Promise<void>;
    getPreferences: (req: Request, res: Response) => Promise<void>;
    updatePreferences: (req: Request, res: Response) => Promise<void>;
}
//# sourceMappingURL=notification.controller.d.ts.map