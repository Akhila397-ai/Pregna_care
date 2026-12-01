import mongoose,{ Schema, Document} from "mongoose";

export type SubscriptionStatus = "pending" | "active" | "expired" | "cancelled" ;

export interface ISubscriptionDocument extends Document {
    userId: mongoose.Types.ObjectId;
    planId: mongoose.Types.ObjectId;
    status: SubscriptionStatus;
    startDate?: Date;
    endDate?: Date;
    cancelledAt?: Date;
    createdAt: Date;
    updatedAt: Date;
}


const SubscriptionSchema = new Schema<ISubscriptionDocument>(
    {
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
      

    },
    { timestamps: true}
)

SubscriptionSchema.index({ userId: 1, status: 1, endDate: -1});

export default (mongoose.models.Subscription as mongoose.Model<ISubscriptionDocument>) ||
  mongoose.model<ISubscriptionDocument>("Subscription", SubscriptionSchema);