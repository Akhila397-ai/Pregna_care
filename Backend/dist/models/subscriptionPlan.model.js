import mongoose, { Schema } from "mongoose";
const SubscriptionPlanSchema = new Schema({
    name: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    price: { type: Number, required: true, min: 0 },
    currency: { type: String, default: "INR", uppercase: true, trim: true },
    durationDays: { type: Number, required: true, min: 1 },
    features: { type: [String], default: [] },
    isActive: { type: Boolean, default: true, index: true },
}, { timestamps: true });
export default mongoose.models.SubscriptionPlan ||
    mongoose.model("SubscriptionPlan", SubscriptionPlanSchema);
//# sourceMappingURL=subscriptionPlan.model.js.map