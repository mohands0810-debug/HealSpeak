<div align="center">

# 🩺 HealSpeak

### *Beyond Translation. Towards Verified Understanding.*

> **"Others translate. HealSpeak verifies meaning and measures understanding."**

[![Next.js](https://img.shields.io/badge/Next.js-15-black?logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Zod](https://img.shields.io/badge/Zod-Validated-3E67B1)](https://zod.dev/)
[![CI](https://github.com/mohands0810-debug/HealSpeak/actions/workflows/ci.yml/badge.svg)](https://github.com/mohands0810-debug/HealSpeak/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-0F766E.svg)](LICENSE)

*Built for **CUREX 2026** — Clinical Communication Integrity System*

[Architecture](#-the-healspeak-solution) · [Features](#-key-features) · [Screenshots](#-screenshots) · [Tech Stack](#️-tech-stack) · [Getting Started](#-getting-started)

</div>

---

## ⚠️ Clinical & Privacy Notice

- **Synthetic demo data only — not medical advice.**
- **Zero database & zero `localStorage`**: all session state lives in temporary browser memory and syncs across same-browser tabs via `BroadcastChannel`.
- **PII Redaction**: emails, phone numbers, 12-digit IDs, and `"my name is ..."` patterns are stripped deterministically before any LLM call.
- **Native-speaker review**: Malayalam and Kannada fixtures, teach-back prompts, and emergency terms are marked in code for native clinician review before clinical use.

---

## 🎯 The Problem

In cross-language consultations—such as a doctor speaking **English or Kannada** and a patient who only understands **Malayalam**—raw machine translation only converts words. It never verifies whether a **dose**, **meal timing**, **duration**, or **`"do not"` prohibition** survived translation, and it never checks whether the patient actually understood.

## 💡 The HealSpeak Solution

HealSpeak closes the loop with **6 deterministic & AI-assisted safety layers**:

```mermaid
flowchart LR
    P1["1. Patient Intake (ML)<br/>Voice / Text + Emergency Scan"] --> D1["2. Doctor Console (EN / KN)<br/>PII Redact + Extract Fields (A)"]
    D1 --> T1["3. Translate (ML)<br/>+ Blind Back-Translation (EN)"]
    T1 --> G1{"4. Critical-Word Guard<br/>(Deterministic Code)"}
    G1 -- "Mismatch / Missing" --> B1["BLOCKED<br/>Field Diff + Re-translate / Override"]
    G1 -- "Verified" --> C1["5. Bilingual Care Card<br/>Pictograms + Audio + Print/Share"]
    C1 --> TB["6. Tap / Voice Teach-Back<br/>+ Noise Confidence Mode"]
    TB -- "Mismatch / Uncertain" --> D2["Doctor Clarification Alert"]
```

---

## ✨ Key Features

| Module | What It Does | Route / File |
| :--- | :--- | :--- |
| **Patient Intake** | Malayalam voice/text symptom capture translated to English for the doctor | `/patient`, [`app/api/patient/intake/route.ts`](app/api/patient/intake/route.ts) |
| **Privacy Shield** | Deterministic regex redaction of emails, phones, 12-digit IDs & names before LLM calls | [`lib/redact.ts`](lib/redact.ts) |
| **Critical-Word Guard** | Independent blind back-translation + deterministic code comparator (dose, frequency, timing, duration, negations) | [`lib/guard.ts`](lib/guard.ts), [`lib/guard.test.ts`](lib/guard.test.ts) |
| **Doctor Console** | EN/KN input, continuous mic dictation, demo error injection, Guard diff table, Clarification & Emergency panels | [`app/doctor/page.tsx`](app/doctor/page.tsx) |
| **Bilingual Care Card** | Malayalam + English pictogram summary with Web Speech `ml-IN` read-aloud & text-only fallback | [`app/patient/page.tsx`](app/patient/page.tsx) |
| **Printable / Caregiver Card** | Print/PDF stylesheet, Web Share / clipboard copy, and Family Member / Caregiver toggle | [`app/care-card/page.tsx`](app/care-card/page.tsx) |
| **Noise & Confidence Mode** | Live speech confidence indicator; low-confidence prompts *"Please repeat"* in Malayalam + tap fallback | [`lib/speech.ts`](lib/speech.ts) |
| **Emergency Keyword Guard** | Deterministic EN/KN/ML scan before any LLM call + 1-tap quick chips alerting the doctor | [`lib/emergency.ts`](lib/emergency.ts) |
| **Live Guard Evaluation** | 25 synthetic cases (20 error + 5 control) computing error detection, false alarm & field preservation live | [`app/evaluate/page.tsx`](app/evaluate/page.tsx), [`lib/evalCases.ts`](lib/evalCases.ts) |
| **Dark / Light Theme** | Pure black-and-white high-contrast dark mode toggle in the top navbar | [`app/globals.css`](app/globals.css) |

---

## 📸 Screenshots

| Landing Page | Doctor Console & Guard |
| :---: | :---: |
| ![HealSpeak Landing](docs/screenshots/landing.png) | ![Doctor Console](docs/screenshots/doctor.png) |
| **Patient Intake & Care View** | **Live Synthetic Guard Evaluation** |
| ![Patient View](docs/screenshots/patient.png) | ![Evaluation Dashboard](docs/screenshots/evaluate.png) |

---

## 🛠️ Tech Stack

- **Framework**: Next.js 15 (App Router), React 19, TypeScript
- **Styling & Icons**: Tailwind CSS v4, `lucide-react`, `Noto Sans` / `Noto Sans Malayalam` / `Noto Sans Kannada`
- **Validation & State**: `zod` (API + LLM JSON schema enforcement), `zustand` + `BroadcastChannel`
- **LLM Adapter**: [`lib/llm.ts`](lib/llm.ts) supporting Gemini (`@google/genai`, default) & Anthropic (`@anthropic-ai/sdk`), with offline `MOCK_MODE`
- **Speech**: Browser Web Speech API (`SpeechRecognition` for `en-IN` / `kn-IN` / `ml-IN`; `speechSynthesis` for `ml-IN`)

---

## 📂 Project Structure

```text
app/
  page.tsx                        # Landing page & 5-step loop overview
  doctor/page.tsx                 # Doctor console, Guard diff & Clarification panel
  patient/page.tsx                # Patient intake, Care Card, Teach-Back & Emergency chips
  care-card/page.tsx              # Printable / Shareable Caregiver Care Card
  evaluate/page.tsx               # Live 25-case synthetic Guard evaluation dashboard
  api/
    patient/intake/route.ts       # PII redaction, emergency scan & ML -> EN summary
    instruction/process/route.ts  # 4-call extraction/back-translation + Guard pipeline
    teachback/questions/route.ts  # Deterministic options + Malayalam question translation
    teachback/evaluate/route.ts   # Emergency scan + voice answer evaluation
    eval/run/route.ts             # Live runner for 25 synthetic evaluation cases
components/                       # Navbar, Footer, Logo, StepTracker, Toast
lib/                              # llm, schemas, prompts, guard, redact, emergency, speech, store, mock, evalCases
docs/ARCHITECTURE.md              # Detailed architectural decisions
```

---

## 🚀 Getting Started

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment variables
```bash
cp .env.example .env
```

| Variable | Description | Example |
| :--- | :--- | :--- |
| `LLM_PROVIDER` | `gemini` (default) or `anthropic` | `gemini` |
| `LLM_API_KEY` | Your Gemini or Anthropic API key | *(empty in mock mode)* |
| `LLM_MODEL` | Model identifier (never hardcoded) | `gemini-3.5-flash-lite` |
| `MOCK_MODE` | `true` for offline deterministic fixtures, `false` for live LLM | `false` |

### 3. Run locally & run tests
```bash
npm run dev          # Start at http://localhost:3000
npm run test:guard   # Run Critical-Word Guard unit tests (8/8)
npm run build        # Production build check
```

---

## 🧪 Verification & Safety Guarantees

- **Type Safety**: Strict TypeScript (`npx tsc --noEmit`) + Zod runtime validation on all API routes and LLM outputs.
- **Deterministic Safety Unit Tests**: `npm run test:guard` verifies dose matching, Kannada unit normalization, missing timing, dropped negations, duration mismatches, and informational warnings.
- **Continuous Integration**: [GitHub Actions CI](.github/workflows/ci.yml) runs typecheck, unit tests, and production build on every push to `main`.

---

<div align="center">
<sub>AI-assisted build — disclosed per event rules. See <a href="docs/ARCHITECTURE.md">docs/ARCHITECTURE.md</a> and <a href="CONTRIBUTING.md">CONTRIBUTING.md</a>.</sub>
</div>
