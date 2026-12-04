import type { Request, Response } from "express";
import type { IPushSubscriptionService } from "../../../services/pushSubscription/interface/IPushSubscription.service.js";
import type { IPushSubscriptionController } from "../interface/IPushSubscription.controller.js";
export declare class PushSubscriptionController implements IPushSubscriptionController {
    private pushSubscriptionService;
    constructor(pushSubscriptionService: IPushSubscriptionService);
    subscribe: (req: Request, res: Response) => Promise<void>;
    unsubscribe: (req: Request, res: Response) => Promise<void>;
    sendTestNotification: (req: Request, res: Response) => Promise<void>;
}
//# sourceMappingURL=pushSubscription.controller.d.ts.map