import z from "zod";
export declare const checkoutSchema: z.ZodObject<{
    planId: z.ZodString;
}, z.z.core.$strip>;
export declare const verifyPaymentSchema: z.ZodObject<{
    razorpayOrderId: z.ZodString;
    razorpayPaymentId: z.ZodString;
    razorpaySignature: z.ZodString;
}, z.z.core.$strip>;
//# sourceMappingURL=subscription.validator.d.ts.map