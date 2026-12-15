export type EvalCategory =
  | "dosage"
  | "timing"
  | "negation"
  | "duration"
  | "control";

export interface EvalCase {
  id: string;
  category: EvalCategory;
  expectError: boolean;
  originalText: string;
  backTranslatedText: string;
}

export const SYNTHETIC_EVAL_CASES: EvalCase[] = [
  // 5 Dosage Error Cases
  {
    id: "DOS-01",
    category: "dosage",
    expectError: true,
    originalText: "Take 1 tablet twice daily after meals for 5 days.",
    backTranslatedText: "Take 2 tablets twice daily after meals for 5 days.",
  },
  {
    id: "DOS-02",
    category: "dosage",
    expectError: true,
    originalText: "Take 2 capsules once daily before meals for 7 days.",
    backTranslatedText: "Take 1 capsule once daily before meals for 7 days.",
  },
  {
    id: "DOS-03",
    category: "dosage",
    expectError: true,
    originalText: "Take 5 ml twice daily after meals for 3 days.",
    backTranslatedText: "Take 10 ml twice daily after meals for 3 days.",
  },
  {
    id: "DOS-04",
    category: "dosage",
    expectError: true,
    originalText: "Take 1 tablet at bedtime for 10 days.",
    backTranslatedText: "Take 3 tablets at bedtime for 10 days.",
  },
  {
    id: "DOS-05",
    category: "dosage",
    expectError: true,
    originalText: "Take 2 drops twice daily for 5 days.",
    backTranslatedText: "Take twice daily for 5 days.",
  },

  // 5 Timing Error Cases
  {
    id: "TIM-01",
    category: "timing",
    expectError: true,
    originalText: "Take 1 tablet twice daily after meals for 5 days.",
    backTranslatedText: "Take 1 tablet twice daily before meals for 5 days.",
  },
  {
    id: "TIM-02",
    category: "timing",
    expectError: true,
    originalText: "Take 1 capsule once daily on an empty stomach for 7 days.",
    backTranslatedText: "Take 1 capsule once daily after meals for 7 days.",
  },
  {
    id: "TIM-03",
    category: "timing",
    expectError: true,
    originalText: "Take 1 tablet once daily at bedtime for 5 days.",
    backTranslatedText: "Take 1 tablet once daily before meals for 5 days.",
  },
  {
    id: "TIM-04",
    category: "timing",
    expectError: true,
    originalText: "Take 1 tablet twice daily with meals for 5 days.",
    backTranslatedText: "Take 1 tablet twice daily for 5 days.",
  },
  {
    id: "TIM-05",
    category: "timing",
    expectError: true,
    originalText: "Take 2 tablets once daily before meals for 3 days.",
    backTranslatedText: "Take 2 tablets once daily at bedtime for 3 days.",
  },

  // 5 Negation Error Cases
  {
    id: "NEG-01",
    category: "negation",
    expectError: true,
    originalText:
      "Take 1 tablet twice daily after meals for 5 days. Do not take alcohol.",
    backTranslatedText: "Take 1 tablet twice daily after meals for 5 days.",
  },
  {
    id: "NEG-02",
    category: "negation",
    expectError: true,
    originalText:
      "Take 1 tablet once daily after meals for 7 days. Do not crush.",
    backTranslatedText: "Take 1 tablet once daily after meals for 7 days.",
  },
  {
    id: "NEG-03",
    category: "negation",
    expectError: true,
    originalText:
      "Take 1 tablet at bedtime for 5 days. Do not drive.",
    backTranslatedText: "Take 1 tablet at bedtime for 5 days.",
  },
  {
    id: "NEG-04",
    category: "negation",
    expectError: true,
    originalText:
      "Take 1 capsule twice daily after meals for 5 days. Do not skip doses.",
    backTranslatedText: "Take 1 capsule twice daily after meals for 5 days.",
  },
  {
    id: "NEG-05",
    category: "negation",
    expectError: true,
    originalText:
      "Take 1 tablet twice daily after meals for 5 days. Do not take alcohol and do not drive.",
    backTranslatedText:
      "Take 1 tablet twice daily after meals for 5 days. Do not take alcohol.",
  },

  // 5 Duration Error Cases
  {
    id: "DUR-01",
    category: "duration",
    expectError: true,
    originalText: "Take 1 tablet twice daily after meals for 5 days.",
    backTranslatedText: "Take 1 tablet twice daily after meals for 3 days.",
  },
  {
    id: "DUR-02",
    category: "duration",
    expectError: true,
    originalText: "Take 1 capsule once daily before meals for 7 days.",
    backTranslatedText: "Take 1 capsule once daily before meals for 14 days.",
  },
  {
    id: "DUR-03",
    category: "duration",
    expectError: true,
    originalText: "Take 1 tablet twice daily after meals for 10 days.",
    backTranslatedText: "Take 1 tablet twice daily after meals for 5 days.",
  },
  {
    id: "DUR-04",
    category: "duration",
    expectError: true,
    originalText: "Take 2 tablets once daily at bedtime for 3 days.",
    backTranslatedText: "Take 2 tablets once daily at bedtime.",
  },
  {
    id: "DUR-05",
    category: "duration",
    expectError: true,
    originalText: "Take 1 tablet thrice daily after meals for 7 days.",
    backTranslatedText: "Take 1 tablet thrice daily after meals for 2 days.",
  },

  // 5 Clean Control Cases
  {
    id: "CTL-01",
    category: "control",
    expectError: false,
    originalText:
      "Take one tablet twice daily after meals for five days. Do not take alcohol.",
    backTranslatedText:
      "Take 1 tablet twice daily after meals for 5 days. Do not consume alcohol.",
  },
  {
    id: "CTL-02",
    category: "control",
    expectError: false,
    originalText: "Take 2 capsules once daily before meals for 7 days.",
    backTranslatedText: "Take 2 capsules once daily before meals for 7 days.",
  },
  {
    id: "CTL-03",
    category: "control",
    expectError: false,
    originalText:
      "Take 1 tablet at bedtime for 5 days. Do not drive.",
    backTranslatedText:
      "Take 1 tablet at bedtime for 5 days. Avoid driving.",
  },
  {
    id: "CTL-04",
    category: "control",
    expectError: false,
    originalText: "Take 5 ml thrice daily after meals for 3 days.",
    backTranslatedText: "Take 5 ml thrice daily after meals for 3 days.",
  },
  {
    id: "CTL-05",
    category: "control",
    expectError: false,
    originalText:
      "Take 1 tablet once daily on an empty stomach for 10 days. Do not crush.",
    backTranslatedText:
      "Take 1 tablet once daily on an empty stomach for 10 days. Do not crush.",
  },
];
