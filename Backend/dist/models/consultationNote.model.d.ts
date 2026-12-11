import mongoose, { Document } from "mongoose";
import { RecordVisibility } from "./appointment.model.js";
export declare const CARE_VISIBILITIES: readonly ["private", "shared_with_patient"];
export interface IConsultationNoteDocument extends Document {
    patientId: mongoose.Types.ObjectId;
    doctorId: mongoose.Types.ObjectId;
    doctorApplicationId?: mongoose.Types.ObjectId | null;
    appointmentId?: mongoose.Types.ObjectId | null;
    consultationDate: Date;
    summary: string;
    symptomsOrConcerns?: string;
    diagnosis?: string;
    treatmentPlan?: string;
    recommendations?: string;
    patientInstructions?: string;
    privateNotes?: string;
    visibility: RecordVisibility;
    sharedAt?: Date | null;
    sharedBy?: mongoose.Types.ObjectId | null;
    deletedAt?: Date | null;
    createdAt: Date;
    updatedAt: Date;
}
declare const _default: mongoose.Model<IConsultationNoteDocument, {}, {}, {}, mongoose.Document<unknown, {}, IConsultationNoteDocument, {}, mongoose.DefaultSchemaOptions> & IConsultationNoteDocument & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}, any, IConsultationNoteDocument>;
export default _default;
//# sourceMappingURL=consultationNote.model.d.ts.map