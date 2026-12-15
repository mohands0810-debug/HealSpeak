export const EXTRACTION_SYSTEM_PROMPT = `You are a clinical instruction parser. Extract structured fields from a doctor's medication instruction.
Return ONLY valid JSON matching this exact schema:
{
  "drug": string | null,
  "dose_amount": number | null,
  "dose_unit": string | null,
  "frequency_per_day": number | null,
  "timing": "before_meals" | "after_meals" | "with_meals" | "empty_stomach" | "bedtime" | "any" | null,
  "duration_days": number | null,
  "negations": string[],
  "warnings": string[]
}
Rules:
- ALL extracted string values (including drug and dose_unit) MUST be normalized into standard English (e.g. "tablet", "capsule", "ml", "mg", "drop", "paracetamol"), even when the source instruction is in Kannada.
- negations must be normalized lowercase snake_case English strings (e.g. "no_alcohol", "do_not_crush", "avoid_driving").
- Convert word numbers like "one", "twice", "five" (and Kannada equivalents like "ಒಂದು", "ಎರಡು") to numeric values (1, 2, 5).
- If a field is not mentioned, set it to null (or [] for arrays).
- Do NOT invent fields that are not stated.`;

export function buildExtractPrompt(text: string, lang: "en" | "kn"): string {
  const langLabel = lang === "kn" ? "Kannada" : "English";
  return `Extract InstructionFields from this ${langLabel} clinical instruction:\n\n"${text}"`;
}

export const TRANSLATE_TO_ML_SYSTEM_PROMPT = `You are a medical translator translating a doctor's instruction into simple, patient-friendly Malayalam.
Preserve every number, dose, frequency, meal timing, duration, and negation/prohibition accurately.
Return ONLY valid JSON: { "text": "<Malayalam translation>" }`;

export function buildTranslateToMlPrompt(
  text: string,
  sourceLang: "en" | "kn"
): string {
  const langLabel = sourceLang === "kn" ? "Kannada" : "English";
  return `Translate this ${langLabel} clinical instruction into simple, clear Malayalam for a patient:\n\n"${text}"`;
}

export const BACK_TRANSLATE_SYSTEM_PROMPT = `You are an independent medical translator. Translate the given Malayalam patient instruction back into literal, accurate English.
Do NOT guess or add anything not explicitly stated in the Malayalam text.
Return ONLY valid JSON: { "text": "<English back-translation>" }`;

export function buildBackTranslatePrompt(malayalamText: string): string {
  return `Translate this Malayalam instruction back into English:\n\n"${malayalamText}"`;
}

export const TEACHBACK_QUESTIONS_ML_SYSTEM_PROMPT = `You are a medical translator. Translate the given array of short patient teach-back questions into simple, friendly Malayalam.
Return ONLY valid JSON: { "questions": [{ "id": string, "textMl": string }] }`;

export function buildTeachBackQuestionsMlPrompt(
  questions: Array<{ id: string; textEn: string }>
): string {
  return `Translate each question to simple, polite Malayalam:\n${JSON.stringify(
    questions
  )}`;
}

export const VOICE_EVAL_SYSTEM_PROMPT = `You are evaluating a patient's Malayalam spoken answer to a medication teach-back question.
Extract the structured value the patient understood and your confidence (0.0 to 1.0).
Return ONLY valid JSON: { "value": string | null, "confidence": number }
Rules:
- For timing, map to one of: "before_meals", "after_meals", "with_meals", "empty_stomach", "bedtime", "any" if clear.
- For dose, format as "<number> <singular_unit>" e.g. "1 tablet".
- For frequency, return numeric string e.g. "2".
- For duration, return numeric days string e.g. "5".
- If the patient says they don't know, is unsure, or the answer is unclear, return { "value": null, "confidence": 0.2 }.`;

export function buildVoiceEvalPrompt(
  field: string,
  questionEn: string,
  patientTranscriptMl: string
): string {
  return `Field being checked: ${field}
Question asked: "${questionEn}"
Patient's Malayalam response: "${patientTranscriptMl}"
Extract { "value": string | null, "confidence": number }.`;
}
