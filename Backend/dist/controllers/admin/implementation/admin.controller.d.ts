import "reflect-metadata";
import { Request, Response } from "express";
import type { IAdminService } from "../../../services/admin/interface/IAdmin.service.js";
import { IAdminController } from "../interface/IAdmin.controller.js";
export declare class AdminController implements IAdminController {
    private adminService;
    constructor(adminService: IAdminService);
    private handleError;
    getAllUsers: (req: Request, res: Response) => Promise<void>;
    blockUser: (req: Request, res: Response) => Promise<void>;
    unblockUser: (req: Request, res: Response) => Promise<void>;
    deleteUser: (req: Request, res: Response) => Promise<void>;
    getAllDoctors: (req: Request, res: Response) => Promise<void>;
    verifyDoctor: (req: Request, res: Response) => Promise<void>;
    approveDoctor: (req: Request, res: Response) => Promise<void>;
    rejectDoctor: (req: Request, res: Response) => Promise<void>;
    blockDoctor: (req: Request, res: Response) => Promise<void>;
    unblockDoctor: (req: Request, res: Response) => Promise<void>;
    deleteDoctor: (req: Request, res: Response) => Promise<void>;
    getDoctorDocumentUrl: (req: Request, res: Response) => Promise<void>;
    getDoctorDocumentFile: (req: Request, res: Response) => Promise<void>;
    getDashboardStats: (req: Request, res: Response) => Promise<void>;
    getTestRequests: (req: Request, res: Response) => Promise<void>;
    getTestRequestById: (req: Request, res: Response) => Promise<void>;
    getTestRequestReportFile: (req: Request, res: Response) => Promise<void>;
    getPremiumOverview: (req: Request, res: Response) => Promise<void>;
    getAllPlans: (req: Request, res: Response) => Promise<void>;
    createPlan: (req: Request, res: Response) => Promise<void>;
    updatePlan: (req: Request, res: Response) => Promise<void>;
    getSubscriptions: (req: Request, res: Response) => Promise<void>;
    getUserGrowthAnalytics: (req: Request, res: Response) => Promise<void>;
}
//# sourceMappingURL=admin.controller.d.ts.map