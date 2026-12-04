import mongoose, { Document } from "mongoose";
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
declare const PushSubscription: mongoose.Model<IPushSubscriptionDocument, {}, {}, {}, mongoose.Document<unknown, {}, IPushSubscriptionDocument, {}, mongoose.DefaultSchemaOptions> & IPushSubscriptionDocument & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}, any, IPushSubscriptionDocument>;
export default PushSubscription;
//# sourceMappingURL=pushSubscription.model.d.ts.map