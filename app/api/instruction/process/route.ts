import { NextResponse } from "next/server";
import { z } from "zod";
import { redact } from "@/lib/redact";
import { callLLMJson, isMockModeEnv } from "@/lib/llm";
import {
  BACK_TRANSLATE_SYSTEM_PROMPT,
  buildBackTranslatePrompt,
  buildExtractPrompt,
  buildTranslateToMlPrompt,
  EXTRACTION_SYSTEM_PROMPT,
  TRANSLATE_TO_ML_SYSTEM_PROMPT,
} from "@/lib/prompts";
import {
  InstructionFieldsSchema,
  ProcessInstructionRequestSchema,
  ProcessInstructionResponseSchema,
} from "@/lib/schemas";
import { runCriticalWordGuard } from "@/lib/guard";
import {
  MOCK_BACK_TRANSLATION_DEMO,
  MOCK_BACK_TRANSLATION_DEMO_ERROR,
  MOCK_FIELDS_DEMO,
  MOCK_FIELDS_DEMO_ERROR,
  MOCK_MALAYALAM_DEMO,
  MOCK_MALAYALAM_DEMO_ERROR,
  mockExtractFields,
} from "@/lib/mock";

const TextPayloadSchema = z.object({
  text: z.string().min(1),
});

function buildInjectedErrorText(
  backTranslation: string,
  fieldsOriginal: z.infer<typeof InstructionFieldsSchema>
): string {
  // Deterministically alter one critical field in the back-translation for live demo
  if (fieldsOriginal.dose_amount === 1) {
    return backTranslation
      .replace(/\b(1|one)\b/i, "2")
      .replace(/\btablet\b/i, "tablets");
  }
  if (fieldsOriginal.dose_amount !== null) {
    const wrongDose = fieldsOriginal.dose_amount + 1;
    return backTranslation.replace(
      new RegExp(`\\b${fieldsOriginal.dose_amount}\\b`),
      String(wrongDose)
    );
  }
  return `${backTranslation} (take 3 tablets)`;
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { text, sourceLang, injectError } =
      ProcessInstructionRequestSchema.parse(body);

    // Step 1: Deterministic privacy redaction before any LLM call
    const { redacted, redactedItems } = redact(text);

    const runMock = (useDemoFixture: boolean) => {
      const fieldsOriginal = useDemoFixture
        ? MOCK_FIELDS_DEMO
        : mockExtractFields(redacted);

      let malayalam = MOCK_MALAYALAM_DEMO;
      let backTranslation = useDemoFixture
        ? MOCK_BACK_TRANSLATION_DEMO
        : redacted;
      let fieldsBack = fieldsOriginal;

      if (injectError) {
        if (useDemoFixture) {
          malayalam = MOCK_MALAYALAM_DEMO_ERROR;
          backTranslation = MOCK_BACK_TRANSLATION_DEMO_ERROR;
          fieldsBack = MOCK_FIELDS_DEMO_ERROR;
        } else {
          backTranslation = buildInjectedErrorText(
            backTranslation,
            fieldsOriginal
          );
          fieldsBack = {
            ...fieldsOriginal,
            dose_amount: (fieldsOriginal.dose_amount ?? 1) + 1,
          };
        }
      }

      const guard = runCriticalWordGuard(fieldsOriginal, fieldsBack);
      return ProcessInstructionResponseSchema.parse({
        redacted,
        redactedItems,
        fieldsOriginal,
        malayalam,
        backTranslation,
        fieldsBack,
        guard,
        mockMode: true,
      });
    };

    const isDemoText =
      redacted.toLowerCase().includes("one tablet twice daily after meals") ||
      redacted.toLowerCase().includes("1 tablet twice daily after meals");

    if (isMockModeEnv()) {
      return NextResponse.json(runMock(isDemoText));
    }

    try {
      // Step 2: LLM Call A — extract structured fields from redacted original
      const fieldsOriginal = await callLLMJson(
        EXTRACTION_SYSTEM_PROMPT,
        buildExtractPrompt(redacted, sourceLang),
        InstructionFieldsSchema
      );

      // Step 3: LLM Call B — translate to simple Malayalam
      const mlRes = await callLLMJson(
        TRANSLATE_TO_ML_SYSTEM_PROMPT,
        buildTranslateToMlPrompt(redacted, sourceLang),
        TextPayloadSchema
      );
      let malayalam = mlRes.text;

      // Step 4: LLM Call C — independent back-translation (must NOT see original)
      const backRes = await callLLMJson(
        BACK_TRANSLATE_SYSTEM_PROMPT,
        buildBackTranslatePrompt(malayalam),
        TextPayloadSchema
      );
      let backTranslation = backRes.text;

      if (injectError) {
        backTranslation = buildInjectedErrorText(
          backTranslation,
          fieldsOriginal
        );
        malayalam = `${malayalam} [⚠️ Demo: altered dose]`;
      }

      // Step 5: LLM Call D — extract structured fields from back-translation (independent of A)
      const fieldsBack = await callLLMJson(
        EXTRACTION_SYSTEM_PROMPT,
        buildExtractPrompt(backTranslation, "en"),
        InstructionFieldsSchema
      );

      // Step 6: Deterministic Critical-Word Guard
      const guard = runCriticalWordGuard(fieldsOriginal, fieldsBack);

      const response = ProcessInstructionResponseSchema.parse({
        redacted,
        redactedItems,
        fieldsOriginal,
        malayalam,
        backTranslation,
        fieldsBack,
        guard,
        mockMode: false,
      });

      return NextResponse.json(response);
    } catch (llmErr) {
      console.error(
        "LLM pipeline failed, falling back to offline demo fixtures:",
        llmErr
      );
      return NextResponse.json(runMock(isDemoText));
    }
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Invalid instruction request";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
