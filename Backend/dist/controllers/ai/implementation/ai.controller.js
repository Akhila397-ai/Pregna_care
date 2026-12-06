var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
import "reflect-metadata";
import { injectable, inject } from "inversify";
import { TYPES } from "../../../container/types.js";
import { HttpStatus } from "../../../constants/status.constant.js";
import { HttpResponse } from "../../../constants/messages.constant.js";
let AiController = class AiController {
    aiService;
    constructor(aiService) {
        this.aiService = aiService;
    }
    sendMessage = async (req, res, next) => {
        try {
            const data = await this.aiService.sendMessage(req.user.userId, req.body);
            res.status(HttpStatus.OK).json({ success: true, data });
        }
        catch (error) {
            next(error);
        }
    };
    getChats = async (req, res, next) => {
        try {
            const data = await this.aiService.getChats(req.user.userId);
            res.status(HttpStatus.OK).json({ success: true, data });
        }
        catch (error) {
            next(error);
        }
    };
    getChat = async (req, res, next) => {
        try {
            const data = await this.aiService.getChat(req.user.userId, req.params.chatId);
            res.status(HttpStatus.OK).json({ success: true, data });
        }
        catch (error) {
            next(error);
        }
    };
    deleteChat = async (req, res, next) => {
        try {
            await this.aiService.deleteChat(req.user.userId, req.params.chatId);
            res.status(HttpStatus.OK).json({ success: true, message: HttpResponse.AI_CHAT_DELETED });
        }
        catch (error) {
            next(error);
        }
    };
};
AiController = __decorate([
    injectable(),
    __param(0, inject(TYPES.AiService)),
    __metadata("design:paramtypes", [Object])
], AiController);
export { AiController };
//# sourceMappingURL=ai.controller.js.map