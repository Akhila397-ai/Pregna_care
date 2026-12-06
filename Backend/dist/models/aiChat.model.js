import mongoose, { Schema } from "mongoose";
const AiMessageSchema = new Schema({
    role: { type: String, enum: ["user", "assistant"], required: true },
    content: { type: String, required: true },
    createdAt: { type: Date, default: Date.now },
}, { _id: false });
const AiChatSchema = new Schema({
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 80 },
    messages: { type: [AiMessageSchema], default: [] },
    isDeleted: { type: Boolean, default: false },
}, { timestamps: true });
AiChatSchema.index({ userId: 1, isDeleted: 1, updatedAt: -1 });
export default mongoose.models.AiChat ||
    mongoose.model("AiChat", AiChatSchema);
//# sourceMappingURL=aiChat.model.js.map