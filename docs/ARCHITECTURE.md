# HealSpeak Architecture

> **"Beyond Translation. Towards Verified Understanding."**  
> *"Others translate. HealSpeak verifies meaning and measures understanding."*

## 1. Overview & Problem
HealSpeak is a Clinical Communication Integrity System designed for cross-language clinical consultations where a doctor communicates in English or Kannada (`en` / `kn`) and the patient only understands Malayalam (`ml`). Rather than trusting raw machine translation, HealSpeak verifies that critical clinical meaning survived translation and verifies that the patient actually understood it via cross-language teach-back.

## 2. Hard Constraints
- **Synthetic data only**: No real patient data, no database, no `localStorage`.
- **Session memory only**: Client state lives in Zustand (`lib/store.ts`) and syncs across same-browser tabs/windows using `BroadcastChannel`.
- **Live metrics only**: All evaluation metrics on `/evaluate` are computed live from `lib/evalCases.ts`.
- **Visible disclaimer**: Every page displays `"Synthetic demo data - not medical advice"`.

## 3. Tech Stack
- **Framework**: Next.js App Router (TypeScript)
- **Styling**: Tailwind CSS + `lucide-react` icons + `Noto Sans Malayalam` / `Noto Sans Kannada` via `next/font/google`
- **Validation**: `zod` for all API contracts and LLM JSON outputs
- **State**: `zustand` + `BroadcastChannel` (`healspeak-session-sync`)
- **LLM Adapter**: `lib/llm.ts` supporting Gemini (`@google/genai`, default) and Anthropic (`@anthropic-ai/sdk`), configured via `LLM_PROVIDER`, `LLM_API_KEY`, `LLM_MODEL`, and `MOCK_MODE`.
- **Speech**: Browser Web Speech API (`SpeechRecognition` for `kn-IN` / `ml-IN` / `en-IN`; `speechSynthesis` for `ml-IN`) with graceful text-only fallback if voices/mic are unavailable.

## 4. Core Pipelines

### 4.1 Instruction Verification Pipeline (`POST /api/instruction/process`)
1. **Privacy Shield (`lib/redact.ts`)**: Deterministic regex redaction of phone numbers, emails, 12-digit IDs, and `"my name is X"` patterns before any LLM call.
2. **LLM Call A**: Extract `InstructionFields` from the redacted original instruction.
3. **LLM Call B**: Translate the redacted instruction into simple, patient-friendly Malayalam.
4. **LLM Call C**: Independent back-translation of the Malayalam text into English (must NOT see the original text).
5. **LLM Call D**: Extract `InstructionFields` from the back-translation (independent of Call A).
6. **Critical-Word Guard (`lib/guard.ts`)**: Deterministic comparison of Call A vs Call D (no LLM). Numbers and enums must match exactly; negations are compared as normalized `snake_case` sets; warnings are informational. Any mismatch/missing value on `dose`, `frequency`, `timing`, `duration`, or `negations` sets `verified = false` and blocks the patient care card until re-translated or overridden by the doctor.

### 4.2 Cross-Language Teach-Back
1. **`POST /api/teachback/questions`**: Deterministically builds 3 questions (dose, timing/frequency, duration) from verified fields, translates question prompts to Malayalam via one LLM call, and attaches code-generated options (correct value + distractors) with icons and Malayalam labels.
2. **Tap Path**: Patient taps a large option card; evaluated deterministically in the client with `confidence = 1.0`.
3. **Voice Path (`POST /api/teachback/evaluate`)**: Patient speaks in Malayalam (`ml-IN`). Input is scanned by `lib/emergency.ts` first; if safe, one LLM call extracts `{ value, confidence }` and code compares it against the expected value (`confidence < 0.6` or missing value => `"uncertain"`).
4. **Escalation**: Any `"mismatch"` or `"uncertain"` result is synced via `BroadcastChannel` to the Doctor console's Clarification panel.

### 4.3 Deterministic Emergency Layer (`lib/emergency.ts`)
Scans every patient text/voice input before any LLM call against English, Kannada, and Malayalam emergency keywords (chest pain, breathlessness, fainting, severe bleeding, etc.). On match, triggers a red alert banner and notifies the Doctor console immediately.

### 4.4 Synthetic Evaluation (`POST /api/eval/run` & `/evaluate`)
Runs 25 synthetic cases (20 error cases across dosage, timing, negation, duration + 5 clean controls) through extraction + `guard.ts` and computes live error detection rate, false alarm rate, per-category breakdown, and field preservation rate.

## 5. Simplest-Option Architectural Decisions
- **Tailwind CSS v4**: Uses `@tailwindcss/postcss` and `@import "tailwindcss";` in `app/globals.css` (standard for Next 15+ scaffolds).
- **Single-browser demo sync**: `BroadcastChannel` is used for zero-backend real-time sync between `/doctor` and `/patient` tabs in the same browser.
- **No hardcoded model names**: `lib/llm.ts` reads `LLM_MODEL` from `process.env` and requires it when `MOCK_MODE !== "true"`.
