import mongoose, { Schema, Document} from "mongoose";

export type PaymentStatus = "created" | "paid" | "failed";

export interface IPaymentDocument extends Document {
    userId: mongoose.Types.ObjectId;
    subscriptionId: mongoose.Types.ObjectId;
    gateway: 'razorpay';
    orderId: string;
    paymantId?: string;
    signature?: string;
    amount: number;
    currency: string;
    status: PaymentStatus;
    paidAt?: Date;
    createdAt: Date;
    updatedAt: Date;
}

const PaymantSchema = new Schema<IPaymentDocument>(
    {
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
            enum: ["created","paid","failed"],
            default: "created",
            index: true
        },
        paidAt: {
            type: Date
        }

    },
    {timestamps: true}
)

PaymantSchema.index({ subscriptionId: 1, createdAt: -1 });
PaymantSchema.index({ status: 1, currency: 1 });

export default (mongoose.models.Payment as mongoose.Model<IPaymentDocument>) ||
  mongoose.model<IPaymentDocument>("Payment",PaymantSchema);