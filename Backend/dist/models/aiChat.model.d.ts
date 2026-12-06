import mongoose, { Document } from "mongoose";
export type AiMessageRole = 'user' | 'assistant';
export interface IAiMessage {
    role: AiMessageRole;
    content: string;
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
declare const _default: mongoose.Model<IAiChatDocument, {}, {}, {}, mongoose.Document<unknown, {}, IAiChatDocument, {}, mongoose.DefaultSchemaOptions> & IAiChatDocument & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}, any, IAiChatDocument>;
export default _default;
//# sourceMappingURL=aiChat.model.d.ts.map