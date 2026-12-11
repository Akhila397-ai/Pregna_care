import "reflect-metadata";
import { Request, Response, NextFunction } from "express";
import type { ITestRecordService } from "../../../services/testRecord/interface/ITestRecord.service.js";
import type { ITestRecordController } from "../interface/ITestRecord.controller.js";
export declare class TestRecordController implements ITestRecordController {
    private testRecordService;
    constructor(testRecordService: ITestRecordService);
    getAssignedPatients: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    createTest: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    getTests: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    getTestById: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    updateTest: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    updateTestStatus: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    uploadReport: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    getReport: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    deleteTest: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    getAdminOverview: (_req: Request, res: Response, next: NextFunction) => Promise<void>;
}
//# sourceMappingURL=testRecord.controller.d.ts.map