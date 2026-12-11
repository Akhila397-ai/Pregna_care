import mongoose, { Schema } from "mongoose";
export const SCHEDULE_CATEGORIES = [
    "medication",
    "nutrition",
    "water",
    "exercise",
    "appointment",
    "test_scan",
    "follow_up",
    "personal_care",
    "other"
];
export const REMINDER_DELIVERY_STATUSES = [
    "pending",
    "processing",
    "sent",
    "failed"
];
const ScheduleItemSchema = new Schema({
    userId: {
        type: Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    title: {
        type: String,
        required: true,
        trim: true,
        maxlength: 100
    },
    category: {
        type: String,
        enum: [...SCHEDULE_CATEGORIES],
        default: "other"
    },
    date: {
        type: String,
        required: true
    },
    time: {
        type: String
    },
    notes: {
        type: String,
        trim: true,
        maxlength: 500
    },
    isCompleted: {
        type: Boolean,
        default: false
    },
    completedAt: {
        type: Date
    },
    reminder: {
        enabled: {
            type: Boolean,
            default: false
        },
        reminderTime: {
            type: String
        },
        lastSentFor: {
            type: String,
            default: null
        },
        deliveryStatus: {
            type: String,
            enum: [...REMINDER_DELIVERY_STATUSES],
            default: "pending"
        },
        attempts: {
            type: Number,
            default: 0,
            min: 0
        },
        lastAttemptAt: {
            type: Date,
            default: null
        },
        nextRetryAt: {
            type: Date,
            default: null
        },
        sentAt: {
            type: Date,
            default: null
        },
        leaseExpiresAt: {
            type: Date,
            default: null
        },
        lastError: {
            type: String,
            default: null,
            maxlength: 500
        }
    },
    recurrence: {
        frequency: {
            type: String,
            enum: ["none", "daily", "weekly"],
            default: "none"
        },
        endDate: {
            type: String
        }
    },
    source: {
        type: String,
        enum: ["patient", "template", "doctor"],
        default: "patient"
    },
    deletedAt: {
        type: Date,
        default: null
    }
}, {
    timestamps: true
});
ScheduleItemSchema.index({
    userId: 1,
    date: 1,
    time: 1
});
ScheduleItemSchema.index({
    deletedAt: 1,
    isCompleted: 1,
    "reminder.enabled": 1,
    "reminder.deliveryStatus": 1,
    date: 1,
    "reminder.reminderTime": 1
}, { name: "idx_schedule_due_reminders" });
ScheduleItemSchema.index({
    "reminder.deliveryStatus": 1,
    "reminder.leaseExpiresAt": 1
}, { name: "idx_schedule_reminder_lease" });
export default mongoose.models.ScheduleItem ||
    mongoose.model("ScheduleItem", ScheduleItemSchema);
//# sourceMappingURL=scheduleItem.model.js.map