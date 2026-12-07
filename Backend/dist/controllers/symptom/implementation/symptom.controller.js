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
import { symptomAnalyticsQuerySchema, symptomListQuerySchema, } from "../../../validators/symptom.validator.js";
let SymptomController = class SymptomController {
    symptomService;
    constructor(symptomService) {
        this.symptomService = symptomService;
    }
    createSymptom = async (req, res, next) => {
        try {
            const data = await this.symptomService.createSymptom(req.user.userId, req.body);
            res.status(HttpStatus.CREATED).json({
                success: true,
                message: HttpResponse.SYMPTOM_CREATED,
                data,
            });
        }
        catch (error) {
            next(error);
        }
    };
    getSymptoms = async (req, res, next) => {
        try {
            const query = symptomListQuerySchema.parse(req.query);
            const data = await this.symptomService.getSymptoms(req.user.userId, query);
            res.status(HttpStatus.OK).json({
                success: true,
                data,
            });
        }
        catch (error) {
            next(error);
        }
    };
    getSymptomById = async (req, res, next) => {
        try {
            const data = await this.symptomService.getSymptomById(req.user.userId, req.params.id);
            res.status(HttpStatus.OK).json({
                success: true,
                data,
            });
        }
        catch (error) {
            next(error);
        }
    };
    updateSymptom = async (req, res, next) => {
        try {
            const data = await this.symptomService.updateSymptom(req.user.userId, req.params.id, req.body);
            res.status(HttpStatus.OK).json({
                success: true,
                message: HttpResponse.SYMPTOM_UPDATED,
                data,
            });
        }
        catch (error) {
            next(error);
        }
    };
    deleteSymptom = async (req, res, next) => {
        try {
            await this.symptomService.deleteSymptom(req.user.userId, req.params.id);
            res.status(HttpStatus.OK).json({
                success: true,
                message: HttpResponse.SYMPTOM_DELETED,
            });
        }
        catch (error) {
            next(error);
        }
    };
    getAnalytics = async (req, res, next) => {
        try {
            const query = symptomAnalyticsQuerySchema.parse(req.query);
            const data = await this.symptomService.getAnalytics(req.user.userId, query);
            res.status(HttpStatus.OK).json({
                success: true,
                data,
            });
        }
        catch (error) {
            next(error);
        }
    };
};
SymptomController = __decorate([
    injectable(),
    __param(0, inject(TYPES.SymptomService)),
    __metadata("design:paramtypes", [Object])
], SymptomController);
export { SymptomController };
//# sourceMappingURL=symptom.controller.js.map