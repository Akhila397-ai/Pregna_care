import mongoose, { Schema } from "mongoose";
export const SYMPTOM_CATEGORIES = [
    "digestive",
    "physical",
    "emotional",
    "pregnancy_related",
    "other",
];
export const SYMPTOM_SEVERITIES = [
    "mild",
    "moderate",
    "severe",
    "very_severe",
];
export const SEVERITY_SCORE_MAP = {
    mild: 1,
    moderate: 2,
    severe: 3,
    very_severe: 4,
};
const SymptomSchema = new Schema({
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
}, {
    timestamps: true,
});
SymptomSchema.index({ patientId: 1, deletedAt: 1, date: -1, time: -1, createdAt: -1 }, { name: "idx_symptom_patient_history" });
SymptomSchema.index({ patientId: 1, deletedAt: 1, category: 1, severity: 1, date: -1 }, { name: "idx_symptom_patient_filters" });
export default mongoose.models.Symptom ||
    mongoose.model("Symptom", SymptomSchema);
//# sourceMappingURL=symptom.model.js.map