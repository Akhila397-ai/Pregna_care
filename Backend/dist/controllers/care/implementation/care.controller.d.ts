import "reflect-metadata";
import { Request, Response, NextFunction } from "express";
import type { ICareService } from "../../../services/care/interface/ICare.service.js";
import type { ICareController } from "../interface/ICare.controller.js";
export declare class CareController implements ICareController {
    private careService;
    constructor(careService: ICareService);
    getPatientCareOverview: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    getSharedConsultationForPatient: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    getSharedPrescriptionForPatient: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    getPrescriptionDocument: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    completeFollowUpAsPatient: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    scheduleFollowUpAsPatient: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    getDoctorConsultations: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    createConsultationNote: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    updateConsultationNote: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    shareConsultationNote: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    deleteConsultationNote: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    getDoctorPrescriptions: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    createPrescription: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    updatePrescription: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    sharePrescription: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    discontinuePrescription: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    uploadPrescriptionDocument: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    deletePrescription: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    getDoctorFollowUps: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    createFollowUp: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    updateFollowUp: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    shareFollowUp: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    deleteFollowUp: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    getPatientPregnancyCareTimeline: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    getDoctorPatientCareTimeline: (req: Request, res: Response, next: NextFunction) => Promise<void>;
}
//# sourceMappingURL=care.controller.d.ts.map