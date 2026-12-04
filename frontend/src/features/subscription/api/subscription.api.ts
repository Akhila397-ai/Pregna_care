import axiosInstance from "@/shared/api/axiosInstance";
import { CheckoutResponse, MySubscription, SubscriptionPlan, VerifyPaymentPayload } from "../types/subscription.types";


export const subscriptionApi = {
    getPlans: async (): Promise<SubscriptionPlan[]> => {
    const res = await axiosInstance.get('/subscription/plans');
    console.log('plans response:', res.data); // remove once it works
    const data = res.data?.data;
    if (!Array.isArray(data)) {
      throw new Error('Unexpected response from /subscription/plans');
    }
    return data;
    },

    getMySubscription: async (): Promise<MySubscription> => {
        const res = await axiosInstance.get('/subscription/me')
        return res.data.data
    },

    createCheckout: async (planId: string): Promise<CheckoutResponse> => {
        const res = await axiosInstance.post('/subscription/checkout', { planId });
        return res.data.data;
  },

   verifyPayment: async (payload: VerifyPaymentPayload): Promise<MySubscription> => {
    const res = await axiosInstance.post('/subscription/verify', payload)
    return res.data.data
   }


}