import mongoose, { Document } from "mongoose";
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
declare const _default: mongoose.Model<IPaymentDocument, {}, {}, {}, mongoose.Document<unknown, {}, IPaymentDocument, {}, mongoose.DefaultSchemaOptions> & IPaymentDocument & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}, any, IPaymentDocument>;
export default _default;
//# sourceMappingURL=payment.model.d.ts.map