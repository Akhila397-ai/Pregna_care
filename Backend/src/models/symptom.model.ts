import mongoose, { Schema, Document } from "mongoose";

export const SYMPTOM_CATEGORIES = [
  "digestive",
  "physical",
  "emotional",
  "pregnancy_related",
  "other",
] as const;

export type SymptomCategory = (typeof SYMPTOM_CATEGORIES)[number];

export const SYMPTOM_SEVERITIES = [
  "mild",
  "moderate",
  "severe",
  "very_severe",
] as const;

export type SymptomSeverity = (typeof SYMPTOM_SEVERITIES)[number];

export const SEVERITY_SCORE_MAP: Record<SymptomSeverity, number> = {
  mild: 1,
  moderate: 2,
  severe: 3,
  very_severe: 4,
};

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

const SymptomSchema = new Schema<ISymptomDocument>(
  {
    patientId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    symptomName: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 100,
    },
    category: {
      type: String,
      enum: [...SYMPTOM_CATEGORIES],
      required: true,
    },
    severity: {
      type: String,
      enum: [...SYMPTOM_SEVERITIES],
      required: true,
    },
    date: {
      type: Date,
      required: true,
    },
    time: {
      type: String,
      required: true,
      trim: true,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 1000,
    },
    deletedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

SymptomSchema.index(
  { patientId: 1, deletedAt: 1, date: -1, time: -1, createdAt: -1 },
  { name: "idx_symptom_patient_history" }
);

SymptomSchema.index(
  { patientId: 1, deletedAt: 1, category: 1, severity: 1, date: -1 },
  { name: "idx_symptom_patient_filters" }
);

export default (mongoose.models.Symptom as mongoose.Model<ISymptomDocument>) ||
  mongoose.model<ISymptomDocument>("Symptom", SymptomSchema);
