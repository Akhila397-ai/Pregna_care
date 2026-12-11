import { Request, Response, NextFunction } from "express";
export interface ITestRecordController {
    getAssignedPatients(req: Request, res: Response, next: NextFunction): Promise<void>;
    createTest(req: Request, res: Response, next: NextFunction): Promise<void>;
    getTests(req: Request, res: Response, next: NextFunction): Promise<void>;
    getTestById(req: Request, res: Response, next: NextFunction): Promise<void>;
    updateTest(req: Request, res: Response, next: NextFunction): Promise<void>;
    updateTestStatus(req: Request, res: Response, next: NextFunction): Promise<void>;
    uploadReport(req: Request, res: Response, next: NextFunction): Promise<void>;
    getReport(req: Request, res: Response, next: NextFunction): Promise<void>;
    deleteTest(req: Request, res: Response, next: NextFunction): Promise<void>;
    getAdminOverview(req: Request, res: Response, next: NextFunction): Promise<void>;
}
//# sourceMappingURL=ITestRecord.controller.d.ts.map