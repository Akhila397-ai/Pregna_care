import mongoose, { Schema } from "mongoose";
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
        enum: ['consultation', 'antenatal_checkup', 'follow_up', 'emergency'],
        default: 'consultation',
    },
    consultationMode: {
        type: String,
        enum: ['in_person', 'online'],
        default: 'in_person',
    },
    status: {
        type: String,
        enum: ['scheduled', 'completed', 'cancelled'],
        default: 'scheduled',
        index: true,
    },
    reason: {
        type: String,
        trim: true,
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
    completedAt: {
        type: Date,
    },
    cancelledAt: {
        type: Date,
    },
    cancelReason: {
        type: String,
        trim: true,
    },
}, { timestamps: true });
// Prevent double bookings for same doctor on same date & time slot for active scheduled appointments
AppointmentSchema.index({ doctorId: 1, appointmentDate: 1, timeSlot: 1 }, {
    unique: true,
    partialFilterExpression: { status: 'scheduled' },
});
export default mongoose.models.Appointment ||
    mongoose.model('Appointment', AppointmentSchema);
//# sourceMappingURL=appointment.model.js.map