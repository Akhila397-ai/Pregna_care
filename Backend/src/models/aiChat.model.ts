import mongoose, { Schema, Document} from "mongoose";

export type AiMessageRole = 'user' | 'assistant' ;

export interface IAiMessage {
    role: AiMessageRole,
    content: string,
    createdAt: Date;
}

export interface IAiChatDocument extends Document {
    userId: mongoose.Types.ObjectId;
    title: string;
    messages: IAiMessage[];
    isDeleted: boolean;
    createdAt: Date;
    updatedAt: Date;
}

const AiMessageSchema = new Schema<IAiMessage>(
    {
    role: { type: String, enum: ["user", "assistant"], required: true },
    content: { type: String, required: true },
    createdAt: { type: Date, default: Date.now },
    },
    {_id: false}
);

const AiChatSchema = new Schema<IAiChatDocument>(
    {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 80 },
    messages: { type: [AiMessageSchema], default: [] },
    isDeleted: { type: Boolean, default: false },
    },
    {timestamps: true}
);

AiChatSchema.index({ userId: 1, isDeleted: 1, updatedAt: -1});

export default (mongoose.models.AiChat as mongoose.Model<IAiChatDocument>) ||
   mongoose.model<IAiChatDocument>("AiChat", AiChatSchema)