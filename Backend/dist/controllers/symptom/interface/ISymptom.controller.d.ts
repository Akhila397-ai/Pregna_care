import { Request, Response, NextFunction } from "express";
export interface ISymptomController {
    createSymptom(req: Request, res: Response, next: NextFunction): Promise<void>;
    getSymptoms(req: Request, res: Response, next: NextFunction): Promise<void>;
    getSymptomById(req: Request, res: Response, next: NextFunction): Promise<void>;
    updateSymptom(req: Request, res: Response, next: NextFunction): Promise<void>;
    deleteSymptom(req: Request, res: Response, next: NextFunction): Promise<void>;
    getAnalytics(req: Request, res: Response, next: NextFunction): Promise<void>;
}
//# sourceMappingURL=ISymptom.controller.d.ts.map