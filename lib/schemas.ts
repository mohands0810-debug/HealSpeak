import { z } from "zod";

export const TimingEnum = z.enum([
  "before_meals",
  "after_meals",
  "with_meals",
  "empty_stomach",
  "bedtime",
  "any",
]);
export type Timing = z.infer<typeof TimingEnum>;

export const InstructionFieldsSchema = z.object({
  drug: z.string().nullable(),
  dose_amount: z.number().nullable(),
  dose_unit: z.string().nullable(),
  frequency_per_day: z.number().nullable(),
  timing: TimingEnum.nullable(),
  duration_days: z.number().nullable(),
  negations: z
    .array(z.string())
    .transform((arr) =>
      arr.map((s) =>
        s
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "_")
          .replace(/^_+|_+$/g, "")
      )
    ),
  warnings: z.array(z.string()),
});
export type InstructionFields = z.infer<typeof InstructionFieldsSchema>;

export const GuardFieldStatusEnum = z.enum(["match", "mismatch", "missing"]);
export type GuardFieldStatus = z.infer<typeof GuardFieldStatusEnum>;

export const GuardFieldResultSchema = z.object({
  field: z.string(),
  original: z.string().nullable(),
  translated: z.string().nullable(),
  status: GuardFieldStatusEnum,
});
export type GuardFieldResult = z.infer<typeof GuardFieldResultSchema>;

export const GuardResultSchema = z.object({
  verified: z.boolean(),
  fields: z.array(GuardFieldResultSchema),
});
export type GuardResult = z.infer<typeof GuardResultSchema>;

export const ProcessInstructionRequestSchema = z.object({
  text: z.string().min(1, "Instruction text is required"),
  sourceLang: z.enum(["en", "kn"]),
  injectError: z.boolean().optional(),
});

export const ProcessInstructionResponseSchema = z.object({
  redacted: z.string(),
  redactedItems: z.array(z.string()),
  fieldsOriginal: InstructionFieldsSchema,
  malayalam: z.string(),
  backTranslation: z.string(),
  fieldsBack: InstructionFieldsSchema,
  guard: GuardResultSchema,
  mockMode: z.boolean(),
});
export type ProcessInstructionResponse = z.infer<
  typeof ProcessInstructionResponseSchema
>;

export const TeachBackOptionSchema = z.object({
  id: z.string(),
  labelEn: z.string(),
  labelMl: z.string(),
  icon: z.string(),
  isCorrect: z.boolean(),
});
export type TeachBackOption = z.infer<typeof TeachBackOptionSchema>;

export const TeachBackQuestionSchema = z.object({
  id: z.string(),
  field: z.string(),
  textEn: z.string(),
  textMl: z.string(),
  options: z.array(TeachBackOptionSchema),
});
export type TeachBackQuestion = z.infer<typeof TeachBackQuestionSchema>;

export const TeachBackResultSchema = z.object({
  questionId: z.string(),
  expected: z.string(),
  understood: z.string(),
  status: z.enum(["understood", "mismatch", "uncertain"]),
  confidence: z.number().min(0).max(1),
  source: z.enum(["tap", "voice"]),
});
export type TeachBackResult = z.infer<typeof TeachBackResultSchema>;

export const VoiceEvalLLMOutputSchema = z.object({
  value: z.string().nullable(),
  confidence: z.number().min(0).max(1),
});
export type VoiceEvalLLMOutput = z.infer<typeof VoiceEvalLLMOutputSchema>;

export const EmergencyAlertSchema = z.object({
  detected: z.boolean(),
  matchedTerms: z.array(z.string()),
  inputText: z.string(),
  timestamp: z.string(),
});
export type EmergencyAlert = z.infer<typeof EmergencyAlertSchema>;
