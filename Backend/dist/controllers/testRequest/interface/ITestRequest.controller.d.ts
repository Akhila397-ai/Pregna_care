import { Request, Response } from "express";
export interface ITestRequestController {
    createOrder(req: Request, res: Response): Promise<void>;
    getRequests(req: Request, res: Response): Promise<void>;
    getRequestById(req: Request, res: Response): Promise<void>;
    cancelRequest(req: Request, res: Response): Promise<void>;
    submitReport(req: Request, res: Response): Promise<void>;
    reviewRequest(req: Request, res: Response): Promise<void>;
}
//# sourceMappingURL=ITestRequest.controller.d.ts.map