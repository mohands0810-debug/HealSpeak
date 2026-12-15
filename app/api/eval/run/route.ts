import { NextResponse } from "next/server";
import { SYNTHETIC_EVAL_CASES, type EvalCategory } from "@/lib/evalCases";
import { callLLMJson, isMockModeEnv } from "@/lib/llm";
import { buildExtractPrompt, EXTRACTION_SYSTEM_PROMPT } from "@/lib/prompts";
import { InstructionFieldsSchema } from "@/lib/schemas";
import { runCriticalWordGuard } from "@/lib/guard";
import { mockExtractFields } from "@/lib/mock";

const CRITICAL_FIELDS = new Set([
  "dose",
  "frequency_per_day",
  "timing",
  "duration_days",
  "negations",
]);

export async function POST() {
  const useMock = isMockModeEnv();
  let usedMockFallback = useMock;

  const extract = async (text: string) => {
    if (usedMockFallback) {
      return mockExtractFields(text);
    }
    try {
      return await callLLMJson(
        EXTRACTION_SYSTEM_PROMPT,
        buildExtractPrompt(text, "en"),
        InstructionFieldsSchema
      );
    } catch {
      usedMockFallback = true;
      return mockExtractFields(text);
    }
  };

  const caseResults: Array<{
    id: string;
    category: EvalCategory;
    expectError: boolean;
    guardVerified: boolean;
    passed: boolean;
    failedFields: string[];
    originalText: string;
    backTranslatedText: string;
  }> = [];
  let totalCriticalChecks = 0;
  let preservedCriticalChecks = 0;

  for (const c of SYNTHETIC_EVAL_CASES) {
    const fieldsOriginal = await extract(c.originalText);
    const fieldsBack = await extract(c.backTranslatedText);
    const guard = runCriticalWordGuard(fieldsOriginal, fieldsBack);

    const criticalRows = guard.fields.filter((f) =>
      CRITICAL_FIELDS.has(f.field)
    );
    totalCriticalChecks += criticalRows.length;
    preservedCriticalChecks += criticalRows.filter(
      (f) => f.status === "match"
    ).length;

    const failedFields = criticalRows
      .filter((f) => f.status !== "match")
      .map((f) => `${f.field}:${f.status}`);

    const detectedError = !guard.verified;
    const passed = c.expectError ? detectedError : !detectedError;

    caseResults.push({
      id: c.id,
      category: c.category,
      expectError: c.expectError,
      guardVerified: guard.verified,
      passed,
      failedFields,
      originalText: c.originalText,
      backTranslatedText: c.backTranslatedText,
    });
  }

  const errorCases = caseResults.filter((r) => r.expectError);
  const controlCases = caseResults.filter((r) => !r.expectError);

  const detectedErrors = errorCases.filter((r) => !r.guardVerified).length;
  const falseAlarms = controlCases.filter((r) => !r.guardVerified).length;

  const errorDetectionRate =
    errorCases.length > 0 ? detectedErrors / errorCases.length : 0;
  const falseAlarmRate =
    controlCases.length > 0 ? falseAlarms / controlCases.length : 0;
  const fieldPreservationRate =
    totalCriticalChecks > 0
      ? preservedCriticalChecks / totalCriticalChecks
      : 0;

  const categories: EvalCategory[] = [
    "dosage",
    "timing",
    "negation",
    "duration",
    "control",
  ];
  const categoryBreakdown = categories.map((cat) => {
    const items = caseResults.filter((r) => r.category === cat);
    const correct = items.filter((r) => r.passed).length;
    return {
      category: cat,
      total: items.length,
      correct,
      rate: items.length > 0 ? correct / items.length : 0,
    };
  });

  return NextResponse.json({
    mockMode: usedMockFallback,
    totalCases: caseResults.length,
    errorDetectionRate,
    falseAlarmRate,
    fieldPreservationRate,
    categoryBreakdown,
    cases: caseResults,
  });
}
