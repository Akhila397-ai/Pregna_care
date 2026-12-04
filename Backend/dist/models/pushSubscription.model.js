import mongoose, { Schema } from "mongoose";
const PushSubscriptionSchema = new Schema({
    userId: {
        type: Schema.Types.ObjectId,
        ref: "User",
        required: true,
        index: true,
    },
    endpoint: {
        type: String,
        required: true,
        trim: true,
    },
    keys: {
        p256dh: {
            type: String,
            required: true,
        },
        auth: {
            type: String,
            required: true,
        },
    },
    expirationTime: {
        type: Number,
        default: null,
    },
    userAgent: {
        type: String,
        trim: true,
    },
}, { timestamps: true });
// One browser push endpoint should belong to only one stored subscription.
PushSubscriptionSchema.index({ endpoint: 1 }, { unique: true });
// Efficiently retrieve all browser subscriptions for a patient.
PushSubscriptionSchema.index({ userId: 1 });
const PushSubscription = mongoose.models.PushSubscription ||
    mongoose.model("PushSubscription", PushSubscriptionSchema);
export default PushSubscription;
//# sourceMappingURL=pushSubscription.model.js.map