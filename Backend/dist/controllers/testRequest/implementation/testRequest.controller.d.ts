import "reflect-metadata";
import { Request, Response } from "express";
import type { ITestRequestService } from "../../../services/testRequest/interface/ITestRequest.service.js";
import type { ITestRequestController } from "../interface/ITestRequest.controller.js";
export declare class TestRequestController implements ITestRequestController {
    private testRequestService;
    constructor(testRequestService: ITestRequestService);
    private _handleError;
    createOrder: (req: Request, res: Response) => Promise<void>;
    getRequests: (req: Request, res: Response) => Promise<void>;
    getRequestById: (req: Request, res: Response) => Promise<void>;
    cancelRequest: (req: Request, res: Response) => Promise<void>;
    submitReport: (req: Request, res: Response) => Promise<void>;
    reviewRequest: (req: Request, res: Response) => Promise<void>;
}
//# sourceMappingURL=testRequest.controller.d.ts.map