import mongoose, { Schema } from "mongoose";
export const APPOINTMENT_TYPES = [
    'consultation',
    'antenatal_checkup',
    'follow_up',
    'emergency',
    'routine_antenatal_checkup',
    'pregnancy_follow_up',
    'report_review',
    'test_result_consultation',
    'additional_monitoring',
    'other',
];
export const APPOINTMENT_STATUSES = [
    'pending',
    'confirmed',
    'scheduled',
    'completed',
    'cancelled',
    'rescheduled',
    'rejected',
];
export const ACTIVE_BOOKED_APPOINTMENT_STATUSES = [
    'scheduled',
    'confirmed',
    'rescheduled',
];
const RescheduleHistorySchema = new Schema({
    previousAppointmentDate: { type: Date, required: true },
    previousTimeSlot: { type: String, required: true, trim: true },
    previousConsultationMode: { type: String, enum: ['in_person', 'online'] },
    reason: { type: String, trim: true },
    changedBy: { type: String, enum: ['doctor', 'patient'], required: true },
    changedAt: { type: Date, required: true, default: Date.now },
}, { _id: false });
const AppointmentSchema = new Schema({
    patientId: {
        type: Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        index: true,
    },
    doctorId: {
        type: Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        index: true,
    },
    doctorApplicationId: {
        type: Schema.Types.ObjectId,
        ref: 'DoctorApplication',
        required: true,
    },
    primaryDoctorRelationshipId: {
        type: Schema.Types.ObjectId,
        ref: 'PrimaryDoctorRelationship',
        default: null,
    },
    appointmentDate: {
        type: Date,
        required: true,
    },
    timeSlot: {
        type: String,
        required: true,
        trim: true,
    },
    appointmentType: {
        type: String,
        enum: [...APPOINTMENT_TYPES],
        default: 'consultation',
    },
    consultationMode: {
        type: String,
        enum: ['in_person', 'online'],
        default: 'in_person',
    },
    status: {
        type: String,
        enum: [...APPOINTMENT_STATUSES],
        default: 'pending',
        index: true,
    },
    initiatedBy: {
        type: String,
        enum: ['doctor', 'patient'],
        default: 'patient',
    },
    reason: {
        type: String,
        trim: true,
    },
    followUpInstructions: {
        type: String,
        trim: true,
    },
    recommendedTestsOrReports: {
        type: String,
        trim: true,
    },
    additionalNotes: {
        type: String,
        trim: true,
    },
    recommendedNextVisitDate: {
        type: Date,
        default: null,
    },
    consultationNotes: {
        type: String,
        trim: true,
    },
    consultationVisibility: {
        type: String,
        enum: ['private', 'shared_with_patient'],
    },
    prescription: {
        type: String,
        trim: true,
    },
    prescriptionVisibility: {
        type: String,
        enum: ['private', 'shared_with_patient'],
    },
    respondedAt: {
        type: Date,
        default: null,
    },
    rejectionReason: {
        type: String,
        trim: true,
    },
    rescheduledAt: {
        type: Date,
        default: null,
    },
    rescheduleHistory: {
        type: [RescheduleHistorySchema],
        default: [],
    },
    completedAt: {
        type: Date,
    },
    cancelledAt: {
        type: Date,
    },
    cancelledBy: {
        type: String,
        enum: ['patient', 'doctor', 'admin'],
    },
    cancelReason: {
        type: String,
        trim: true,
    },
}, { timestamps: true });
// Prevent double bookings for same doctor on same date & time slot for active confirmed/scheduled/rescheduled appointments
AppointmentSchema.index({ doctorId: 1, appointmentDate: 1, timeSlot: 1 }, {
    unique: true,
    partialFilterExpression: {
        status: { $in: ['scheduled', 'confirmed', 'rescheduled'] },
    },
});
export default mongoose.models.Appointment ||
    mongoose.model('Appointment', AppointmentSchema);
//# sourceMappingURL=appointment.model.js.map