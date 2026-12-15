import { GoogleGenAI } from "@google/genai";
import Anthropic from "@anthropic-ai/sdk";
import type { ZodSchema } from "zod";

export function isMockModeEnv(): boolean {
  return process.env.MOCK_MODE === "true";
}

function stripJsonFences(raw: string): string {
  const trimmed = raw.trim();
  const fenceMatch = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return fenceMatch ? fenceMatch[1].trim() : trimmed;
}

async function callProviderRaw(
  systemPrompt: string,
  userPrompt: string
): Promise<string> {
  const provider = (process.env.LLM_PROVIDER || "gemini").toLowerCase();
  const apiKey = process.env.LLM_API_KEY;
  const model = process.env.LLM_MODEL;

  if (!apiKey) {
    throw new Error("LLM_API_KEY is not configured");
  }
  if (!model) {
    throw new Error("LLM_MODEL is not configured");
  }

  if (provider === "anthropic") {
    const client = new Anthropic({ apiKey });
    const response = await client.messages.create({
      model,
      max_tokens: 1024,
      system: systemPrompt,
      messages: [{ role: "user", content: userPrompt }],
    });
    const textBlock = response.content.find((b) => b.type === "text");
    if (!textBlock || textBlock.type !== "text") {
      throw new Error("Anthropic returned no text content");
    }
    return textBlock.text;
  }

  if (provider === "gemini") {
    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model,
      contents: userPrompt,
      config: {
        systemInstruction: systemPrompt,
        responseMimeType: "application/json",
      },
    });
    const text = response.text;
    if (!text) {
      throw new Error("Gemini returned empty response");
    }
    return text;
  }

  throw new Error(`Unsupported LLM_PROVIDER: ${provider}`);
}

/**
 * Calls the configured LLM in JSON mode, validates against the provided Zod schema,
 * and retries once on parse/validation failure.
 */
export async function callLLMJson<T>(
  systemPrompt: string,
  userPrompt: string,
  schema: ZodSchema<T>
): Promise<T> {
  let lastError: unknown = null;
  let currentPrompt = userPrompt;

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const raw = await callProviderRaw(systemPrompt, currentPrompt);
      const cleaned = stripJsonFences(raw);
      const parsed = JSON.parse(cleaned);
      return schema.parse(parsed);
    } catch (err) {
      lastError = err;
      currentPrompt = `${userPrompt}\n\nPrevious response failed JSON/schema validation (${
        err instanceof Error ? err.message : "invalid JSON"
      }). Return ONLY valid JSON matching the exact schema.`;
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("LLM JSON call failed after retry");
}
