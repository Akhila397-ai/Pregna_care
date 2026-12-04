export interface SubscriptionPlanDTO {
    id: string;
    name: string;
    description?: string;
    price: number;
    currency: string;
    durationDays: number;
    features: string[];
    isActive: boolean;
}
export interface SubscriptionDTO {
    id: string;
    status: "pending" | "active" | "expired" | "cancelled";
    startDate?: Date;
    endDate?: Date;
    planId: string;
    plan: SubscriptionPlanDTO | null;
}
export interface MySubscriptionDTO {
    isPremium: boolean;
    subscription: SubscriptionDTO | null;
}
export interface CheckoutRequestDTO {
    planId: string;
}
export interface CheckoutResponseDTO {
    orderId: string;
    amount: number;
    currency: string;
    keyId: string;
    subscriptionId: string;
    planName: string;
}
export interface VerifyPaymentDTO {
    razorpayOrderId: string;
    razorpayPaymentId: string;
    razorpaySignature: string;
}
//# sourceMappingURL=subscription.dto.d.ts.map