import mongoose, { Document } from "mongoose";
export declare const SYMPTOM_CATEGORIES: readonly ["digestive", "physical", "emotional", "pregnancy_related", "other"];
export type SymptomCategory = (typeof SYMPTOM_CATEGORIES)[number];
export declare const SYMPTOM_SEVERITIES: readonly ["mild", "moderate", "severe", "very_severe"];
export type SymptomSeverity = (typeof SYMPTOM_SEVERITIES)[number];
export declare const SEVERITY_SCORE_MAP: Record<SymptomSeverity, number>;
export interface ISymptomDocument extends Document {
    patientId: mongoose.Types.ObjectId;
    symptomName: string;
    category: SymptomCategory;
    severity: SymptomSeverity;
    date: Date;
    time: string;
    notes?: string;
    deletedAt?: Date | null;
    createdAt: Date;
    updatedAt: Date;
}
declare const _default: mongoose.Model<ISymptomDocument, {}, {}, {}, mongoose.Document<unknown, {}, ISymptomDocument, {}, mongoose.DefaultSchemaOptions> & ISymptomDocument & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}, any, ISymptomDocument>;
export default _default;
//# sourceMappingURL=symptom.model.d.ts.map