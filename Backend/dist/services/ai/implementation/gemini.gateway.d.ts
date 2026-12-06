import "reflect-metadata";
import { GenerateReplyInput, IAiGateway } from "../interface/IAiGateway.service.js";
export declare class GeminiGateway implements IAiGateway {
    generateReply({ systemPrompt, history }: GenerateReplyInput): Promise<string>;
}
//# sourceMappingURL=gemini.gateway.d.ts.map