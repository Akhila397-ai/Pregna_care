import mongoose, { Schema } from "mongoose";
import { CARE_VISIBILITIES } from "./consultationNote.model.js";
import { MEDICAL_RECORD_MIME_TYPES, STORAGE_PROVIDERS, } from "./medicalRecord.model.js";
export const PRESCRIPTION_STATUSES = [
    "draft",
    "active",
    "completed",
    "cancelled",
];
const MedicationSchema = new Schema({
    medicationName: { type: String, required: true, trim: true, maxlength: 160 },
    dosage: { type: String, required: true, trim: true, maxlength: 120 },
    frequency: { type: String, required: true, trim: true, maxlength: 120 },
    duration: { type: String, required: true, trim: true, maxlength: 120 },
    instructions: { type: String, trim: true, maxlength: 500 },
}, { _id: false });
const PrescriptionFileSchema = new Schema({
    fileName: { type: String, required: true, trim: true, maxlength: 255 },
    originalFileName: {
        type: String,
        required: true,
        trim: true,
        maxlength: 255,
    },
    fileKey: { type: String, required: true, trim: true },
    mimeType: {
        type: String,
        enum: [...MEDICAL_RECORD_MIME_TYPES],
        required: true,
    },
    fileSize: { type: Number, required: true, min: 1, max: 10 * 1024 * 1024 },
    storageProvider: {
        type: String,
        enum: [...STORAGE_PROVIDERS],
        required: true,
    },
    uploadedAt: { type: Date, default: Date.now },
}, { _id: false });
const PrescriptionSchema = new Schema({
    patientId: {
        type: Schema.Types.ObjectId,
        ref: "User",
        required: true,
        index: true,
    },
    doctorId: {
        type: Schema.Types.ObjectId,
        ref: "User",
        required: true,
        index: true,
    },
    doctorApplicationId: {
        type: Schema.Types.ObjectId,
        ref: "DoctorApplication",
        default: null,
    },
    appointmentId: {
        type: Schema.Types.ObjectId,
        ref: "Appointment",
        default: null,
    },
    consultationNoteId: {
        type: Schema.Types.ObjectId,
        ref: "ConsultationNote",
        default: null,
    },
    prescriptionDate: {
        type: Date,
        required: true,
    },
    medications: {
        type: [MedicationSchema],
        required: true,
        validate: {
            validator: (items) => Array.isArray(items) && items.length >= 1 && items.length <= 25,
            message: "Prescription must include between 1 and 25 medications.",
        },
    },
    generalInstructions: {
        type: String,
        trim: true,
        maxlength: 2000,
    },
    status: {
        type: String,
        enum: [...PRESCRIPTION_STATUSES],
        default: "draft",
        required: true,
        index: true,
    },
    visibility: {
        type: String,
        enum: [...CARE_VISIBILITIES],
        default: "private",
        required: true,
        index: true,
    },
    sharedAt: {
        type: Date,
        default: null,
    },
    sharedBy: {
        type: Schema.Types.ObjectId,
        ref: "User",
        default: null,
    },
    document: {
        type: PrescriptionFileSchema,
        default: null,
    },
    deletedAt: {
        type: Date,
        default: null,
        index: true,
    },
}, { timestamps: true });
PrescriptionSchema.index({
    patientId: 1,
    visibility: 1,
    status: 1,
    deletedAt: 1,
    prescriptionDate: -1,
});
PrescriptionSchema.index({
    doctorId: 1,
    deletedAt: 1,
    prescriptionDate: -1,
});
export default mongoose.models
    .Prescription ||
    mongoose.model("Prescription", PrescriptionSchema);
//# sourceMappingURL=prescription.model.js.map