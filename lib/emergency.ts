import type { EmergencyAlert } from "./schemas";

// Kannada/Malayalam terms must be reviewed by a native speaker
const EMERGENCY_KEYWORDS: string[] = [
  // English
  "chest pain",
  "chest tightness",
  "breathless",
  "breathlessness",
  "difficulty breathing",
  "shortness of breath",
  "can't breathe",
  "cannot breathe",
  "fainting",
  "fainted",
  "unconscious",
  "severe bleeding",
  "heavy bleeding",
  "vomiting blood",
  "seizure",
  "suicidal",
  // Kannada (transliterated + script)
  "ಎದೆ ನೋವು",
  "ಉಸಿರಾಟದ ತೊಂದರೆ",
  "ಮೂರ್ಛೆ",
  "ತೀವ್ರ ರಕ್ತಸ್ರಾವ",
  "ede novu",
  // Malayalam (script + transliterated)
  "നെഞ്ചുവേദന",
  "നെഞ്ച് വേദന",
  "ശ്വാസതടസ്സം",
  "ശ്വാസം മുട്ടൽ",
  "ബോധക്ഷയം",
  "കഠിനമായ രക്തസ്രാവം",
  "രക്തം ഛർദ്ദിക്കുന്നു",
  "nenju vedana",
  "shwasamuttal",
];

/**
 * Deterministic emergency keyword scan (runs BEFORE any LLM call).
 */
export function scanEmergencyKeywords(inputText: string): EmergencyAlert {
  const normalized = inputText.trim().toLowerCase();
  const matchedTerms = EMERGENCY_KEYWORDS.filter((kw) =>
    normalized.includes(kw.toLowerCase())
  );

  return {
    detected: matchedTerms.length > 0,
    matchedTerms: Array.from(new Set(matchedTerms)),
    inputText,
    timestamp: new Date().toISOString(),
  };
}
