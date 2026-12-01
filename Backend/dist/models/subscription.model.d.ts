import mongoose, { Document } from "mongoose";
export type SubscriptionStatus = "pending" | "active" | "expired" | "cancelled";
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
declare const _default: mongoose.Model<ISubscriptionDocument, {}, {}, {}, mongoose.Document<unknown, {}, ISubscriptionDocument, {}, mongoose.DefaultSchemaOptions> & ISubscriptionDocument & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}, any, ISubscriptionDocument>;
export default _default;
//# sourceMappingURL=subscription.model.d.ts.map