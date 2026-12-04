import z from "zod";
export const checkoutSchema = z.object({
    planId: z.string().trim().min(1, "Please select a plan")
});
export const verifyPaymentSchema = z.object({
    razorpayOrderId: z.string().trim().min(1, "Order ID is required"),
    razorpayPaymentId: z.string().trim().min(1, "Payment ID is required."),
    razorpaySignature: z.string().trim().min(1, "Payment signature is required."),
});
//# sourceMappingURL=subscription.validator.js.map