import { NextResponse } from "next/server";
import { z } from "zod";
import { scanEmergencyKeywords } from "@/lib/emergency";
import { callLLMJson, isMockModeEnv } from "@/lib/llm";
import {
  buildVoiceEvalPrompt,
  VOICE_EVAL_SYSTEM_PROMPT,
} from "@/lib/prompts";
import {
  TeachBackResultSchema,
  VoiceEvalLLMOutputSchema,
} from "@/lib/schemas";
import { mockVoiceEvaluate } from "@/lib/mock";

const RequestSchema = z.object({
  questionId: z.string(),
  field: z.string(),
  questionEn: z.string(),
  expected: z.string(),
  transcriptMl: z.string().min(1),
});

function normalizeComparable(val: string): string {
  return val
    .trim()
    .toLowerCase()
    .replace(/\btablets\b/g, "tablet")
    .replace(/\bdays\b/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { questionId, field, questionEn, expected, transcriptMl } =
      RequestSchema.parse(body);

    // Mandatory deterministic emergency scan BEFORE any LLM call
    const emergency = scanEmergencyKeywords(transcriptMl);
    if (emergency.detected) {
      return NextResponse.json({
        emergency,
        result: null,
      });
    }

    let extracted = mockVoiceEvaluate(field, transcriptMl);
    if (!isMockModeEnv()) {
      try {
        extracted = await callLLMJson(
          VOICE_EVAL_SYSTEM_PROMPT,
          buildVoiceEvalPrompt(field, questionEn, transcriptMl),
          VoiceEvalLLMOutputSchema
        );
      } catch (err) {
        console.error("Voice eval LLM fallback:", err);
      }
    }

    let status: "understood" | "mismatch" | "uncertain" = "uncertain";
    const understood = extracted.value ?? transcriptMl;

    if (extracted.value !== null && extracted.confidence >= 0.6) {
      const normExpected = normalizeComparable(expected);
      const normUnderstood = normalizeComparable(extracted.value);
      status = normExpected === normUnderstood ? "understood" : "mismatch";
    }

    const result = TeachBackResultSchema.parse({
      questionId,
      expected,
      understood,
      status,
      confidence: extracted.confidence,
      source: "voice",
    });

    return NextResponse.json({ emergency, result });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to evaluate voice teach-back";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
