import { Request, Response } from "express";


export interface IAdminController {
  

    //user management
    getAllUsers(req: Request, res: Response):     Promise<void>;
    blockUser(req: Request, res: Response):      Promise<void>;
    unblockUser(req: Request, res: Response):    Promise<void>;
    deleteUser(req: Request, res: Response):     Promise<void>;

    //doctor management
    getAllDoctors(req: Request, res: Response):   Promise<void>;
    verifyDoctor(req: Request, res: Response): Promise<void>;
    approveDoctor(req: Request, res: Response):  Promise<void>;
    rejectDoctor(req: Request, res: Response):   Promise<void>;
    blockDoctor(req: Request, res: Response):    Promise<void>;
    unblockDoctor(req: Request, res: Response):  Promise<void>;
    deleteDoctor(req: Request, res: Response):   Promise<void>;
    getDoctorDocumentUrl(req: Request, res: Response): Promise<void>;
    getDoctorDocumentFile(req: Request, res: Response): Promise<void>;
    getDashboardStats(req: Request, res: Response): Promise<void>;

    // TestRequest monitoring
    getTestRequests(req: Request, res: Response): Promise<void>;
    getTestRequestById(req: Request, res: Response): Promise<void>;
    getTestRequestReportFile(req: Request, res: Response): Promise<void>;

    // Premium management
    getPremiumOverview(req: Request, res: Response): Promise<void>;
    getAllPlans(req: Request, res: Response): Promise<void>;
    createPlan(req: Request, res: Response): Promise<void>;
    updatePlan(req: Request, res: Response): Promise<void>;
    getSubscriptions(req: Request, res: Response): Promise<void>;

    // Analytics
    getUserGrowthAnalytics(req: Request, res: Response): Promise<void>;

}