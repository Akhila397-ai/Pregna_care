import mongoose, { Schema } from "mongoose";
const SubscriptionSchema = new Schema({
    userId: {
        type: Schema.Types.ObjectId,
        ref: "User",
        required: true,
        index: true
    },
    planId: {
        type: Schema.Types.ObjectId,
        ref: "SubscriptionPlan",
        required: true
    },
    status: {
        type: String,
        enum: ["pending", "active", "expired", "cancelled"],
        default: "pending",
        index: true
    },
    startDate: {
        type: Date
    },
    endDate: {
        type: Date
    },
    cancelledAt: {
        type: Date
    },
}, { timestamps: true });
SubscriptionSchema.index({ userId: 1, status: 1, endDate: -1 });
export default mongoose.models.Subscription ||
    mongoose.model("Subscription", SubscriptionSchema);
//# sourceMappingURL=subscription.model.js.map