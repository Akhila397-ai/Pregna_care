import { CheckoutResponseDTO, MySubscriptionDTO, SubscriptionPlanDTO, VerifyPaymentDTO } from "../../../dtos/subscription.dto.js";
export interface ISubscriptionService {
    getPlans(): Promise<SubscriptionPlanDTO[]>;
    getMySubscription(userId: string): Promise<MySubscriptionDTO>;
    createCheckout(userId: string, planId: string): Promise<CheckoutResponseDTO>;
    verifyPayment(userId: string, dto: VerifyPaymentDTO): Promise<MySubscriptionDTO>;
}
//# sourceMappingURL=ISubscription.service.d.ts.map