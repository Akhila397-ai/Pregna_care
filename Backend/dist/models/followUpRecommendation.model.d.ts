import mongoose, { Document } from "mongoose";
import { RecordVisibility } from "./appointment.model.js";
export declare const FOLLOW_UP_STATUSES: readonly ["pending", "scheduled", "completed", "cancelled"];
export type FollowUpStatus = (typeof FOLLOW_UP_STATUSES)[number];
export interface IFollowUpRecommendationDocument extends Document {
    patientId: mongoose.Types.ObjectId;
    doctorId: mongoose.Types.ObjectId;
    doctorApplicationId?: mongoose.Types.ObjectId | null;
    appointmentId?: mongoose.Types.ObjectId | null;
    testRecordId?: mongoose.Types.ObjectId | null;
    consultationNoteId?: mongoose.Types.ObjectId | null;
    scheduleItemId?: mongoose.Types.ObjectId | null;
    title: string;
    description?: string;
    recommendedDate?: Date | null;
    timeframe?: string;
    status: FollowUpStatus;
    visibility: RecordVisibility;
    sharedAt?: Date | null;
    sharedBy?: mongoose.Types.ObjectId | null;
    reminder: {
        enabled: boolean;
        reminderTime?: string;
    };
    completedAt?: Date | null;
    cancelledAt?: Date | null;
    deletedAt?: Date | null;
    createdAt: Date;
    updatedAt: Date;
}
declare const _default: mongoose.Model<IFollowUpRecommendationDocument, {}, {}, {}, mongoose.Document<unknown, {}, IFollowUpRecommendationDocument, {}, mongoose.DefaultSchemaOptions> & IFollowUpRecommendationDocument & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}, any, IFollowUpRecommendationDocument>;
export default _default;
//# sourceMappingURL=followUpRecommendation.model.d.ts.map