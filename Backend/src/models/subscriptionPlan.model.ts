import mongoose, { Schema, Document } from "mongoose";

export interface ISubscriptionPlanDocument extends Document {
  name: string;
  description?: string;
  price: number;
  currency: string;
  durationDays: number;
  features: string[];
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const SubscriptionPlanSchema = new Schema<ISubscriptionPlanDocument>(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    price: { type: Number, required: true, min: 0 },
    currency: { type: String, default: "INR", uppercase: true, trim: true },
    durationDays: { type: Number, required: true, min: 1 },
    features: { type: [String], default: [] },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

export default (mongoose.models.SubscriptionPlan as mongoose.Model<ISubscriptionPlanDocument>) ||
  mongoose.model<ISubscriptionPlanDocument>("SubscriptionPlan", SubscriptionPlanSchema);