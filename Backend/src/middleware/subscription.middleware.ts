import { Request, Response, NextFunction } from "express";
import { container } from "../container/index.js";
import { TYPES } from "../container/types.js";
import { ISubscriptionRepository } from "../repositories/subscription/interface/ISubscription.repository.js";
import { authenticate, authorizeRoles } from "./auth.middleware.js";
import { HttpStatus } from "../constants/status.constant.js";
import { HttpResponse } from "../constants/messages.constant.js";


export const requireSubscription = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user?.userId) {
      res.status(HttpStatus.UNAUTHORIZED).json({
        success: false,
        message: HttpResponse.UNAUTHORIZED,
        error: HttpResponse.UNAUTHORIZED,
      });
      return;
    }

    const subscriptionRepository = container.get<ISubscriptionRepository>(TYPES.SubscriptionRepository);
    const active = await subscriptionRepository.findActiveByUser(req.user.userId);

    if (!active) {
      res.status(HttpStatus.FORBIDDEN).json({
        success: false,
        message: HttpResponse.SUBSCRIPTION_REQUIRED,
        error: HttpResponse.SUBSCRIPTION_REQUIRED,
        code: "SUBSCRIPTION_REQUIRED",
      });
      return;
    }

    next();
  } catch (error) {
    next(error);
  }
};

// Use on premium routes: logged in + role user + active subscription.
export const isPremiumUser = [authenticate, authorizeRoles("user"), requireSubscription];