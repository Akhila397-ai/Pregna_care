import { IAiChatDocument, IAiMessage } from "../models/aiChat.model.js";
import { AIChatDTO, AiChatSummaryDTO, AiMessageDto } from "../dtos/ai.dto.js";
export declare const toAiMessageDto: (m: IAiMessage) => AiMessageDto;
export declare const toAiChatSummaryDTO: (c: IAiChatDocument) => AiChatSummaryDTO;
export declare const toAiChatDTO: (c: IAiChatDocument) => AIChatDTO;
//# sourceMappingURL=ai.mapper.d.ts.map