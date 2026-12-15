"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertOctagon,
  Ban,
  Calendar,
  CheckCircle2,
  Loader2,
  Mic,
  MicOff,
  Moon,
  Pill,
  Printer,
  Send,
  ShieldAlert,
  Sparkles,
  Sun,
  Utensils,
  Volume2,
} from "lucide-react";
import { useHealSpeakStore } from "@/lib/store";
import { scanEmergencyKeywords } from "@/lib/emergency";
import {
  createSpeechRecognition,
  ensureMicPermission,
  formatSpeechError,
  isSpeechRecognitionSupported,
  speakMalayalam,
  type SpeechRecognitionLike,
} from "@/lib/speech";
import type { TeachBackOption, TeachBackQuestion } from "@/lib/schemas";
import { Toast, type ToastMessage } from "@/components/Toast";

function OptionIcon({ icon }: { icon: string }) {
  if (icon === "pill") return <Pill className="h-6 w-6 text-teal-700" aria-hidden="true" />;
  if (icon === "moon") return <Moon className="h-6 w-6 text-indigo-700" aria-hidden="true" />;
  if (icon === "sun") return <Sun className="h-6 w-6 text-amber-600" aria-hidden="true" />;
  if (icon === "calendar")
    return <Calendar className="h-6 w-6 text-teal-700" aria-hidden="true" />;
  return <Utensils className="h-6 w-6 text-teal-700" aria-hidden="true" />;
}

const TIMING_ML_MAP: Record<string, string> = {
  before_meals: "ഭക്ഷണത്തിന് മുമ്പ്",
  after_meals: "ഭക്ഷണത്തിന് ശേഷം",
  with_meals: "ഭക്ഷണത്തോടൊപ്പം",
  empty_stomach: "വെറും വയറ്റിൽ",
  bedtime: "ഉറങ്ങുന്നതിന് മുമ്പ്",
  any: "എപ്പോൾ വേണമെങ്കിലും",
};

const UNIT_ML_MAP: Record<string, string> = {
  tablet: "ഗുളിക",
  tablets: "ഗുളിക",
  capsule: "ക്യാപ്സ്യൂൾ",
  capsules: "ക്യാപ്സ്യൂൾ",
  ml: "മില്ലി",
  mg: "മില്ലിഗ്രാം",
  drop: "തുള്ളി",
  drops: "തുള്ളി",
  puff: "പഫ്",
  tsp: "ടീസ്പൂൺ",
};

const NEGATION_ML_MAP: Record<string, string> = {
  no_alcohol: "മദ്യം ഒഴിവാക്കുക",
  do_not_crush: "ഗുളിക പൊടിക്കരുത്",
  do_not_drive: "വാഹനം ഓടിക്കരുത്",
  avoid_driving: "വാഹനം ഓടിക്കരുത്",
  do_not_skip: "മരുന്ന് മുടക്കരുത്",
};

export default function PatientPage() {
  const {
    patientComplaintMl,
    patientComplaintEn,
    fieldsOriginal,
    malayalamText,
    guard,
    doctorOverride,
    teachBackQuestions,
    teachBackResults,
    lastVoiceConfidence,
    emergencyAlert,
    setPatientComplaint,
    setTeachBackQuestions,
    recordTeachBackResult,
    recordVoiceConfidence,
    setEmergencyAlert,
  } = useHealSpeakStore();

  const [intakeText, setIntakeText] = useState(patientComplaintMl);
  const [intakeLoading, setIntakeLoading] = useState(false);
  const [intakeListening, setIntakeListening] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const fetchedForRef = useRef<string>("");
  const [loadingQuestions, setLoadingQuestions] = useState(false);
  const [voiceFallbackNotice, setVoiceFallbackNotice] = useState<string | null>(
    null
  );
  const [activeVoiceQ, setActiveVoiceQ] = useState<string | null>(null);
  const [symptomInput, setSymptomInput] = useState("");
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const showToast = (type: ToastMessage["type"], text: string) => {
    setToast({ id: Date.now(), type, text });
  };

  const isUnlocked = Boolean(guard && (guard.verified || doctorOverride));

  const loadTeachBackQuestions = React.useCallback(
    async (signal?: AbortSignal) => {
      if (!fieldsOriginal) return;
      const fieldsKey = JSON.stringify(fieldsOriginal);
      setLoadingQuestions(true);
      try {
        const res = await fetch("/api/teachback/questions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ fields: fieldsOriginal }),
          signal,
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Failed to load questions");
        }
        if (Array.isArray(data.questions)) {
          fetchedForRef.current = fieldsKey;
          setTeachBackQuestions(data.questions);
        }
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;
        showToast(
          "error",
          err instanceof Error
            ? err.message
            : "Could not load teach-back questions."
        );
      } finally {
        if (!signal?.aborted) {
          setLoadingQuestions(false);
        }
      }
    },
    [fieldsOriginal, setTeachBackQuestions]
  );

  useEffect(() => {
    if (!isUnlocked || !fieldsOriginal || teachBackQuestions.length > 0) {
      setLoadingQuestions(false);
      return;
    }

    const fieldsKey = JSON.stringify(fieldsOriginal);
    if (fetchedForRef.current === fieldsKey) {
      setLoadingQuestions(false);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);
    loadTeachBackQuestions(controller.signal);

    return () => {
      clearTimeout(timer);
      controller.abort();
      setLoadingQuestions(false);
    };
  }, [
    isUnlocked,
    fieldsOriginal,
    teachBackQuestions.length,
    loadTeachBackQuestions,
  ]);

  const handleListen = () => {
    const res = speakMalayalam(malayalamText);
    if (!res.supported) {
      setVoiceFallbackNotice(
        "Audio playback is not supported in this browser. Text-only mode active."
      );
    } else if (!res.hasMalayalamVoice) {
      setVoiceFallbackNotice(
        "No Malayalam (ml-IN) speech voice found on this device — showing text-only care card."
      );
    } else {
      setVoiceFallbackNotice(null);
    }
  };

  const handleTapOption = (
    question: TeachBackQuestion,
    option: TeachBackOption
  ) => {
    const correctOption = question.options.find((o) => o.isCorrect);
    const expectedLabel = correctOption
      ? `${correctOption.labelEn} (${correctOption.labelMl})`
      : question.field;

    recordTeachBackResult({
      questionId: question.id,
      expected: expectedLabel,
      understood: `${option.labelEn} (${option.labelMl})`,
      status: option.isCorrect ? "understood" : "mismatch",
      confidence: 1.0,
      source: "tap",
    });

    if (option.isCorrect) {
      showToast("success", "ശരിയാണ്! • Correct!");
    } else {
      showToast(
        "error",
        "ഡോക്ടറെ അറിയിച്ചിട്ടുണ്ട്: ഉത്തരം നിർദ്ദേശവുമായി പൊരുത്തപ്പെടുന്നില്ല. • Doctor notified: answer differs from prescription."
      );
    }
  };

  const handleVoiceAnswer = async (question: TeachBackQuestion) => {
    if (activeVoiceQ === question.id && recognitionRef.current) {
      recognitionRef.current.stop();
      setActiveVoiceQ(null);
      return;
    }

    if (!isSpeechRecognitionSupported()) {
      showToast(
        "error",
        "Voice input is not supported in this browser. Please tap an option above."
      );
      return;
    }

    const perm = await ensureMicPermission();
    if (!perm.ok) {
      showToast("error", perm.error ?? "Microphone access denied.");
      return;
    }

    const recognition = createSpeechRecognition("ml-IN");
    if (!recognition) return;

    recognitionRef.current = recognition;
    setActiveVoiceQ(question.id);
    recognition.onresult = async (event) => {
      const lastRes = event.results[event.results.length - 1];
      if (!lastRes?.isFinal) return;
      recognition.stop();

      const item = lastRes?.[0];
      const transcriptMl = item?.transcript ?? "";
      const rawConf =
        typeof item?.confidence === "number" && item.confidence > 0
          ? item.confidence
          : transcriptMl
          ? 0.85
          : 0.2;
      recordVoiceConfidence(rawConf);

      if (!transcriptMl || rawConf < 0.6) {
        showToast(
          "error",
          "ദയവായി വീണ്ടും പറയുക (ശബ്ദം വ്യക്തമല്ല) • Please repeat (noisy/low confidence) — or tap an option below."
        );
        return;
      }

      // Scan emergency keywords BEFORE any LLM call
      const emergency = scanEmergencyKeywords(transcriptMl);
      if (emergency.detected) {
        setEmergencyAlert(emergency);
        showToast("error", "Emergency symptom detected! Doctor alerted.");
        return;
      }

      const correctOpt = question.options.find((o) => o.isCorrect);
      const expectedValue =
        question.field === "timing"
          ? fieldsOriginal?.timing ?? "after_meals"
          : question.field === "dose"
          ? `${fieldsOriginal?.dose_amount ?? 1} ${
              fieldsOriginal?.dose_unit ?? "tablet"
            }`
          : String(fieldsOriginal?.duration_days ?? 5);

      try {
        const res = await fetch("/api/teachback/evaluate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            questionId: question.id,
            field: question.field,
            questionEn: question.textEn,
            expected: expectedValue,
            transcriptMl,
          }),
        });
        const data = await res.json();
        if (data.emergency?.detected) {
          setEmergencyAlert(data.emergency);
          showToast("error", "Emergency symptom detected! Doctor alerted.");
          return;
        }
        if (data.result) {
          recordTeachBackResult({
            ...data.result,
            expected: correctOpt?.labelEn ?? expectedValue,
          });
          showToast(
            data.result.status === "understood" ? "success" : "info",
            `ശബ്ദം രേഖപ്പെടുത്തി • Voice recorded: "${transcriptMl}"`
          );
        }
      } catch {
        showToast("error", "Could not evaluate voice answer.");
      }
    };
    recognition.onerror = (event) => {
      setActiveVoiceQ(null);
      showToast("error", formatSpeechError(event.error));
    };
    recognition.onend = () => {
      setActiveVoiceQ(null);
    };
    recognition.start();
  };

  const triggerEmergencyScan = (rawText: string) => {
    const alert = scanEmergencyKeywords(rawText);
    if (alert.detected) {
      setEmergencyAlert(alert);
      showToast(
        "error",
        "അടിയന്തര ലക്ഷണം കണ്ടെത്തി! ഡോക്ടറെ അറിയിച്ചിട്ടുണ്ട്. • URGENT: Emergency symptom detected. Doctor alerted!"
      );
    } else {
      showToast(
        "info",
        "അടിയന്തര ലക്ഷണങ്ങൾ ഒന്നും കണ്ടെത്തിയില്ല. • No emergency keywords detected in your message."
      );
    }
  };

  const handleSymptomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!symptomInput.trim()) return;
    triggerEmergencyScan(symptomInput);
    setSymptomInput("");
  };

  const EMERGENCY_QUICK_CHIPS = [
    { ml: "നെഞ്ചുവേദന", en: "Chest pain", keyword: "നെഞ്ചുവേദന" },
    { ml: "ശ്വാസം മുട്ടൽ", en: "Breathlessness", keyword: "ശ്വാസം മുട്ടൽ" },
    { ml: "ബോധക്ഷയം", en: "Fainting", keyword: "ബോധക്ഷയം" },
    { ml: "കഠിനമായ രക്തസ്രാവം", en: "Severe bleeding", keyword: "കഠിനമായ രക്തസ്രാവം" },
  ];

  const speakText = (text: string) => {
    const res = speakMalayalam(text);
    if (!res.supported) {
      setVoiceFallbackNotice(
        "ഈ ഉപകരണത്തിൽ ശബ്ദം ലഭ്യമല്ല — വായിച്ചു മനസ്സിലാക്കുക. • Audio playback is not supported in this browser."
      );
    } else if (!res.hasMalayalamVoice) {
      setVoiceFallbackNotice(
        "മലയാളം ശബ്ദം ഈ ഉപകരണത്തിൽ ലഭ്യമല്ല — എഴുതിയത് വായിക്കുക. • No Malayalam (ml-IN) speech voice found on this device — showing text-only."
      );
    } else {
      setVoiceFallbackNotice(null);
    }
  };

  const emergencyBanner = emergencyAlert?.detected ? (
    <div
      role="alert"
      className="rounded-2xl border-2 border-red-600 bg-red-50 p-5 shadow-sm"
    >
      <div className="flex items-start gap-3">
        <AlertOctagon
          className="h-7 w-7 shrink-0 text-red-700"
          aria-hidden="true"
        />
        <div>
          <h2 className="text-lg font-bold text-red-900 font-malayalam">
            അടിയന്തര സഹായം — ഡോക്ടറെ അറിയിച്ചിട്ടുണ്ട് • Urgent Symptom Alert Sent to Doctor
          </h2>
          <p className="mt-1 text-sm text-red-800 font-malayalam">
            കണ്ടെത്തിയ ലക്ഷണങ്ങൾ • Detected urgent terms:{" "}
            <strong>{emergencyAlert.matchedTerms.join(", ")}</strong>. ദയവായി
            ഉടൻ ഡോക്ടറുടെ സഹായം തേടുക. • Please seek immediate clinical
            attention.
          </p>
        </div>
      </div>
    </div>
  ) : null;

  const emergencySection = (
    <section
      aria-label="Urgent symptom check"
      className="rounded-2xl border border-red-200 bg-white p-5 shadow-sm sm:p-6"
    >
      <h2 className="text-base font-bold text-slate-900 font-malayalam">
        അടിയന്തര ലക്ഷണങ്ങൾ അറിയിക്കുക • Report Urgent Symptoms (Emergency Keyword Guard)
      </h2>
      <p className="mt-1 text-xs text-slate-600 font-malayalam">
        താഴെ പറയുന്ന ലക്ഷണങ്ങളിൽ ഒന്ന് ടാപ്പ് ചെയ്യുക അല്ലെങ്കിൽ ടൈപ്പ് ചെയ്യുക —
        ഡോക്ടർക്ക് ഉടൻ അടിയന്തര മുന്നറിയിപ്പ് ലഭിക്കും. • Tap a symptom below or
        type your own to alert the doctor immediately.
      </p>

      <div className="mt-3 flex flex-wrap gap-2">
        {EMERGENCY_QUICK_CHIPS.map((chip) => (
          <button
            key={chip.keyword}
            type="button"
            onClick={() => triggerEmergencyScan(chip.keyword)}
            className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-bold text-red-900 hover:bg-red-100 focus:outline-none focus:ring-2 focus:ring-red-600 font-malayalam"
          >
            <AlertOctagon className="h-4 w-4 text-red-700 shrink-0" aria-hidden="true" />
            <span>
              {chip.ml} • {chip.en}
            </span>
          </button>
        ))}
      </div>

      <form onSubmit={handleSymptomSubmit} className="mt-3 flex flex-wrap gap-2">
        <input
          type="text"
          value={symptomInput}
          onChange={(e) => setSymptomInput(e.target.value)}
          placeholder="മലയാളത്തിലോ ഇംഗ്ലീഷിലോ ടൈപ്പ് ചെയ്യുക • Type symptom..."
          aria-label="Urgent symptom input"
          className="min-h-[48px] flex-1 rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600"
        />
        <button
          type="submit"
          className="min-h-[48px] rounded-xl bg-red-700 px-4 text-sm font-semibold text-white hover:bg-red-800 focus:outline-none focus:ring-2 focus:ring-red-600"
        >
          അറിയിക്കുക • Check Symptom
        </button>
      </form>
    </section>
  );

  const handleIntakeVoice = async () => {
    if (intakeListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIntakeListening(false);
      return;
    }

    if (!isSpeechRecognitionSupported()) {
      showToast(
        "error",
        "Voice input is not supported in this browser. Please type your problem."
      );
      return;
    }

    const perm = await ensureMicPermission();
    if (!perm.ok) {
      showToast("error", perm.error ?? "Microphone access denied.");
      return;
    }

    const recognition = createSpeechRecognition("ml-IN");
    if (!recognition) return;

    recognitionRef.current = recognition;
    setIntakeListening(true);
    const baseText = intakeText.trim();
    let finalizedText = "";
    let lastConf = 0.85;

    recognition.onresult = (event) => {
      let interimText = "";
      const startIdx = event.resultIndex ?? 0;
      for (let i = startIdx; i < event.results.length; i++) {
        const res = event.results[i];
        const item = res?.[0];
        const piece = item?.transcript ?? "";
        if (typeof item?.confidence === "number" && item.confidence > 0) {
          lastConf = item.confidence;
        }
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
      setIntakeText(combined);
    };
    recognition.onerror = (event) => {
      if (event.error === "no-speech") return;
      setIntakeListening(false);
      showToast("error", formatSpeechError(event.error));
    };
    recognition.onend = () => {
      setIntakeListening(false);
      if (finalizedText) {
        recordVoiceConfidence(lastConf);
        if (lastConf < 0.6) {
          showToast(
            "error",
            "ദയവായി വീണ്ടും പറയുക (ശബ്ദം വ്യക്തമല്ല) • Please repeat — low voice confidence."
          );
        } else {
          showToast(
            "success",
            `Malayalam voice captured (${Math.round(lastConf * 100)}% confidence).`
          );
        }
      }
    };
    recognition.start();
  };

  const handleIntakeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!intakeText.trim()) return;

    setIntakeLoading(true);
    try {
      const res = await fetch("/api/patient/intake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: intakeText.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Intake failed");

      if (data.emergency?.detected) {
        setEmergencyAlert(data.emergency);
        setIntakeText("");
        showToast(
          "error",
          "അടിയന്തര ലക്ഷണം കണ്ടെത്തി! ഡോക്ടറെ അറിയിച്ചിട്ടുണ്ട്. • URGENT: Emergency symptom detected. Doctor alerted!"
        );
      } else {
        setPatientComplaint(data.malayalamText, data.englishSummary);
        setIntakeText("");
        showToast(
          "success",
          "പ്രശ്നം ഡോക്ടർക്ക് അയച്ചു. • Problem sent to Doctor."
        );
      }
    } catch (err) {
      showToast(
        "error",
        err instanceof Error ? err.message : "Could not send problem."
      );
    } finally {
      setIntakeLoading(false);
    }
  };

  const intakeSection = (
    <section
      aria-label="Patient symptom intake"
      className="rounded-3xl border border-teal-200 bg-white p-6 shadow-sm sm:p-8"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-teal-700 font-malayalam">
            ഘട്ടം 1 • Step 1: Describe Your Problem
          </span>
          <h1 className="text-xl font-bold text-slate-900 font-malayalam sm:text-2xl">
            നിങ്ങളുടെ പ്രശ്നം പറയുക • Describe Your Problem
          </h1>
        </div>
        <button
          type="button"
          onClick={() =>
            setIntakeText(
              "കഴിഞ്ഞ രണ്ട് ദിവസമായി എനിക്ക് കടുത്ത പനിയും തൊണ്ടവേദനയും ഉണ്ട്."
            )
          }
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50 px-3.5 py-2 text-xs font-semibold text-teal-900 hover:bg-teal-100 font-malayalam"
        >
          <Sparkles className="h-4 w-4 text-teal-700 shrink-0" aria-hidden="true" />
          <span>ഉദാഹരണം • Load sample problem</span>
        </button>
      </div>

      <form onSubmit={handleIntakeSubmit} className="space-y-3">
        <textarea
          rows={3}
          value={intakeText}
          onChange={(e) => setIntakeText(e.target.value)}
          placeholder="നിങ്ങളുടെ ആരോഗ്യപ്രശ്നം മലയാളത്തിൽ ടൈപ്പ് ചെയ്യുക... • Type your problem in Malayalam or use the mic..."
          aria-label="Describe your problem in Malayalam"
          className="w-full rounded-xl border border-slate-300 bg-white p-3.5 text-base text-slate-900 font-malayalam placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600"
        />
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleIntakeVoice}
            className={`inline-flex min-h-[48px] items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold font-malayalam ${
              intakeListening
                ? "border-red-300 bg-red-50 text-red-800 animate-pulse"
                : "border-slate-300 bg-white text-slate-800 hover:bg-slate-50"
            }`}
          >
            {intakeListening ? (
              <MicOff className="h-4 w-4 text-red-600" aria-hidden="true" />
            ) : (
              <Mic className="h-4 w-4 text-teal-700" aria-hidden="true" />
            )}
            <span>
              {intakeListening
                ? "കേൾക്കുന്നു... • Listening..."
                : "മലയാളത്തിൽ പറയുക • Speak (Malayalam)"}
            </span>
          </button>

          <button
            type="submit"
            disabled={intakeLoading || !intakeText.trim()}
            className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-teal-800 disabled:opacity-60 font-malayalam"
          >
            {intakeLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Send className="h-4 w-4" aria-hidden="true" />
            )}
            <span>ഡോക്ടർക്ക് അയക്കുക • Send Problem to Doctor</span>
          </button>
        </div>
      </form>

      {patientComplaintEn && (
        <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
          <span className="font-bold">ഡോക്ടർക്ക് അയച്ചു • Sent to Doctor:</span>{" "}
          <span>{patientComplaintEn}</span>
        </div>
      )}
    </section>
  );

  if (!guard) {
    return (
      <div className="space-y-6">
        {emergencyBanner}
        {intakeSection}
        <div className="rounded-3xl border border-teal-100 bg-white p-8 text-center shadow-sm">
          <h2 className="text-xl font-bold text-slate-900 font-malayalam">
            ഡോക്ടറുടെ നിർദ്ദേശത്തിനായി കാത്തിരിക്കുന്നു • Waiting for Doctor&apos;s Care Card
          </h2>
          <p className="mt-2 text-sm text-slate-600 font-malayalam">
            ഡോക്ടർ നിർദ്ദേശം നൽകി പരിശോധിച്ച ശേഷം നിങ്ങളുടെ മലയാളം കെയർ കാർഡ്
            ഇവിടെ വരും. • Once the doctor verifies the instruction on the Doctor
            tab, your Malayalam Care Card and Teach-Back will appear here.
          </p>
        </div>
        {emergencySection}
        <Toast toast={toast} onDismiss={() => setToast(null)} />
      </div>
    );
  }

  if (!isUnlocked) {
    return (
      <div className="space-y-6">
        {emergencyBanner}
        {intakeSection}
        <div
          role="alert"
          className="rounded-3xl border-2 border-red-400 bg-red-50 p-8 text-center shadow-sm"
        >
          <ShieldAlert
            className="mx-auto h-12 w-12 text-red-700"
            aria-hidden="true"
          />
          <h2 className="mt-3 text-2xl font-bold text-red-900 font-malayalam">
            പരിശോധന പൂർത്തിയായിട്ടില്ല • Unverified - doctor review needed
          </h2>
          <p className="mt-2 text-base text-red-800 font-malayalam">
            തർജ്ജമയിൽ വ്യത്യാസം കണ്ടെത്തിയതിനാൽ ഈ കാർഡ് തടഞ്ഞിരിക്കുന്നു. • This
            care card is blocked because the Critical-Word Guard detected a
            translation mismatch.
          </p>
          <Link
            href="/doctor"
            className="mt-5 inline-flex min-h-[48px] items-center rounded-xl bg-red-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-800"
          >
            Return to Doctor Console
          </Link>
        </div>
        {emergencySection}
        <Toast toast={toast} onDismiss={() => setToast(null)} />
      </div>
    );
  }

  const completedCount = teachBackResults.length;
  const allUnderstood =
    teachBackQuestions.length > 0 &&
    completedCount >= teachBackQuestions.length &&
    teachBackResults.every((r) => r.status === "understood");

  return (
    <div className="space-y-6 animate-fade-in">
      {emergencyBanner}
      {intakeSection}

      {/* Noise & Voice Confidence Indicator */}
      {lastVoiceConfidence !== null && (
        <div
          role="status"
          className={`flex flex-wrap items-center justify-between gap-2 rounded-2xl border px-4 py-3 text-sm font-semibold transition-all duration-200 ${
            lastVoiceConfidence < 0.6
              ? "border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200"
              : "border-teal-200 bg-teal-50 text-teal-900 dark:border-teal-800 dark:bg-teal-950/50 dark:text-teal-200"
          }`}
        >
          <span className="font-malayalam">
            {lastVoiceConfidence < 0.6
              ? "ശബ്ദം വ്യക്തമല്ല — ദയവായി വീണ്ടും പറയുക അല്ലെങ്കിൽ താഴെ ടാപ്പ് ചെയ്യുക • Low voice clarity — please repeat or tap an option below"
              : "ശബ്ദം വ്യക്തമാണ് • Clear voice input"}
          </span>
          <span className="rounded-full bg-white px-3 py-0.5 text-xs font-bold text-slate-800 border border-slate-200 dark:bg-slate-800 dark:text-slate-100 dark:border-slate-700">
            Confidence: {Math.round(lastVoiceConfidence * 100)}%
          </span>
        </div>
      )}

      {/* Big Malayalam Care Card */}
      <section
        aria-label="Malayalam Care Card"
        className="rounded-3xl border border-teal-200 bg-white p-6 shadow-sm transition-colors duration-200 dark:border-slate-700 dark:bg-slate-900 sm:p-8"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-teal-100 dark:border-slate-800">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-teal-700 dark:text-teal-400">
              നിങ്ങളുടെ മരുന്ന് നിർദ്ദേശം • Your Care Card
            </span>
            <h1 className="text-2xl font-bold text-slate-900 font-malayalam dark:text-white">
              മരുന്ന് കഴിക്കേണ്ട വിധം
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/care-card"
              className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl border border-teal-200 bg-teal-50 px-4 py-3 text-sm font-semibold text-teal-900 transition-all duration-150 hover:-translate-y-0.5 hover:bg-teal-100 focus:outline-none focus:ring-2 focus:ring-teal-600 dark:border-teal-800 dark:bg-teal-950 dark:text-teal-200 font-malayalam"
            >
              <Printer className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>പ്രിന്റ് / പങ്കിടുക • Print / Share</span>
            </Link>
            <button
              type="button"
              onClick={handleListen}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl bg-teal-700 px-5 py-3 text-base font-semibold text-white shadow-sm transition-all duration-150 hover:-translate-y-0.5 hover:bg-teal-800 focus:outline-none focus:ring-2 focus:ring-teal-600"
            >
              <Volume2 className="h-5 w-5" aria-hidden="true" />
              <span>Listen (കേൾക്കുക)</span>
            </button>
          </div>
        </div>

        {voiceFallbackNotice && (
          <p
            role="status"
            className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-900"
          >
            {voiceFallbackNotice}
          </p>
        )}

        <p className="mt-5 rounded-2xl bg-teal-50/70 p-5 text-xl font-semibold leading-relaxed text-slate-900 font-malayalam">
          {malayalamText}
        </p>

        {/* Pictogram Summary Grid */}
        {fieldsOriginal && (
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="flex flex-col items-center rounded-2xl border border-teal-100 bg-teal-50/40 p-4 text-center">
              <Pill className="h-8 w-8 text-teal-700" aria-hidden="true" />
              <span className="mt-2 text-xs font-semibold text-slate-500">
                അളവ് • Dose
              </span>
              {fieldsOriginal.dose_amount !== null ? (
                <>
                  <span className="mt-0.5 text-base font-bold text-slate-900 font-malayalam">
                    {fieldsOriginal.dose_amount}{" "}
                    {UNIT_ML_MAP[(fieldsOriginal.dose_unit ?? "tablet").toLowerCase()] ??
                      fieldsOriginal.dose_unit ??
                      ""}
                  </span>
                  <span className="text-xs text-slate-600">
                    {fieldsOriginal.dose_amount} {fieldsOriginal.dose_unit ?? ""}
                  </span>
                </>
              ) : (
                <span className="mt-0.5 text-sm font-semibold text-slate-500 font-malayalam">
                  പ്രത്യേക അളവില്ല • Not specified
                </span>
              )}
            </div>

            <div className="flex flex-col items-center rounded-2xl border border-teal-100 bg-teal-50/40 p-4 text-center">
              <div className="flex gap-1">
                <Sun className="h-7 w-7 text-amber-500" aria-hidden="true" />
                <Moon className="h-7 w-7 text-indigo-600" aria-hidden="true" />
              </div>
              <span className="mt-2 text-xs font-semibold text-slate-500">
                ദിവസത്തിൽ • Frequency
              </span>
              {fieldsOriginal.frequency_per_day ? (
                <>
                  <span className="mt-0.5 text-base font-bold text-slate-900 font-malayalam">
                    ദിവസത്തിൽ {fieldsOriginal.frequency_per_day} തവണ
                  </span>
                  <span className="text-xs text-slate-600">
                    {fieldsOriginal.frequency_per_day}x / day
                  </span>
                </>
              ) : (
                <span className="mt-0.5 text-base font-bold text-slate-500">—</span>
              )}
            </div>

            <div className="flex flex-col items-center rounded-2xl border border-teal-100 bg-teal-50/40 p-4 text-center">
              <Utensils className="h-8 w-8 text-teal-700" aria-hidden="true" />
              <span className="mt-2 text-xs font-semibold text-slate-500">
                സമയം • Timing
              </span>
              {fieldsOriginal.timing ? (
                <>
                  <span className="mt-0.5 text-base font-bold text-slate-900 font-malayalam">
                    {TIMING_ML_MAP[fieldsOriginal.timing] ??
                      fieldsOriginal.timing.replace(/_/g, " ")}
                  </span>
                  <span className="text-xs text-slate-600">
                    {fieldsOriginal.timing.replace(/_/g, " ")}
                  </span>
                </>
              ) : (
                <span className="mt-0.5 text-base font-bold text-slate-500">—</span>
              )}
            </div>

            <div className="flex flex-col items-center rounded-2xl border border-teal-100 bg-teal-50/40 p-4 text-center">
              <Calendar className="h-8 w-8 text-teal-700" aria-hidden="true" />
              <span className="mt-2 text-xs font-semibold text-slate-500">
                ദിവസങ്ങൾ • Duration
              </span>
              {fieldsOriginal.duration_days ? (
                <>
                  <span className="mt-0.5 text-base font-bold text-slate-900 font-malayalam">
                    {fieldsOriginal.duration_days} ദിവസം
                  </span>
                  <span className="text-xs text-slate-600">
                    {fieldsOriginal.duration_days} days
                  </span>
                </>
              ) : (
                <span className="mt-0.5 text-base font-bold text-slate-500">—</span>
              )}
            </div>
          </div>
        )}

        {fieldsOriginal && fieldsOriginal.negations.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-2 rounded-2xl border border-red-200 bg-red-50 p-4">
            <Ban className="h-5 w-5 text-red-700 shrink-0" aria-hidden="true" />
            <span className="text-sm font-bold text-red-900">
              ഒഴിവാക്കേണ്ടത് • Do Not:
            </span>
            {fieldsOriginal.negations.map((neg) => (
              <span
                key={neg}
                className="rounded-full bg-white px-3 py-1 text-xs font-bold text-red-800 border border-red-200 font-malayalam"
              >
                {NEGATION_ML_MAP[neg]
                  ? `${NEGATION_ML_MAP[neg]} • ${neg.replace(/_/g, " ")}`
                  : neg.replace(/_/g, " ")}
              </span>
            ))}
          </div>
        )}
      </section>

      {/* Teach-Back Section */}
      <section
        aria-label="Teach-back understanding check"
        className="rounded-3xl border border-teal-100 bg-white p-6 shadow-sm sm:p-8"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900 font-malayalam">
              മനസ്സിലായോ എന്ന് പരിശോധിക്കാം • Quick Understanding Check
            </h2>
            <p className="text-sm text-slate-600 font-malayalam">
              ശരിയായ കാർഡ് ടാപ്പ് ചെയ്യുക അല്ലെങ്കിൽ മലയാളത്തിൽ പറയുക. • Tap the
              matching card or answer using your Malayalam voice.
            </p>
          </div>
          {allUnderstood && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3.5 py-1.5 text-sm font-bold text-emerald-900 font-malayalam">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              പൂർണ്ണമായി മനസ്സിലായി • Understanding verified
            </span>
          )}
        </div>

        {loadingQuestions ? (
          <div className="flex items-center gap-2 py-6 text-slate-600">
            <Loader2 className="h-5 w-5 animate-spin text-teal-700" aria-hidden="true" />
            <span className="font-malayalam">
              ചോദ്യങ്ങൾ തയ്യാറാക്കുന്നു... • Preparing teach-back questions...
            </span>
          </div>
        ) : teachBackQuestions.length === 0 ? (
          <div className="flex flex-wrap items-center justify-between gap-3 py-4">
            <p className="text-sm text-slate-600 font-malayalam">
              ഈ നിർദ്ദേശത്തിൽ ഡോസേജ്/സമയ ചോദ്യങ്ങൾ ഒന്നും ഇല്ല. • No dosage or
              timing fields in this instruction to quiz.
            </p>
            <button
              type="button"
              onClick={() => {
                fetchedForRef.current = "";
                loadTeachBackQuestions();
              }}
              className="inline-flex min-h-[40px] items-center rounded-xl border border-teal-200 bg-teal-50 px-3.5 py-1.5 text-xs font-semibold text-teal-900 hover:bg-teal-100 font-malayalam"
            >
              വീണ്ടും ശ്രമിക്കുക • Retry Questions
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            {teachBackQuestions.map((q, qIdx) => {
              const recorded = teachBackResults.find(
                (r) => r.questionId === q.id
              );
              return (
                <div
                  key={q.id}
                  className="rounded-2xl border border-slate-200 bg-slate-50/60 p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <span className="text-xs font-bold uppercase text-teal-700">
                        ചോദ്യം {qIdx + 1} • Question {qIdx + 1}
                      </span>
                      <h3 className="mt-1 text-lg font-bold text-slate-900 font-malayalam">
                        {q.textMl}
                      </h3>
                      <p className="text-sm text-slate-500">{q.textEn}</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => speakText(q.textMl)}
                        aria-label={`Read question ${qIdx + 1} aloud in Malayalam`}
                        className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50 px-3.5 py-2 text-sm font-semibold text-teal-900 hover:bg-teal-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
                      >
                        <Volume2 className="h-4 w-4 text-teal-700" aria-hidden="true" />
                        <span>കേൾക്കുക • Listen</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleVoiceAnswer(q)}
                        className={`inline-flex min-h-[48px] items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-teal-600 ${
                          activeVoiceQ === q.id
                            ? "border-red-300 bg-red-50 text-red-800"
                            : "border-teal-200 bg-white text-teal-900 hover:bg-teal-50"
                        }`}
                      >
                        {activeVoiceQ === q.id ? (
                          <MicOff className="h-4 w-4 text-red-600" aria-hidden="true" />
                        ) : (
                          <Mic className="h-4 w-4 text-teal-700" aria-hidden="true" />
                        )}
                        <span>
                          {activeVoiceQ === q.id
                            ? "കേൾക്കുന്നു... • Listening..."
                            : "പറയുക • Answer by Voice"}
                        </span>
                      </button>
                    </div>
                  </div>

                  <div className="mt-4 grid gap-3 sm:grid-cols-3">
                    {q.options.map((opt) => (
                      <div
                        key={opt.id}
                        className="flex min-h-[64px] items-stretch overflow-hidden rounded-2xl border-2 border-teal-100 bg-white transition-all hover:border-teal-500"
                      >
                        <button
                          type="button"
                          onClick={() => handleTapOption(q, opt)}
                          className="flex flex-1 items-center gap-3 p-3.5 text-left hover:bg-teal-50/40 focus:outline-none focus:ring-2 focus:ring-teal-600"
                        >
                          <OptionIcon icon={opt.icon} />
                          <div>
                            <span className="block text-base font-bold text-slate-900 font-malayalam">
                              {opt.labelMl}
                            </span>
                            <span className="block text-xs font-medium text-slate-600">
                              {opt.labelEn}
                            </span>
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => speakText(opt.labelMl)}
                          aria-label={`Read choice ${opt.labelEn} aloud`}
                          title="കേൾക്കുക • Listen"
                          className="flex min-w-[48px] items-center justify-center border-l border-teal-100 bg-teal-50/50 px-3 text-teal-800 hover:bg-teal-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
                        >
                          <Volume2 className="h-5 w-5" aria-hidden="true" />
                        </button>
                      </div>
                    ))}
                  </div>

                  {recorded && (
                    <div
                      className={`mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-sm font-semibold ${
                        recorded.status === "understood"
                          ? "bg-emerald-50 text-emerald-900 border border-emerald-200"
                          : "bg-red-50 text-red-900 border border-red-200"
                      }`}
                    >
                      <span className="font-malayalam">
                        {recorded.status === "understood"
                          ? "ശരിയാണ് • Correct (UNDERSTOOD)"
                          : recorded.status === "mismatch"
                          ? "പൊരുത്തക്കേട് — ഡോക്ടറെ അറിയിച്ചിട്ടുണ്ട് • Mismatch — Doctor notified"
                          : "വ്യക്തമല്ല — ഡോക്ടറെ അറിയിച്ചിട്ടുണ്ട് • Uncertain — Doctor notified"}
                        : {recorded.understood}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          speakText(
                            recorded.status === "understood"
                              ? `ശരിയാണ്. ${recorded.understood}`
                              : `പൊരുത്തക്കേട്. ഡോക്ടറെ അറിയിച്ചിട്ടുണ്ട്. ${recorded.understood}`
                          )
                        }
                        aria-label="Read recorded answer aloud"
                        className="inline-flex min-h-[36px] items-center gap-1 rounded-lg bg-white/80 px-2.5 py-1 text-xs font-semibold text-slate-800 border border-slate-200 hover:bg-white"
                      >
                        <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>കേൾക്കുക • Listen</span>
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {emergencySection}

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
