# HealSpeak

> **"Beyond Translation. Towards Verified Understanding."**  
> *"Others translate. HealSpeak verifies meaning and measures understanding."*

HealSpeak is a Clinical Communication Integrity System built for cross-language clinical consultations where a doctor communicates in **English** or **Kannada** and the patient only understands **Malayalam**.

> **Disclaimer:** Synthetic demo data - not medical advice. Session memory only (no database, no `localStorage`, no stored patient data).

## Tech Stack
- **Next.js App Router** (TypeScript) + **Tailwind CSS** + **lucide-react**
- **Zod** for all API schemas and LLM JSON validation
- **Zustand** + **BroadcastChannel** for real-time cross-tab session sync (no DB)
- **LLM Adapter** (`lib/llm.ts`): Gemini (`@google/genai`, default) or Anthropic (`@anthropic-ai/sdk`) via `LLM_PROVIDER`, `LLM_API_KEY`, `LLM_MODEL`, and `MOCK_MODE`
- **Web Speech API**: `SpeechRecognition` (`en-IN` / `kn-IN` / `ml-IN`) and `speechSynthesis` (`ml-IN`) with automatic text-only fallback

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure environment variables:
   ```bash
   cp .env.example .env
   ```
   - To run the full demo offline without an API key, keep `MOCK_MODE=true`.
   - To use a live LLM, set `MOCK_MODE=false`, `LLM_PROVIDER=gemini` (or `anthropic`), `LLM_API_KEY=...`, and `LLM_MODEL=...`.
3. Run the development server:
   ```bash
   npm run dev
   ```
4. Run unit tests for the Critical-Word Guard:
   ```bash
   npm run test:guard
   ```

## 6-Step Live Demo Script

Open two browser tabs side-by-side: **Tab A** at `/doctor` and **Tab B** at `/patient` (same browser, synced via `BroadcastChannel`).

1. **Doctor enters instruction**: In Tab A (`/doctor`), click **Load demo case** (`"Take one tablet twice daily after meals for five days. Do not take alcohol."`).
2. **Extraction**: Click **Verify & Translate**. HealSpeak redacts PII (`lib/redact.ts`) and extracts structured fields (`dose`, `frequency_per_day`, `timing`, `duration_days`, `negations`).
3. **Malayalam Care Card**: HealSpeak translates the instruction into simple Malayalam and runs an independent English back-translation.
4. **Guard verifies**: The deterministic Critical-Word Guard (`lib/guard.ts`) compares original vs back-translated fields and marks the care card **Verified**. *(Optional: click **Demo: inject translation error** to see the Guard block the care card with `"Unverified - doctor review needed"`.)*
5. **Patient answers wrongly**: In Tab B (`/patient`), view the Malayalam care card, click **Listen** for audio, and in Teach-back Question 2 (*"When should you take this medicine?"*), tap **Before meals** (`ഭക്ഷണത്തിന് മുമ്പ്`).
6. **Doctor alerted**: Tab A (`/doctor`) immediately updates the **Clarification Needed** panel showing **Expected: After meals** vs **Patient Understood: Before meals**. *(You can also type `"chest pain"` or `"നെഞ്ചുവേദന"` in the Urgent Symptom box to trigger the deterministic Emergency escalation banner.)*

## Evaluation (`/evaluate`)
Visit `/evaluate` to run 25 synthetic test cases (20 error cases across dosage, timing, negation, duration + 5 clean controls) and inspect live computed error detection rate, false alarm rate, field preservation rate, and per-case results.

---
*AI-assisted build - disclosed per event rules.*
