import "reflect-metadata";
import { injectable } from "inversify";
import { env } from "../../../config/env.js";
import { AppError } from "../../../shared/errors/AppError.js";
import { HttpStatus } from "../../../constants/status.constant.js";
import { HttpResponse } from "../../../constants/messages.constant.js";
import { logger } from "../../../utils/logger.js";
import { GenerateReplyInput, IAiGateway } from "../interface/IAiGateway.service.js";

const BASE_URL = "https://generativelanguage.googleapis.com/v1beta/models";
const TIMEOUT_MS = 25_000;

interface GeminiResponse {
  candidates?: { content?: { parts?: { text?: string }[] } }[];
}

@injectable()
export class GeminiGateway implements IAiGateway {
  async generateReply({ systemPrompt, history }: GenerateReplyInput): Promise<string> {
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

    let res: globalThis.Response;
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
    } catch (error) {
      logger.error("[GeminiGateway] request failed", error);
      throw new AppError(HttpResponse.AI_UNAVAILABLE, HttpStatus.SERVICE_UNAVAILABLE);
    }

        if (!res.ok) {
      const detail = await res.text().catch(() => "");
      logger.error(`[GeminiGateway] HTTP ${res.status}`, detail);
      throw new AppError(`DEBUG ${res.status}: ${detail.slice(0, 300)}`, HttpStatus.SERVICE_UNAVAILABLE);
    }
    const data = (await res.json()) as GeminiResponse;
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
}