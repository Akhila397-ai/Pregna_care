
import type { Request, Response } from "express";

export interface IPushSubscriptionController {
  subscribe(req: Request, res: Response): Promise<void>;
  unsubscribe(req: Request, res: Response): Promise<void>;
  sendTestNotification(
  req: Request,
  res: Response
): Promise<void>;
}
