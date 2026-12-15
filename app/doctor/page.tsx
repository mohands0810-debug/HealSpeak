"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import {
  AlertOctagon,
  AlertTriangle,
  ArrowRight,
  Bug,
  CheckCircle2,
  Loader2,
  Mic,
  MicOff,
  RefreshCw,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useHealSpeakStore } from "@/lib/store";
import { DEMO_INSTRUCTION_EN } from "@/lib/mock";
import {
  ProcessInstructionResponseSchema,
  type GuardFieldStatus,
} from "@/lib/schemas";
import { StepTracker } from "@/components/StepTracker";
import { Toast, type ToastMessage } from "@/components/Toast";
import {
  createSpeechRecognition,
  ensureMicPermission,
  formatSpeechError,
  isSpeechRecognitionSupported,
  type SpeechRecognitionLike,
} from "@/lib/speech";

function StatusBadge({ status }: { status: GuardFieldStatus }) {
  if (status === "match") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800 border border-emerald-200">
        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
        Match
      </span>
    );
  }
  if (status === "missing") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-900 border border-amber-200">
        <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
        Missing
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-red-800 border border-red-200">
      <AlertOctagon className="h-3.5 w-3.5" aria-hidden="true" />
      Mismatch
    </span>
  );
}

export default function DoctorPage() {
  const {
    patientComplaintMl,
    patientComplaintEn,
    sourceLang,
    rawInput,
    redactedText,
    redactedItems,
    fieldsOriginal,
    malayalamText,
    backTranslation,
    guard,
    doctorOverride,
    currentStep,
    teachBackQuestions,
    teachBackResults,
    lowConfidenceCount,
    emergencyAlert,
    setSourceLang,
    setRawInput,
    setPipelineResult,
    setDoctorOverride,
    setCurrentStep,
    resetSession,
  } = useHealSpeakStore();

  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const [lastSubmittedInput, setLastSubmittedInput] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const showToast = (type: ToastMessage["type"], text: string) => {
    setToast({ id: Date.now(), type, text });
  };

  const handleLoadDemo = () => {
    setSourceLang("en");
    setRawInput(DEMO_INSTRUCTION_EN);
    setErrorMsg(null);
    showToast("info", "Loaded demo clinical instruction.");
  };

  const handleVoiceInput = async () => {
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }

    if (!isSpeechRecognitionSupported()) {
      showToast(
        "error",
        "Voice input is not supported in this browser. Please type the instruction."
      );
      return;
    }

    const perm = await ensureMicPermission();
    if (!perm.ok) {
      showToast("error", perm.error ?? "Microphone access denied.");
      return;
    }

    const langCode = sourceLang === "kn" ? "kn-IN" : "en-IN";
    const recognition = createSpeechRecognition(langCode);
    if (!recognition) return;

    recognitionRef.current = recognition;
    setListening(true);
    const baseText = rawInput.trim();
    let finalizedText = "";

    recognition.onresult = (event) => {
      let interimText = "";
      const startIdx = event.resultIndex ?? 0;
      for (let i = startIdx; i < event.results.length; i++) {
        const res = event.results[i];
        const piece = res?.[0]?.transcript ?? "";
        if (res.isFinal) {
          finalizedText = finalizedText
            ? `${finalizedText} ${piece.trim()}`
            : piece.trim();
        } else {
          interimText += piece;
        }
      }
      const combined = [baseText, finalizedText, interimText.trim()]
        .filter(Boolean)
        .join(" ");
      setRawInput(combined);
    };
    recognition.onerror = (event) => {
      if (event.error === "no-speech") {
        // Keep listening or gently inform without crashing if user paused
        return;
      }
      setListening(false);
      recognitionRef.current = null;
      showToast("error", formatSpeechError(event.error));
    };
    recognition.onend = () => {
      setListening(false);
      recognitionRef.current = null;
      if (finalizedText) {
        showToast("success", "Voice transcript captured.");
      }
    };
    recognition.start();
  };

  const runPipeline = async (injectError = false, overrideText?: string) => {
    const textToProcess = (overrideText ?? rawInput).trim();
    if (!textToProcess) {
      setErrorMsg("Please enter or dictate a clinical instruction first.");
      return;
    }
    setErrorMsg(null);
    setLoading(true);
    setCurrentStep("extract");

    try {
      const res = await fetch("/api/instruction/process", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: textToProcess,
          sourceLang,
          injectError,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to process instruction");
      }

      const parsed = ProcessInstructionResponseSchema.parse(data);
      setLastSubmittedInput(textToProcess);
      setPipelineResult(parsed);
      setRawInput("");

      if (parsed.guard.verified) {
        showToast(
          "success",
          "Critical-Word Guard verified meaning. Care card ready for patient."
        );
      } else {
        showToast(
          "error",
          "Guard detected a critical mismatch! Patient card blocked."
        );
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Pipeline error";
      setErrorMsg(msg);
      showToast("error", msg);
      setCurrentStep("idle");
    } finally {
      setLoading(false);
    }
  };

  const isPatientReady = Boolean(guard && (guard.verified || doctorOverride));

  const issues = teachBackResults.filter(
    (r) => r.status === "mismatch" || r.status === "uncertain"
  );
  const allTeachBackDone =
    teachBackQuestions.length > 0 &&
    teachBackResults.length >= teachBackQuestions.length;
  const allUnderstood = allTeachBackDone && issues.length === 0;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
            Doctor Console
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Enter or dictate instructions in English or Kannada. HealSpeak
            verifies Malayalam meaning before the patient sees it.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              resetSession();
              setErrorMsg(null);
              showToast("info", "Session cleared.");
            }}
            className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-teal-600"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            <span>Reset</span>
          </button>
          {isPatientReady && (
            <Link
              href="/patient"
              className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-teal-800 focus:outline-none focus:ring-2 focus:ring-teal-600"
            >
              <span>Open Patient View</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          )}
        </div>
      </div>

      {/* Step progress tracker */}
      <StepTracker currentStep={currentStep} />

      {/* Emergency alert banner from patient */}
      {emergencyAlert?.detected && (
        <div
          role="alert"
          className="rounded-2xl border-2 border-red-500 bg-red-50 p-5 shadow-sm"
        >
          <div className="flex items-start gap-3">
            <AlertOctagon
              className="h-6 w-6 shrink-0 text-red-700"
              aria-hidden="true"
            />
            <div className="space-y-1">
              <h2 className="text-base font-bold text-red-900">
                EMERGENCY ESCALATION FROM PATIENT
              </h2>
              <p className="text-sm text-red-800">
                Patient input matched urgent symptom keywords:{" "}
                <strong className="font-semibold">
                  {emergencyAlert.matchedTerms.join(", ")}
                </strong>
              </p>
              <p className="text-xs text-red-700">
                Input: &ldquo;{emergencyAlert.inputText}&rdquo;
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Patient's Reported Problem (from Patient intake) */}
      {patientComplaintEn && (
        <section
          aria-label="Patient reported problem"
          className="rounded-2xl border border-teal-200 bg-teal-50/70 p-5 shadow-sm"
        >
          <h2 className="text-xs font-bold uppercase tracking-wider text-teal-800">
            Patient&apos;s Reported Problem (Translated from Malayalam)
          </h2>
          <p className="mt-1.5 text-base font-semibold text-slate-900">
            {patientComplaintEn}
          </p>
          {patientComplaintMl && (
            <p className="mt-1 text-sm text-slate-600 font-malayalam">
              Original: {patientComplaintMl}
            </p>
          )}
        </section>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left column: Input + Malayalam output */}
        <div className="space-y-6 lg:col-span-6">
          <section
            aria-label="Doctor instruction input"
            className="rounded-2xl border border-teal-100 bg-white p-5 shadow-sm sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4">
              <div
                role="group"
                aria-label="Source language"
                className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1"
              >
                <button
                  type="button"
                  onClick={() => setSourceLang("en")}
                  className={`min-h-[40px] rounded-lg px-3.5 text-sm font-semibold transition-colors ${
                    sourceLang === "en"
                      ? "bg-teal-700 text-white shadow-sm"
                      : "text-slate-700 hover:bg-white"
                  }`}
                >
                  English
                </button>
                <button
                  type="button"
                  onClick={() => setSourceLang("kn")}
                  className={`min-h-[40px] rounded-lg px-3.5 text-sm font-semibold transition-colors font-kannada ${
                    sourceLang === "kn"
                      ? "bg-teal-700 text-white shadow-sm"
                      : "text-slate-700 hover:bg-white"
                  }`}
                >
                  ಕನ್ನಡ (Kannada)
                </button>
              </div>

              <button
                type="button"
                onClick={handleLoadDemo}
                className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50 px-3.5 py-2 text-sm font-semibold text-teal-900 hover:bg-teal-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
              >
                <Sparkles className="h-4 w-4 text-teal-700" aria-hidden="true" />
                <span>Load demo case</span>
              </button>
            </div>

            <label
              htmlFor="doctor-instruction-input"
              className="block text-sm font-semibold text-slate-800"
            >
              Doctor&apos;s Clinical Instruction
            </label>
            <textarea
              id="doctor-instruction-input"
              rows={4}
              value={rawInput}
              onChange={(e) => setRawInput(e.target.value)}
              placeholder={
                sourceLang === "kn"
                  ? "ಕನ್ನಡದಲ್ಲಿ ಔಷಧಿ ಸೂಚನೆಗಳನ್ನು ಟೈಪ್ ಮಾಡಿ ಅಥವಾ ಮೈಕ್ ಬಳಸಿ..."
                  : "e.g., Take one tablet twice daily after meals for five days. Do not take alcohol."
              }
              className="mt-2 w-full rounded-xl border border-slate-300 bg-white p-3.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600"
            />

            {errorMsg && (
              <p role="alert" className="mt-2 text-sm font-medium text-red-700">
                {errorMsg}
              </p>
            )}

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleVoiceInput}
                aria-label={
                  listening ? "Listening for voice input" : "Dictate instruction"
                }
                className={`inline-flex min-h-[48px] items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-teal-600 ${
                  listening
                    ? "border-red-300 bg-red-50 text-red-800"
                    : "border-slate-300 bg-white text-slate-800 hover:bg-slate-50"
                }`}
              >
                {listening ? (
                  <MicOff className="h-4 w-4 text-red-600" aria-hidden="true" />
                ) : (
                  <Mic className="h-4 w-4 text-teal-700" aria-hidden="true" />
                )}
                <span>{listening ? "Stop Mic (Listening...)" : "Mic"}</span>
              </button>

              <button
                type="button"
                disabled={loading}
                onClick={() => runPipeline(false)}
                className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-teal-800 disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-teal-600"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Verifying...</span>
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4" aria-hidden="true" />
                    <span>Verify &amp; Translate</span>
                  </>
                )}
              </button>

              <button
                type="button"
                disabled={loading}
                onClick={() => runPipeline(true)}
                className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-amber-600"
                title="Alters dose in translation/back-translation to demonstrate Guard blocking"
              >
                <Bug className="h-4 w-4 text-amber-700" aria-hidden="true" />
                <span>Demo: inject translation error</span>
              </button>
            </div>
          </section>

          {/* Privacy Shield + Translation Preview */}
          {loading ? (
            <div className="animate-pulse space-y-3 rounded-2xl border border-teal-100 bg-white p-6">
              <div className="h-4 w-1/3 rounded bg-slate-200" />
              <div className="h-16 w-full rounded bg-slate-100" />
              <div className="h-12 w-full rounded bg-slate-100" />
            </div>
          ) : (
            guard && (
              <section
                aria-label="Translation and back-translation"
                className="space-y-4 rounded-2xl border border-teal-100 bg-white p-5 shadow-sm sm:p-6"
              >
                {redactedItems.length > 0 && (
                  <div className="rounded-xl border border-teal-200 bg-teal-50 p-3 text-xs text-teal-900">
                    <span className="font-bold">Privacy Shield:</span> Redacted{" "}
                    {redactedItems.join(", ")} before LLM processing.
                    <p className="mt-1 font-mono text-[11px] text-teal-800">
                      {redactedText}
                    </p>
                  </div>
                )}

                <div>
                  <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Malayalam Care Card Text
                  </h2>
                  <p className="mt-1.5 rounded-xl bg-teal-50/70 p-3.5 text-base font-medium leading-relaxed text-slate-900 font-malayalam">
                    {malayalamText}
                  </p>
                </div>

                <div>
                  <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Independent Back-Translation (English)
                  </h2>
                  <p className="mt-1.5 rounded-xl bg-slate-50 p-3.5 text-sm text-slate-700">
                    {backTranslation}
                  </p>
                </div>
              </section>
            )
          )}
        </div>

        {/* Right column: Critical-Word Guard + Clarification panel */}
        <div className="space-y-6 lg:col-span-6">
          {/* Guard Result */}
          <section
            aria-label="Critical-Word Guard"
            className="rounded-2xl border border-teal-100 bg-white p-5 shadow-sm sm:p-6"
          >
            <div className="flex items-center justify-between gap-2 pb-4">
              <h2 className="text-lg font-bold text-slate-900">
                Critical-Word Guard
              </h2>
              {guard &&
                (guard.verified ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-900">
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                    Verified
                  </span>
                ) : doctorOverride ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">
                    <ShieldAlert className="h-4 w-4" aria-hidden="true" />
                    Doctor Override Active
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-red-100 px-3 py-1 text-xs font-bold text-red-900">
                    <ShieldAlert className="h-4 w-4" aria-hidden="true" />
                    Unverified - doctor review needed
                  </span>
                ))}
            </div>

            {!guard && !loading && (
              <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center text-sm text-slate-500">
                Run &ldquo;Verify &amp; Translate&rdquo; to inspect extracted
                clinical fields and Guard verification.
              </div>
            )}

            {guard && !guard.verified && !doctorOverride && (
              <div
                role="alert"
                className="mb-4 space-y-3 rounded-xl border border-red-200 bg-red-50 p-4"
              >
                <p className="text-sm font-bold text-red-900">
                  Unverified - doctor review needed. Patient care card is
                  BLOCKED until resolved.
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => runPipeline(false, lastSubmittedInput)}
                    className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-sm font-semibold text-red-900 border border-red-300 hover:bg-red-100 focus:outline-none focus:ring-2 focus:ring-red-600"
                  >
                    <RefreshCw className="h-4 w-4" aria-hidden="true" />
                    <span>Re-translate</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDoctorOverride(true);
                      showToast(
                        "info",
                        "Doctor manual override approved. Patient card unlocked."
                      );
                    }}
                    className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800 focus:outline-none focus:ring-2 focus:ring-red-600"
                  >
                    <span>Doctor override (approve manually)</span>
                  </button>
                </div>
              </div>
            )}

            {guard && fieldsOriginal && (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                      <th className="py-2 pr-3 font-semibold">Field</th>
                      <th className="py-2 pr-3 font-semibold">Original</th>
                      <th className="py-2 pr-3 font-semibold">Back-Trans</th>
                      <th className="py-2 font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {guard.fields.map((row) => (
                      <tr
                        key={row.field}
                        className={
                          row.status !== "match" &&
                          row.field !== "drug" &&
                          row.field !== "warnings"
                            ? "bg-red-50/50"
                            : ""
                        }
                      >
                        <td className="py-2.5 pr-3 font-mono text-xs font-semibold text-slate-800">
                          {row.field}
                        </td>
                        <td className="py-2.5 pr-3 text-slate-700">
                          {row.original ?? (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className="py-2.5 pr-3 text-slate-700">
                          {row.translated ?? (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className="py-2.5">
                          <StatusBadge status={row.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Clarification Needed / Teach-back Status Panel */}
          <section
            aria-label="Teach-back clarification panel"
            className="rounded-2xl border border-teal-100 bg-white p-5 shadow-sm sm:p-6"
          >
            <div className="flex items-center justify-between gap-2 pb-3">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Clarification Needed
              </h2>
              <div className="flex items-center gap-2">
                {lowConfidenceCount > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-900">
                    <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                    Noisy voice ({lowConfidenceCount})
                  </span>
                )}
                {allUnderstood && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-900">
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    Understanding verified
                  </span>
                )}
              </div>
            </div>

            {teachBackResults.length === 0 ? (
              <p className="text-sm text-slate-500">
                Waiting for patient teach-back responses from the Patient tab.
              </p>
            ) : issues.length === 0 ? (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-900">
                {allUnderstood
                  ? "All teach-back checks passed. Patient understanding verified."
                  : `${teachBackResults.length} of ${teachBackQuestions.length} teach-back checks answered correctly so far.`}
              </div>
            ) : (
              <ul className="space-y-3">
                {issues.map((item) => (
                  <li
                    key={item.questionId}
                    className="rounded-xl border border-red-200 bg-red-50 p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold uppercase tracking-wide text-red-800">
                        {item.questionId} — {item.status}
                      </span>
                      <span className="text-xs text-red-700">
                        via {item.source} ({Math.round(item.confidence * 100)}%)
                      </span>
                    </div>
                    <div className="mt-2 grid grid-cols-2 gap-3 text-sm">
                      <div>
                        <span className="block text-xs text-slate-500">
                          Expected
                        </span>
                        <span className="font-semibold text-slate-900">
                          {item.expected}
                        </span>
                      </div>
                      <div>
                        <span className="block text-xs text-slate-500">
                          Patient Understood
                        </span>
                        <span className="font-semibold text-red-900">
                          {item.understood}
                        </span>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
