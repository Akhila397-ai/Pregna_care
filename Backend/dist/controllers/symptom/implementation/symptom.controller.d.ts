import "reflect-metadata";
import { Request, Response, NextFunction } from "express";
import type { ISymptomService } from "../../../services/symptom/interface/ISymptom.service.js";
import type { ISymptomController } from "../interface/ISymptom.controller.js";
export declare class SymptomController implements ISymptomController {
    private symptomService;
    constructor(symptomService: ISymptomService);
    createSymptom: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    getSymptoms: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    getSymptomById: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    updateSymptom: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    deleteSymptom: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    getAnalytics: (req: Request, res: Response, next: NextFunction) => Promise<void>;
}
//# sourceMappingURL=symptom.controller.d.ts.map