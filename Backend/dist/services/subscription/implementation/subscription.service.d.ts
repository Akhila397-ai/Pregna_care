import "reflect-metadata";
import type { ISubscriptionService } from "../interface/ISubscription.service.js";
import type { ISubscriptionPlanRepository } from "../../../repositories/subscriptionPlan/interface/ISubscriptionPlan.repository.js";
import type { ISubscriptionRepository } from "../../../repositories/subscription/interface/ISubscription.repository.js";
import type { IPaymentRepository } from "../../../repositories/payment/interface/IPayment.repository.js";
import type { IPaymentGateway } from "../../payment/interface/IPaymentGateway.service.js";
import { CheckoutResponseDTO, MySubscriptionDTO, SubscriptionPlanDTO, VerifyPaymentDTO } from "../../../dtos/subscription.dto.js";
export declare class SubscriptionService implements ISubscriptionService {
    private planRepository;
    private subscriptionRepository;
    private paymentRepository;
    private paymentGateway;
    constructor(planRepository: ISubscriptionPlanRepository, subscriptionRepository: ISubscriptionRepository, paymentRepository: IPaymentRepository, paymentGateway: IPaymentGateway);
    getPlans(): Promise<SubscriptionPlanDTO[]>;
    getMySubscription(userId: string): Promise<MySubscriptionDTO>;
    createCheckout(userId: string, planId: string): Promise<CheckoutResponseDTO>;
    verifyPayment(userId: string, dto: VerifyPaymentDTO): Promise<MySubscriptionDTO>;
}
//# sourceMappingURL=subscription.service.d.ts.map