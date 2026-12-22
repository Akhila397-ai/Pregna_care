import { Request, Response, NextFunction } from "express";
export declare const requireSubscription: (req: Request, res: Response, next: NextFunction) => Promise<void>;
export declare const isPremiumUser: ((req: Request, res: Response, next: NextFunction) => Promise<void>)[];
//# sourceMappingURL=subscription.middleware.d.ts.map