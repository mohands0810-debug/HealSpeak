import { NextResponse } from "next/server";
import { z } from "zod";
import { redact } from "@/lib/redact";
import { scanEmergencyKeywords } from "@/lib/emergency";
import { callLLMJson, isMockModeEnv } from "@/lib/llm";

const RequestSchema = z.object({
  text: z.string().min(1, "Please describe your problem"),
});

const IntakeTranslationSchema = z.object({
  englishSummary: z.string(),
});

const INTAKE_SYSTEM_PROMPT = `You are a clinical intake translator. Translate the patient's Malayalam (or English/mixed) symptom description into clear, concise English for a doctor.
Do not add diagnoses or assumptions.
Return ONLY valid JSON: { "englishSummary": "<clear English summary>" }`;

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { text } = RequestSchema.parse(body);

    const { redacted } = redact(text);
    const emergency = scanEmergencyKeywords(redacted);

    if (emergency.detected) {
      return NextResponse.json({
        emergency,
        malayalamText: redacted,
        englishSummary: `URGENT SYMPTOMS REPORTED: ${redacted}`,
      });
    }

    let englishSummary = redacted;
    if (!isMockModeEnv()) {
      try {
        const res = await callLLMJson(
          INTAKE_SYSTEM_PROMPT,
          `Translate this patient symptom description into English for the doctor:\n\n"${redacted}"`,
          IntakeTranslationSchema
        );
        englishSummary = res.englishSummary;
      } catch (err) {
        console.error("Patient intake LLM fallback:", err);
      }
    }

    return NextResponse.json({
      emergency,
      malayalamText: redacted,
      englishSummary,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to process patient intake";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
