import { Request, Response } from "express";
export interface ISubscriptionController {
    getPlans(req: Request, res: Response): Promise<void>;
    getMySubscription(req: Request, res: Response): Promise<void>;
    createCheckout(req: Request, res: Response): Promise<void>;
    verifyPayment(req: Request, res: Response): Promise<void>;
}
//# sourceMappingURL=ISubscription.controller.d.ts.map