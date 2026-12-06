import "reflect-metadata";
import { injectable, inject } from "inversify";
import { Request, Response, NextFunction } from "express";
import { TYPES } from "../../../container/types.js";
import type { IAiService } from "../../../services/ai/interface/IAi.service.js";
import { IAiController } from "../interface/IAi.controller.js";
import { HttpStatus } from "../../../constants/status.constant.js";
import { HttpResponse } from "../../../constants/messages.constant.js";

@injectable()
export class AiController implements IAiController {
  constructor(@inject(TYPES.AiService) private aiService: IAiService) {}

  sendMessage = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const data = await this.aiService.sendMessage(req.user!.userId, req.body);
      res.status(HttpStatus.OK).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  };

  getChats = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const data = await this.aiService.getChats(req.user!.userId);
      res.status(HttpStatus.OK).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  };

  getChat = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const data = await this.aiService.getChat(req.user!.userId, req.params.chatId as string);
      res.status(HttpStatus.OK).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  };

  deleteChat = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      await this.aiService.deleteChat(req.user!.userId, req.params.chatId as string);
      res.status(HttpStatus.OK).json({ success: true, message: HttpResponse.AI_CHAT_DELETED });
    } catch (error) {
      next(error);
    }
  };
}