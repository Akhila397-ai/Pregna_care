import "reflect-metadata";
import { injectable, inject } from "inversify";
import { TYPES } from "../../../container/types.js";
import type { ISubscriptionService } from "../interface/ISubscription.service.js";
import type { ISubscriptionPlanRepository } from "../../../repositories/subscriptionPlan/interface/ISubscriptionPlan.repository.js";
import type { ISubscriptionRepository } from "../../../repositories/subscription/interface/ISubscription.repository.js";
import type { IPaymentRepository } from "../../../repositories/payment/interface/IPayment.repository.js";
import type { IPaymentGateway } from "../../payment/interface/IPaymentGateway.service.js";
import { ISubscriptionPlanDocument } from "../../../models/subscriptionPlan.model.js";
import { toSubscriptionDTO, toSubscriptionPlanDTO } from "../../../mapper/subscription.mapper.js";
import {
  CheckoutResponseDTO,
  MySubscriptionDTO,
  SubscriptionPlanDTO,
  VerifyPaymentDTO,
} from "../../../dtos/subscription.dto.js";
import { ConflictError, NotFoundError, ValidationError } from "../../../shared/errors/AppError.js";

const DAY_MS = 24 * 60 * 60 * 1000;

@injectable()
export class SubscriptionService implements ISubscriptionService {
  constructor(
    @inject(TYPES.SubscriptionPlanRepository) private planRepository: ISubscriptionPlanRepository,
    @inject(TYPES.SubscriptionRepository) private subscriptionRepository: ISubscriptionRepository,
    @inject(TYPES.PaymentRepository) private paymentRepository: IPaymentRepository,
    @inject(TYPES.PaymentGateway) private paymentGateway: IPaymentGateway
  ) {}

  async getPlans(): Promise<SubscriptionPlanDTO[]> {
    const plans = await this.planRepository.findActivePlans();
    return plans.map(toSubscriptionPlanDTO);
  }

  async getMySubscription(userId: string): Promise<MySubscriptionDTO> {
    const active = await this.subscriptionRepository.findActiveByUser(userId);
    return {
      isPremium: !!active,
      subscription: active ? toSubscriptionDTO(active) : null,
    };
  }

  async createCheckout(userId: string, planId: string): Promise<CheckoutResponseDTO> {
    const plan = await this.planRepository.findPlanById(planId);
    if (!plan || !plan.isActive) {
      throw new NotFoundError("This plan is not available.");
    }

    const existing = await this.subscriptionRepository.findActiveByUser(userId);
    if (existing) {
      throw new ConflictError("You already have an active subscription.");
    }

    const subscription = await this.subscriptionRepository.creatingPending({ userId, planId });
    const subscriptionId = subscription._id.toString();

    const order = await this.paymentGateway.createOrder({
      amount: plan.price,
      currency: plan.currency,
      reciept: subscriptionId,
      notes: { userId, subscriptionId, planId },
    });

    await this.paymentRepository.createPayment({
      userId,
      subscriptionId,
      orderId: order.orderid,
      amount: plan.price,
      currency: plan.currency,
    });

    return {
      orderId: order.orderid,
      amount: order.amount,
      currency: order.currency,
      keyId: this.paymentGateway.getPublicKey(),
      subscriptionId,
      planName: plan.name
    };
  }

  async verifyPayment(userId: string, dto: VerifyPaymentDTO): Promise<MySubscriptionDTO> {
    const payment = await this.paymentRepository.findByOrderId(dto.razorpayOrderId);
    if (!payment || payment.userId.toString() !== userId) {
      throw new NotFoundError("We couldn't find this payment.");
    }

    // Idempotent: a repeated verify call for an already paid order is a no-op.
    if (payment.status === "paid") {
      return this.getMySubscription(userId);
    }

    const isValid = this.paymentGateway.verifySignature({
      orderId: dto.razorpayOrderId,
      paymentId: dto.razorpayPaymentId,
      signature: dto.razorpaySignature,
    });

    if (!isValid) {
      await this.paymentRepository.markFailed(dto.razorpayOrderId);
      throw new ValidationError("Payment verification failed. Please contact support if money was deducted.");
    }

    await this.paymentRepository.markPaid(
      dto.razorpayOrderId,
      dto.razorpayPaymentId,
      dto.razorpaySignature
    );

    const subscription = await this.subscriptionRepository.findById(payment.subscriptionId.toString());
    if (!subscription) {
      throw new NotFoundError("Subscription not found for this payment.");
    }

    const plan = subscription.planId as unknown as ISubscriptionPlanDocument;
    const startDate = new Date();
    const endDate = new Date(startDate.getTime() + plan.durationDays * DAY_MS);

    await this.subscriptionRepository.activate(subscription._id.toString(), startDate, endDate);

    return this.getMySubscription(userId);
  }
}