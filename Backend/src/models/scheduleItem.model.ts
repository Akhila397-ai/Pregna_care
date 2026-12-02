import mongoose, { Schema, Document} from "mongoose";


export const SCHEDULE_CATEGORIES = [
    "medication",
    "meal",
    "water",
    "exercise",
    "appointment",
    "other"
] as const;

export type ScheduleCategory = (typeof SCHEDULE_CATEGORIES)[number];

export interface IScheduleItemDocument extends Document {
    userId: mongoose.Types.ObjectId;
    title: string;
    category: ScheduleCategory;
    date: string;
    time?: string;
    notes?: string;
    isCompleted: boolean;
    completedAt?: Date;
    createdAt: Date;
    updatedAt: Date;
}

const ScheduleItemSchema = new Schema<IScheduleItemDocument>(
    {
        userId: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        title: {
            type: String,
            required: true,
            trim: true,
            maxLength: 100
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
            maxLength: 500
        },
        isCompleted: {
            type: Boolean,
            default: false
        },
        completedAt: {
            type: Date,
        }
    },
    { timestamps: true }

)

ScheduleItemSchema.index({ userId: 1, date: 1, time: 1});

export default (mongoose.models.ScheduleItem as mongoose.Model<IScheduleItemDocument>) ||
  mongoose.model<IScheduleItemDocument>('ScheduleItem', ScheduleItemSchema);