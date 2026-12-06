import { Request, Response, NextFunction } from "express";
export interface IAiController {
    sendMessage(req: Request, res: Response, next: NextFunction): Promise<void>;
    getChats(req: Request, res: Response, next: NextFunction): Promise<void>;
    getChat(req: Request, res: Response, next: NextFunction): Promise<void>;
    deleteChat(req: Request, res: Response, next: NextFunction): Promise<void>;
}
//# sourceMappingURL=IAi.controller.d.ts.map