import "reflect-metadata";
import { Request, Response, NextFunction } from "express";
import type { IAiService } from "../../../services/ai/interface/IAi.service.js";
import { IAiController } from "../interface/IAi.controller.js";
export declare class AiController implements IAiController {
    private aiService;
    constructor(aiService: IAiService);
    sendMessage: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    getChats: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    getChat: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    deleteChat: (req: Request, res: Response, next: NextFunction) => Promise<void>;
}
//# sourceMappingURL=ai.controller.d.ts.map