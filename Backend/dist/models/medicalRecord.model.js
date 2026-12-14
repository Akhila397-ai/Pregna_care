import mongoose, { Schema } from "mongoose";
export const MEDICAL_RECORD_CATEGORIES = [
    "ultrasound",
    "blood_test",
    "prescription",
    "lab_report",
    "consultation",
    "scan",
    "other",
];
export const MEDICAL_RECORD_MIME_TYPES = [
    "application/pdf",
    "image/jpeg",
    "image/png",
];
export const STORAGE_PROVIDERS = ["b2", "s3", "local"];
export const MEDICAL_RECORD_REVIEW_STATUSES = [
    "pending_review",
    "reviewed",
];
const MedicalRecordSchema = new Schema({
    patientId: {
        type: Schema.Types.ObjectId,
        ref: "User",
        required: true,
        index: true,
    },
    doctorId: {
        type: Schema.Types.ObjectId,
        ref: "User",
        default: null,
        index: true,
    },
    testRequestId: {
        type: Schema.Types.ObjectId,
        ref: "TestRequest",
        default: null,
    },
    reviewStatus: {
        type: String,
        enum: [...MEDICAL_RECORD_REVIEW_STATUSES],
        default: null,
    },
    title: {
        type: String,
        required: true,
        trim: true,
        minlength: 1,
        maxlength: 120,
    },
    category: {
        type: String,
        enum: [...MEDICAL_RECORD_CATEGORIES],
        required: true,
        index: true,
    },
    description: {
        type: String,
        trim: true,
        maxlength: 1000,
    },
    documentDate: {
        type: Date,
        required: true,
        index: true,
    },
    fileName: {
        type: String,
        required: true,
        trim: true,
        maxlength: 255,
    },
    originalFileName: {
        type: String,
        required: true,
        trim: true,
        maxlength: 255,
    },
    mimeType: {
        type: String,
        enum: [...MEDICAL_RECORD_MIME_TYPES],
        required: true,
    },
    fileSize: {
        type: Number,
        required: true,
        min: 1,
        max: 10 * 1024 * 1024,
    },
    storageKey: {
        type: String,
        required: true,
        trim: true,
        unique: true,
    },
    storageProvider: {
        type: String,
        enum: [...STORAGE_PROVIDERS],
        required: true,
    },
}, {
    timestamps: true,
});
MedicalRecordSchema.index({ patientId: 1, documentDate: -1, createdAt: -1 }, { name: "idx_medical_record_patient_date" });
MedicalRecordSchema.index({ patientId: 1, category: 1, documentDate: -1 }, { name: "idx_medical_record_patient_category" });
MedicalRecordSchema.index({ patientId: 1, createdAt: -1 }, { name: "idx_medical_record_patient_created" });
MedicalRecordSchema.index({ testRequestId: 1 }, { sparse: true, name: "idx_medical_record_test_request" });
export default mongoose.models
    .MedicalRecord ||
    mongoose.model("MedicalRecord", MedicalRecordSchema);
//# sourceMappingURL=medicalRecord.model.js.map