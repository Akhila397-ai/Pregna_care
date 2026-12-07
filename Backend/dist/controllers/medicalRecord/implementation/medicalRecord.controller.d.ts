import "reflect-metadata";
import { Request, Response, NextFunction } from "express";
import type { IMedicalRecordService } from "../../../services/medicalRecord/interface/IMedicalRecord.service.js";
import type { IMedicalRecordController } from "../interface/IMedicalRecord.controller.js";
export declare class MedicalRecordController implements IMedicalRecordController {
    private medicalRecordService;
    constructor(medicalRecordService: IMedicalRecordService);
    uploadRecord: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    getRecords: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    getPatientRecordsForDoctor: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    getRecordById: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    viewRecord: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    downloadRecord: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    private streamFile;
    deleteRecord: (req: Request, res: Response, next: NextFunction) => Promise<void>;
}
//# sourceMappingURL=medicalRecord.controller.d.ts.map