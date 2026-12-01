import mongoose, { Document } from "mongoose";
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
declare const _default: mongoose.Model<ISubscriptionPlanDocument, {}, {}, {}, mongoose.Document<unknown, {}, ISubscriptionPlanDocument, {}, mongoose.DefaultSchemaOptions> & ISubscriptionPlanDocument & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}, any, ISubscriptionPlanDocument>;
export default _default;
//# sourceMappingURL=subscriptionPlan.model.d.ts.map