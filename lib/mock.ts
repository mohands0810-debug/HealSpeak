import type {
  InstructionFields,
  VoiceEvalLLMOutput,
} from "./schemas";

// Malayalam fixture text must be verified by a native speaker
export const DEMO_INSTRUCTION_EN =
  "Take one tablet twice daily after meals for five days. Do not take alcohol.";

export const MOCK_FIELDS_DEMO: InstructionFields = {
  drug: null,
  dose_amount: 1,
  dose_unit: "tablet",
  frequency_per_day: 2,
  timing: "after_meals",
  duration_days: 5,
  negations: ["no_alcohol"],
  warnings: [],
};

// Malayalam fixture text must be verified by a native speaker
export const MOCK_MALAYALAM_DEMO =
  "ഭക്ഷണത്തിന് ശേഷം ദിവസത്തിൽ രണ്ട് തവണ ഒരു ഗുളിക വീതം അഞ്ച് ദിവസത്തേക്ക് കഴിക്കുക. മദ്യം കഴിക്കരുത്.";

export const MOCK_BACK_TRANSLATION_DEMO =
  "Take 1 tablet twice a day after meals for 5 days. Do not consume alcohol.";

export const MOCK_FIELDS_DEMO_ERROR: InstructionFields = {
  ...MOCK_FIELDS_DEMO,
  dose_amount: 2,
};

// Malayalam fixture text must be verified by a native speaker
export const MOCK_MALAYALAM_DEMO_ERROR =
  "ഭക്ഷണത്തിന് ശേഷം ദിവസത്തിൽ രണ്ട് തവണ രണ്ട് ഗുളിക വീതം അഞ്ച് ദിവസത്തേക്ക് കഴിക്കുക. മദ്യം കഴിക്കരുത്.";

export const MOCK_BACK_TRANSLATION_DEMO_ERROR =
  "Take 2 tablets twice a day after meals for 5 days. Do not consume alcohol.";

// Malayalam fixture text must be verified by a native speaker
export const MOCK_TEACHBACK_QUESTIONS_ML: Record<string, string> = {
  dose: "ഒരു സമയം എത്ര ഗുളികയാണ് കഴിക്കേണ്ടത്?",
  frequency: "ദിവസത്തിൽ എത്ര തവണ ഈ മരുന്ന് കഴിക്കണം?",
  timing: "എപ്പോഴാണ് ഈ മരുന്ന് കഴിക്കേണ്ടത്?",
  duration: "എത്ര ദിവസത്തേക്കാണ് ഈ മരുന്ന് കഴിക്കേണ്ടത്?",
};

/**
 * Deterministic fallback extractor for MOCK_MODE or when LLM API fails,
 * so any custom text still works reasonably in offline demo mode.
 */
export function mockExtractFields(text: string): InstructionFields {
  const lower = text.toLowerCase();

  let dose_amount: number | null = null;
  let dose_unit: string | null = null;
  const doseMatch = lower.match(
    /\b(\d+|one|two|three|half)\s+(tablets?|capsules?|ml|mg|drops?|puffs?|spoons?|tsp)\b/
  );
  if (doseMatch) {
    const wordMap: Record<string, number> = {
      one: 1,
      two: 2,
      three: 3,
      half: 0.5,
    };
    dose_amount = wordMap[doseMatch[1]] ?? Number(doseMatch[1]);
    dose_unit = doseMatch[2].replace(/s$/, "");
  }

  let frequency_per_day: number | null = null;
  if (/\bonce\b|1\s*time|one\s*time/i.test(lower)) frequency_per_day = 1;
  else if (/\btwice\b|2\s*times|two\s*times/i.test(lower)) frequency_per_day = 2;
  else if (/\bthrice\b|3\s*times|three\s*times/i.test(lower)) frequency_per_day = 3;
  else if (/4\s*times|four\s*times/i.test(lower)) frequency_per_day = 4;

  let timing: InstructionFields["timing"] = null;
  if (lower.includes("before meals") || lower.includes("before food")) {
    timing = "before_meals";
  } else if (lower.includes("after meals") || lower.includes("after food")) {
    timing = "after_meals";
  } else if (lower.includes("with meals") || lower.includes("with food")) {
    timing = "with_meals";
  } else if (lower.includes("empty stomach")) {
    timing = "empty_stomach";
  } else if (lower.includes("bedtime") || lower.includes("before sleep")) {
    timing = "bedtime";
  }

  let duration_days: number | null = null;
  const durMatch = lower.match(
    /\b(\d+|one|two|three|four|five|six|seven|ten|fourteen)\s+days?\b/
  );
  if (durMatch) {
    const wordMap: Record<string, number> = {
      one: 1,
      two: 2,
      three: 3,
      four: 4,
      five: 5,
      six: 6,
      seven: 7,
      ten: 10,
      fourteen: 14,
    };
    duration_days = wordMap[durMatch[1]] ?? Number(durMatch[1]);
  }

  const negations: string[] = [];
  if (
    lower.includes("no alcohol") ||
    lower.includes("do not take alcohol") ||
    lower.includes("do not consume alcohol") ||
    lower.includes("avoid alcohol")
  ) {
    negations.push("no_alcohol");
  }
  if (lower.includes("do not crush") || lower.includes("don't crush")) {
    negations.push("do_not_crush");
  }
  if (lower.includes("do not drive") || lower.includes("avoid driving")) {
    negations.push("do_not_drive");
  }
  if (lower.includes("do not skip") || lower.includes("don't skip")) {
    negations.push("do_not_skip");
  }

  return {
    drug: null,
    dose_amount,
    dose_unit,
    frequency_per_day,
    timing,
    duration_days,
    negations,
    warnings: [],
  };
}

export function mockVoiceEvaluate(
  field: string,
  transcriptMl: string
): VoiceEvalLLMOutput {
  const text = transcriptMl.toLowerCase();
  // Malayalam & English keyword heuristics for offline demo
  if (field === "timing") {
    if (text.includes("മുമ്പ്") || text.includes("before")) {
      return { value: "before_meals", confidence: 0.92 };
    }
    if (text.includes("ശേഷം") || text.includes("after")) {
      return { value: "after_meals", confidence: 0.94 };
    }
    if (text.includes("ഉറങ്ങ") || text.includes("bedtime")) {
      return { value: "bedtime", confidence: 0.9 };
    }
  }
  if (field === "dose") {
    if (text.includes("ഒന്ന്") || text.includes("ഒരു") || text.includes("1") || text.includes("one")) {
      return { value: "1 tablet", confidence: 0.92 };
    }
    if (text.includes("രണ്ട്") || text.includes("2") || text.includes("two")) {
      return { value: "2 tablet", confidence: 0.92 };
    }
  }
  if (field === "duration") {
    if (text.includes("അഞ്ച്") || text.includes("5") || text.includes("five")) {
      return { value: "5", confidence: 0.92 };
    }
    if (text.includes("മൂന്ന്") || text.includes("3") || text.includes("three")) {
      return { value: "3", confidence: 0.9 };
    }
  }
  return { value: null, confidence: 0.3 };
}
