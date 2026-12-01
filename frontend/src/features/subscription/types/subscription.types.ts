export interface SubscriptionPlan {
    id: string;
    name: string;
    description?: string;
    price: number;
    currency: string;
    durationDays: number;
    features: string[];
    isActive: boolean;
}

export interface Subscription {
    id: string;
    status: 'pending' | 'active' | 'expired' | 'cancelled';
    startDate?: string;
    endDate?: string;
    planId: string;
    plan: SubscriptionPlan | null;
}

export interface MySubscription {
    isPremium: boolean;
    subscription: Subscription | null;
}

export interface CheckoutResponse {
    orderId: string;
    amount: number;
    currency: string;
    keyId: string;
    subscriptionId: string;
    planName:  string;
}

export interface VerifyPaymentPayload {
    razorpayOrderId: string;
    razorpayPaymentId: string;
    razorpaySignature: string;
}