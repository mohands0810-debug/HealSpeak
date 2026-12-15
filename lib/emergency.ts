import type { EmergencyAlert } from "./schemas";

// Kannada/Malayalam terms must be reviewed by a native speaker
const EMERGENCY_TERM_MAP: Array<{ keyword: string; label: string }> = [
  // English
  { keyword: "chest pain", label: "chest pain (നെഞ്ചുവേദന)" },
  { keyword: "chest tightness", label: "chest tightness (നെഞ്ചിൽ ഭാരം)" },
  { keyword: "breathless", label: "breathlessness (ശ്വാസം മുട്ടൽ)" },
  { keyword: "breathlessness", label: "breathlessness (ശ്വാസം മുട്ടൽ)" },
  { keyword: "difficulty breathing", label: "difficulty breathing (ശ്വാസതടസ്സം)" },
  { keyword: "shortness of breath", label: "shortness of breath (ശ്വാസം മുട്ടൽ)" },
  { keyword: "can't breathe", label: "cannot breathe (ശ്വാസം എടുക്കാൻ കഴിയുന്നില്ല)" },
  { keyword: "cannot breathe", label: "cannot breathe (ശ്വാസം എടുക്കാൻ കഴിയുന്നില്ല)" },
  { keyword: "fainting", label: "fainting (ബോധക്ഷയം)" },
  { keyword: "fainted", label: "fainted (ബോധക്ഷയം)" },
  { keyword: "unconscious", label: "unconscious (ബോധരഹിതം)" },
  { keyword: "severe bleeding", label: "severe bleeding (കഠിനമായ രക്തസ്രാവം)" },
  { keyword: "heavy bleeding", label: "heavy bleeding (കഠിനമായ രക്തസ്രാവം)" },
  { keyword: "vomiting blood", label: "vomiting blood (രക്തം ഛർദ്ദിക്കുന്നു)" },
  { keyword: "seizure", label: "seizure (അപസ്മാരം)" },
  { keyword: "suicidal", label: "suicidal ideation" },

  // Kannada (script + transliterated)
  { keyword: "ಎದೆ ನೋವು", label: "ಎದೆ ನೋವು (Chest pain)" },
  { keyword: "ಉಸಿರಾಟದ ತೊಂದರೆ", label: "ಉಸಿರಾಟದ ತೊಂದರೆ (Breathlessness)" },
  { keyword: "ಮೂರ್ಛೆ", label: "ಮೂರ್ಛೆ (Fainting)" },
  { keyword: "ತೀವ್ರ ರಕ್ತಸ್ರಾವ", label: "ತೀವ್ರ ರಕ್ತಸ್ರಾವ (Severe bleeding)" },
  { keyword: "ede novu", label: "ede novu (Chest pain)" },

  // Malayalam (script + transliterated)
  { keyword: "നെഞ്ചുവേദന", label: "നെഞ്ചുവേദന (Chest pain)" },
  { keyword: "നെഞ്ച് വേദന", label: "നെഞ്ച് വേദന (Chest pain)" },
  { keyword: "ശ്വാസതടസ്സം", label: "ശ്വാസതടസ്സം (Breathlessness)" },
  { keyword: "ശ്വാസം മുട്ടൽ", label: "ശ്വാസം മുട്ടൽ (Breathlessness)" },
  { keyword: "ബോധക്ഷയം", label: "ബോധക്ഷയം (Fainting)" },
  { keyword: "കഠിനമായ രക്തസ്രാവം", label: "കഠിനമായ രക്തസ്രാവം (Severe bleeding)" },
  { keyword: "രക്തം ഛർദ്ദിക്കുന്നു", label: "രക്തം ഛർദ്ദിക്കുന്നു (Vomiting blood)" },
  { keyword: "nenju vedana", label: "nenju vedana (Chest pain)" },
  { keyword: "shwasamuttal", label: "shwasamuttal (Breathlessness)" },
];

/**
 * Deterministic emergency keyword scan (runs BEFORE any LLM call).
 */
export function scanEmergencyKeywords(inputText: string): EmergencyAlert {
  const normalized = inputText.trim().toLowerCase();
  const matchedTerms = EMERGENCY_TERM_MAP.filter(({ keyword }) =>
    normalized.includes(keyword.toLowerCase())
  ).map(({ label }) => label);

  return {
    detected: matchedTerms.length > 0,
    matchedTerms: Array.from(new Set(matchedTerms)),
    inputText,
    timestamp: new Date().toISOString(),
  };
}
