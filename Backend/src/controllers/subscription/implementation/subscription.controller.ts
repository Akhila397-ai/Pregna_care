import "reflect-metadata"
import { injectable, inject } from "inversify"
import { Request, Response } from "express"
import { ZodError } from "zod"
import {TYPES} from '../../../container/types.js';
import type { ISubscriptionService } from "../../../services/subscription/interface/ISubscription.service.js";
import { ISubscriptionController } from "../interface/ISubscription.controller.js";
import { HttpStatus } from "../../../constants/status.constant.js";
import { HttpResponse } from "../../../constants/messages.constant.js";
import { logger } from "../../../utils/logger.js";
import { AppError } from "../../../shared/errors/AppError.js";
import { log } from "node:console";


@injectable()
export class SubscriptionController implements ISubscriptionController{
    constructor(
        @inject(TYPES.SubscriptionService) private subscriptionService: ISubscriptionService
    ) {}

    getPlans = async(req: Request, res: Response): Promise<void> => {
       const requestId = req.id || "N/A";
       try {
        const data = await this.subscriptionService.getPlans();
        res.status(HttpStatus.OK).json({ success: true, data})
       } catch (error: unknown) {
        logger.error("subscriptionController.getPlans error:",error)
        this._handleError(res,error,requestId)
       } 
    }

    getMySubscription = async(req: Request, res: Response): Promise<void> => {
        const requestId  = req.id || "N/A";
        try {
            const data = await this.subscriptionService.getMySubscription(req.user!.userId)
            res.status(HttpStatus.OK).json({ success: true, data});
        } catch (error: unknown) {
            logger.error("subscriptionController.getMySubscription error:",error)
            this._handleError(res,error,requestId)
            
        }
    }

    createCheckout = async(req: Request, res: Response): Promise<void> =>  {
        const requestId = req.id || "N/A";
        try {
            const data = await this.subscriptionService.createCheckout(req.user!.userId, req.body.planId);
            res.status(HttpStatus.CREATED).json({success: true, data})
        } catch (error: unknown) {
            logger.error("suscriptionController.createCheckout error:",error)
            this._handleError(res,error,requestId)
            
        }
        
    }

    verifyPayment = async(req: Request, res: Response): Promise<void> =>  {

        const requestId = req.id || "N/A";
        try {
            const data = await this.subscriptionService.verifyPayment(req.user!.userId, req.body)
            res.status(HttpStatus.OK).json({ success: true, message:"Your premium subscription is now active" ,data})
        } catch (error: unknown) {
            logger.error("subscriptionController.verifyPayment error:",error)
            this._handleError(res,error,requestId)
            
        }
        
    }


private _handleError(res: Response, error: unknown, requestId: string): void {
    if (error instanceof ZodError) {
      const message = error.issues[0]?.message || "Validation error.";
      res.status(HttpStatus.BAD_REQUEST).json({ success: false, message, error: message, requestId });
      return;
    }
    if (error instanceof AppError) {
      res.status(error.statusCode).json({ success: false, message: error.message, error: error.message, requestId });
      return;
    }
    if (error instanceof Error) {
      res.status(HttpStatus.BAD_REQUEST).json({ success: false, message: error.message, error: error.message, requestId });
      return;
    }
    res.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: HttpResponse.SERVER_ERROR,
      error: HttpResponse.SERVER_ERROR,
      requestId,
    });
  }


}



