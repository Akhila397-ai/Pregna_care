import { Request, Response, NextFunction } from "express";
export interface IMedicalRecordController {
    uploadRecord(req: Request, res: Response, next: NextFunction): Promise<void>;
    getRecords(req: Request, res: Response, next: NextFunction): Promise<void>;
    getPatientRecordsForDoctor(req: Request, res: Response, next: NextFunction): Promise<void>;
    getRecordById(req: Request, res: Response, next: NextFunction): Promise<void>;
    viewRecord(req: Request, res: Response, next: NextFunction): Promise<void>;
    downloadRecord(req: Request, res: Response, next: NextFunction): Promise<void>;
    deleteRecord(req: Request, res: Response, next: NextFunction): Promise<void>;
}
//# sourceMappingURL=IMedicalRecord.controller.d.ts.map