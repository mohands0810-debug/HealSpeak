import { NextResponse } from "next/server";
import { z } from "zod";
import {
  InstructionFieldsSchema,
  TeachBackQuestionSchema,
  type InstructionFields,
  type TeachBackOption,
  type TeachBackQuestion,
} from "@/lib/schemas";
import { callLLMJson, isMockModeEnv } from "@/lib/llm";
import {
  buildTeachBackQuestionsMlPrompt,
  TEACHBACK_QUESTIONS_ML_SYSTEM_PROMPT,
} from "@/lib/prompts";
import { MOCK_TEACHBACK_QUESTIONS_ML } from "@/lib/mock";

const RequestSchema = z.object({
  fields: InstructionFieldsSchema,
});

const LLMQuestionsMlSchema = z.object({
  questions: z.array(
    z.object({
      id: z.string(),
      textMl: z.string(),
    })
  ),
});

// Malayalam fixture text must be verified by a native speaker
const TIMING_LABELS: Record<string, { en: string; ml: string; icon: string }> =
  {
    before_meals: {
      en: "Before meals",
      ml: "ഭക്ഷണത്തിന് മുമ്പ്",
      icon: "utensils-before",
    },
    after_meals: {
      en: "After meals",
      ml: "ഭക്ഷണത്തിന് ശേഷം",
      icon: "utensils-after",
    },
    bedtime: {
      en: "At bedtime",
      ml: "ഉറങ്ങുന്നതിന് മുമ്പ്",
      icon: "moon",
    },
    empty_stomach: {
      en: "Empty stomach",
      ml: "വെറും വയറ്റിൽ",
      icon: "sun",
    },
  };

function buildDoseOptions(fields: InstructionFields): TeachBackOption[] {
  const amount = fields.dose_amount ?? 1;
  const unit = (fields.dose_unit ?? "tablet").toLowerCase().replace(/s$/, "");
  const candidates = Array.from(new Set([amount, 1, 2, 3])).slice(0, 3);
  if (!candidates.includes(amount)) {
    candidates[0] = amount;
  }

  return candidates.map((num, idx) => ({
    id: `dose-${idx}`,
    labelEn: `${num} ${unit}${num === 1 ? "" : "s"}`,
    labelMl: `${num} ഗുളിക`,
    icon: "pill",
    isCorrect: num === amount,
  }));
}

function buildTimingOptions(fields: InstructionFields): TeachBackOption[] {
  const correctTiming = fields.timing ?? "after_meals";
  const keys = Array.from(
    new Set([correctTiming, "after_meals", "before_meals", "bedtime"])
  ).slice(0, 3);

  return keys.map((key, idx) => {
    const info = TIMING_LABELS[key] ?? {
      en: key.replace(/_/g, " "),
      ml: key.replace(/_/g, " "),
      icon: "utensils-after",
    };
    return {
      id: `timing-${idx}`,
      labelEn: info.en,
      labelMl: info.ml,
      icon: info.icon,
      isCorrect: key === correctTiming,
    };
  });
}

function buildFrequencyOptions(fields: InstructionFields): TeachBackOption[] {
  const freq = fields.frequency_per_day ?? 2;
  const candidates = Array.from(new Set([freq, 1, 2, 3])).slice(0, 3);
  if (!candidates.includes(freq)) {
    candidates[0] = freq;
  }

  return candidates.map((f, idx) => ({
    id: `freq-${idx}`,
    labelEn: `${f}x / day`,
    labelMl: `ദിവസത്തിൽ ${f} തവണ`,
    icon: "sun",
    isCorrect: f === freq,
  }));
}

function buildDurationOptions(fields: InstructionFields): TeachBackOption[] {
  const days = fields.duration_days ?? 5;
  const candidates = Array.from(new Set([days, 3, 5, 7])).slice(0, 3);
  if (!candidates.includes(days)) {
    candidates[0] = days;
  }

  return candidates.map((d, idx) => ({
    id: `duration-${idx}`,
    labelEn: `${d} days`,
    labelMl: `${d} ദിവസം`,
    icon: "calendar",
    isCorrect: d === days,
  }));
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { fields } = RequestSchema.parse(body);

    const baseQuestions: Array<{
      id: string;
      field: string;
      textEn: string;
      options: TeachBackOption[];
    }> = [];

    if (fields.dose_amount !== null) {
      baseQuestions.push({
        id: "dose",
        field: "dose",
        textEn: "How many tablets/units should you take each time?",
        options: buildDoseOptions(fields),
      });
    }
    if (fields.timing !== null) {
      baseQuestions.push({
        id: "timing",
        field: "timing",
        textEn: "When should you take this medicine?",
        options: buildTimingOptions(fields),
      });
    }
    if (fields.duration_days !== null) {
      baseQuestions.push({
        id: "duration",
        field: "duration",
        textEn: "For how many days should you take this medicine?",
        options: buildDurationOptions(fields),
      });
    }
    if (fields.frequency_per_day !== null && baseQuestions.length < 3) {
      baseQuestions.push({
        id: "frequency",
        field: "frequency",
        textEn: "How many times a day should you take this medicine?",
        options: buildFrequencyOptions(fields),
      });
    }

    if (baseQuestions.length === 0) {
      return NextResponse.json({ questions: [] });
    }

    let mlMap: Record<string, string> = { ...MOCK_TEACHBACK_QUESTIONS_ML };

    if (!isMockModeEnv()) {
      try {
        const timeoutPromise = new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error("Teach-back translation timeout")), 6000)
        );
        const llmRes = await Promise.race([
          callLLMJson(
            TEACHBACK_QUESTIONS_ML_SYSTEM_PROMPT,
            buildTeachBackQuestionsMlPrompt(
              baseQuestions.map((q) => ({ id: q.id, textEn: q.textEn }))
            ),
            LLMQuestionsMlSchema
          ),
          timeoutPromise,
        ]);
        for (const q of llmRes.questions) {
          mlMap[q.id] = q.textMl;
        }
      } catch (err) {
        console.error("Teach-back question translation fallback:", err);
      }
    }

    const questions: TeachBackQuestion[] = baseQuestions.map((q) =>
      TeachBackQuestionSchema.parse({
        ...q,
        textMl: mlMap[q.id] ?? q.textEn,
      })
    );

    return NextResponse.json({ questions });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to build teach-back questions";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
