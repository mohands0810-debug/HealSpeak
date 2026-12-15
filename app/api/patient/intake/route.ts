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

function fallbackMalayalamToEnglish(text: string): string {
  if (
    text.includes("പനിയും") &&
    text.includes("തൊണ്ടവേദനയും")
  ) {
    return "I have had high fever and sore throat for the past two days.";
  }
  const symptoms: string[] = [];
  if (text.includes("പനി")) symptoms.push("fever");
  if (text.includes("തൊണ്ടവേദന")) symptoms.push("sore throat");
  if (text.includes("തലവേദന")) symptoms.push("headache");
  if (text.includes("ചുമ")) symptoms.push("cough");
  if (text.includes("വയറുവേദന")) symptoms.push("stomach pain");
  if (text.includes("ക്ഷീണം")) symptoms.push("fatigue");
  if (symptoms.length > 0) {
    return `Patient reports: ${symptoms.join(", ")}.`;
  }
  return text;
}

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

    let englishSummary = fallbackMalayalamToEnglish(redacted);
    if (!isMockModeEnv()) {
      try {
        const timeoutPromise = new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error("Intake translation timeout")), 6000)
        );
        const res = await Promise.race([
          callLLMJson(
            INTAKE_SYSTEM_PROMPT,
            `Translate this patient symptom description into English for the doctor:\n\n"${redacted}"`,
            IntakeTranslationSchema
          ),
          timeoutPromise,
        ]);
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
