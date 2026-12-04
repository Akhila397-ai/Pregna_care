var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
import "reflect-metadata";
import { injectable, inject } from "inversify";
import { TYPES } from "../../../container/types.js";
import { toSubscriptionDTO, toSubscriptionPlanDTO } from "../../../mapper/subscription.mapper.js";
import { ConflictError, NotFoundError, ValidationError } from "../../../shared/errors/AppError.js";
const DAY_MS = 24 * 60 * 60 * 1000;
let SubscriptionService = class SubscriptionService {
    planRepository;
    subscriptionRepository;
    paymentRepository;
    paymentGateway;
    constructor(planRepository, subscriptionRepository, paymentRepository, paymentGateway) {
        this.planRepository = planRepository;
        this.subscriptionRepository = subscriptionRepository;
        this.paymentRepository = paymentRepository;
        this.paymentGateway = paymentGateway;
    }
    async getPlans() {
        const plans = await this.planRepository.findActivePlans();
        return plans.map(toSubscriptionPlanDTO);
    }
    async getMySubscription(userId) {
        const active = await this.subscriptionRepository.findActiveByUser(userId);
        return {
            isPremium: !!active,
            subscription: active ? toSubscriptionDTO(active) : null,
        };
    }
    async createCheckout(userId, planId) {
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
    async verifyPayment(userId, dto) {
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
        await this.paymentRepository.markPaid(dto.razorpayOrderId, dto.razorpayPaymentId, dto.razorpaySignature);
        const subscription = await this.subscriptionRepository.findById(payment.subscriptionId.toString());
        if (!subscription) {
            throw new NotFoundError("Subscription not found for this payment.");
        }
        const plan = subscription.planId;
        const startDate = new Date();
        const endDate = new Date(startDate.getTime() + plan.durationDays * DAY_MS);
        await this.subscriptionRepository.activate(subscription._id.toString(), startDate, endDate);
        return this.getMySubscription(userId);
    }
};
SubscriptionService = __decorate([
    injectable(),
    __param(0, inject(TYPES.SubscriptionPlanRepository)),
    __param(1, inject(TYPES.SubscriptionRepository)),
    __param(2, inject(TYPES.PaymentRepository)),
    __param(3, inject(TYPES.PaymentGateway)),
    __metadata("design:paramtypes", [Object, Object, Object, Object])
], SubscriptionService);
export { SubscriptionService };
//# sourceMappingURL=subscription.service.js.map