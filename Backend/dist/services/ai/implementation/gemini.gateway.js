var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
import "reflect-metadata";
import { injectable } from "inversify";
import { env } from "../../../config/env.js";
import { AppError } from "../../../shared/errors/AppError.js";
import { HttpStatus } from "../../../constants/status.constant.js";
import { HttpResponse } from "../../../constants/messages.constant.js";
import { logger } from "../../../utils/logger.js";
const BASE_URL = "https://generativelanguage.googleapis.com/v1beta/models";
const TIMEOUT_MS = 25_000;
let GeminiGateway = class GeminiGateway {
    async generateReply({ systemPrompt, history }) {
        if (!env.AI_API_KEY) {
            logger.error("[GeminiGateway] AI_API_KEY is not set");
            throw new AppError(HttpResponse.AI_UNAVAILABLE, HttpStatus.SERVICE_UNAVAILABLE);
        }
        const body = {
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents: history.map((turn) => ({
                role: turn.role === "assistant" ? "model" : "user",
                parts: [{ text: turn.content }],
            })),
            generationConfig: { temperature: 0.6, maxOutputTokens: 2048 },
        };
        let res;
        try {
            res = await fetch(`${BASE_URL}/${encodeURIComponent(env.AI_MODEL)}:generateContent`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "x-goog-api-key": env.AI_API_KEY,
                },
                body: JSON.stringify(body),
                signal: AbortSignal.timeout(TIMEOUT_MS),
            });
        }
        catch (error) {
            logger.error("[GeminiGateway] request failed", error);
            throw new AppError(HttpResponse.AI_UNAVAILABLE, HttpStatus.SERVICE_UNAVAILABLE);
        }
        if (!res.ok) {
            const detail = await res.text().catch(() => "");
            logger.error(`[GeminiGateway] HTTP ${res.status}`, detail);
            throw new AppError(`DEBUG ${res.status}: ${detail.slice(0, 300)}`, HttpStatus.SERVICE_UNAVAILABLE);
        }
        const data = (await res.json());
        const text = data.candidates?.[0]?.content?.parts
            ?.map((part) => part.text ?? "")
            .join("")
            .trim();
        if (!text) {
            logger.error("[GeminiGateway] empty response", JSON.stringify(data));
            throw new AppError(HttpResponse.AI_UNAVAILABLE, HttpStatus.SERVICE_UNAVAILABLE);
        }
        return text;
    }
};
GeminiGateway = __decorate([
    injectable()
], GeminiGateway);
export { GeminiGateway };
//# sourceMappingURL=gemini.gateway.js.map