import mongoose, { Schema } from "mongoose";
const PaymantSchema = new Schema({
    userId: {
        type: Schema.Types.ObjectId,
        ref: "User",
        required: true,
        index: true
    },
    subscriptionId: {
        type: Schema.Types.ObjectId,
        ref: "Subscription",
        required: true,
    },
    gateway: {
        type: String,
        enum: ["razorpay"],
        default: "razorpay"
    },
    orderId: {
        type: String,
        required: true,
        unique: true
    },
    paymantId: {
        type: String,
    },
    signature: {
        type: String,
    },
    amount: {
        type: Number,
        required: true,
        min: 0
    },
    currency: {
        type: String,
        required: true,
        uppercase: true
    },
    status: {
        type: String,
        enum: ["created", "paid", "failed"],
        default: "created",
        index: true
    },
    paidAt: {
        type: Date
    }
}, { timestamps: true });
PaymantSchema.index({ subscriptionId: 1, createdAt: -1 });
PaymantSchema.index({ status: 1, currency: 1 });
export default mongoose.models.Payment ||
    mongoose.model("Payment", PaymantSchema);
//# sourceMappingURL=payment.model.js.map