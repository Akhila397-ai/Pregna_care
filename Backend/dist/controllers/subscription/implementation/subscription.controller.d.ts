import "reflect-metadata";
import { Request, Response } from "express";
import type { ISubscriptionService } from "../../../services/subscription/interface/ISubscription.service.js";
import { ISubscriptionController } from "../interface/ISubscription.controller.js";
export declare class SubscriptionController implements ISubscriptionController {
    private subscriptionService;
    constructor(subscriptionService: ISubscriptionService);
    getPlans: (req: Request, res: Response) => Promise<void>;
    getMySubscription: (req: Request, res: Response) => Promise<void>;
    createCheckout: (req: Request, res: Response) => Promise<void>;
    verifyPayment: (req: Request, res: Response) => Promise<void>;
    private _handleError;
}
//# sourceMappingURL=subscription.controller.d.ts.map