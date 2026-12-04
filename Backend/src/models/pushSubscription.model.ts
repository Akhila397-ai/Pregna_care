
import mongoose, { Schema, Document } from "mongoose";

export interface IPushSubscriptionDocument extends Document {
  userId: mongoose.Types.ObjectId;
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
  expirationTime?: number | null;
  userAgent?: string;
  createdAt: Date;
  updatedAt: Date;
}

const PushSubscriptionSchema = new Schema<IPushSubscriptionDocument>(
  {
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
  },
  { timestamps: true }
);

// One browser push endpoint should belong to only one stored subscription.
PushSubscriptionSchema.index(
  { endpoint: 1 },
  { unique: true }
);

// Efficiently retrieve all browser subscriptions for a patient.
PushSubscriptionSchema.index({ userId: 1 });

const PushSubscription =
  (mongoose.models.PushSubscription as mongoose.Model<IPushSubscriptionDocument>) ||
  mongoose.model<IPushSubscriptionDocument>(
    "PushSubscription",
    PushSubscriptionSchema
  );

export default PushSubscription;
