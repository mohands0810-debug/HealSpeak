"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Ban,
  Calendar,
  CheckCircle2,
  Moon,
  Pill,
  Printer,
  Share2,
  ShieldAlert,
  Sun,
  Users,
  Utensils,
} from "lucide-react";
import { useHealSpeakStore } from "@/lib/store";
import { Toast, type ToastMessage } from "@/components/Toast";

const TIMING_ML: Record<string, string> = {
  before_meals: "ഭക്ഷണത്തിന് മുമ്പ്",
  after_meals: "ഭക്ഷണത്തിന് ശേഷം",
  with_meals: "ഭക്ഷണത്തോടൊപ്പം",
  empty_stomach: "വെറും വയറ്റിൽ",
  bedtime: "ഉറങ്ങുന്നതിന് മുമ്പ്",
  any: "എപ്പോൾ വേണമെങ്കിലും",
};

const UNIT_ML: Record<string, string> = {
  tablet: "ഗുളിക",
  tablets: "ഗുളിക",
  capsule: "ക്യാപ്സ്യൂൾ",
  capsules: "ക്യാപ്സ്യൂൾ",
  ml: "മില്ലി",
  mg: "മില്ലിഗ്രാം",
  drop: "തുള്ളി",
  drops: "തുള്ളി",
};

const NEGATION_ML: Record<string, string> = {
  no_alcohol: "മദ്യം ഒഴിവാക്കുക",
  do_not_crush: "ഗുളിക പൊടിക്കരുത്",
  do_not_drive: "വാഹനം ഓടിക്കരുത്",
  avoid_driving: "വാഹനം ഓടിക്കരുത്",
  do_not_skip: "മരുന്ന് മുടക്കരുത്",
};

export default function CareCardPrintPage() {
  const { fieldsOriginal, malayalamText, backTranslation, guard, doctorOverride } =
    useHealSpeakStore();
  const [caregiverMode, setCaregiverMode] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const isUnlocked = Boolean(guard && (guard.verified || doctorOverride));

  const handlePrint = () => {
    if (typeof window !== "undefined") {
      window.print();
    }
  };

  const handleShare = async () => {
    const shareText = [
      caregiverMode
        ? "HealSpeak Caregiver Care Card (Malayalam + English)"
        : "HealSpeak Patient Care Card (Malayalam + English)",
      "",
      `Malayalam: ${malayalamText}`,
      `English: ${backTranslation}`,
      "",
      "Verified by HealSpeak guard. Confirm with your doctor.",
      "Synthetic demo data - not medical advice.",
    ].join("\n");

    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: "HealSpeak Care Card",
          text: shareText,
        });
        setToast({
          id: Date.now(),
          type: "success",
          text: "പങ്കിട്ടു • Care card shared.",
        });
        return;
      } catch {
        // User cancelled or share failed; fall back to clipboard
      }
    }

    if (typeof navigator !== "undefined" && navigator.clipboard) {
      await navigator.clipboard.writeText(shareText);
      setToast({
        id: Date.now(),
        type: "success",
        text: "ക്ലിപ്പ്ബോർഡിലേക്ക് പകർത്തി • Care card copied to clipboard!",
      });
    }
  };

  if (!guard || !isUnlocked) {
    return (
      <div className="animate-fade-in rounded-3xl border border-teal-100 bg-white p-8 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <ShieldAlert
          className="mx-auto h-10 w-10 text-amber-600"
          aria-hidden="true"
        />
        <h1 className="mt-3 text-xl font-bold text-slate-900 dark:text-white">
          No Verified Care Card Ready
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
          Verify an instruction on the Doctor tab first to print or share the
          Care Card.
        </p>
        <Link
          href="/patient"
          className="mt-5 inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Patient View</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Action Bar (hidden when printing) */}
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link
          href="/patient"
          className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-all hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 font-malayalam"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>തിരികെ • Back to Patient</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setCaregiverMode((v) => !v)}
            className={`inline-flex min-h-[48px] items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold transition-all font-malayalam ${
              caregiverMode
                ? "border-teal-600 bg-teal-50 text-teal-900 dark:bg-teal-950 dark:text-teal-200"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            }`}
          >
            <Users className="h-4 w-4 text-teal-700 dark:text-teal-400" aria-hidden="true" />
            <span>
              {caregiverMode
                ? "കുടുംബാംഗത്തിനുള്ളത്: ഓൺ • Caregiver View: ON"
                : "കുടുംബാംഗത്തിന് • For Family Member"}
            </span>
          </button>

          <button
            type="button"
            onClick={handleShare}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-teal-200 bg-teal-50 px-4 py-2 text-sm font-semibold text-teal-900 transition-all hover:bg-teal-100 dark:border-teal-800 dark:bg-teal-950 dark:text-teal-200 font-malayalam"
          >
            <Share2 className="h-4 w-4" aria-hidden="true" />
            <span>പങ്കിടുക • Share / Copy</span>
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-teal-700 px-5 py-2 text-sm font-semibold text-white shadow-sm transition-all hover:bg-teal-800 font-malayalam"
          >
            <Printer className="h-4 w-4" aria-hidden="true" />
            <span>പ്രിന്റ് / PDF • Print / Save PDF</span>
          </button>
        </div>
      </div>

      {/* Printable Care Card */}
      <article className="rounded-3xl border-2 border-teal-200 bg-white p-6 shadow-sm dark:border-slate-700 dark:bg-slate-900 sm:p-10 print:border-slate-400 print:shadow-none">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-teal-100 pb-4 dark:border-slate-800">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-teal-700 dark:text-teal-400">
              {caregiverMode
                ? "കുടുംബാംഗത്തിനുള്ള കെയർ കാർഡ് • Caregiver / Family Copy"
                : "രോഗിക്കുള്ള കെയർ കാർഡ് • Patient Care Card"}
            </span>
            <h1 className="mt-1 text-2xl font-bold text-slate-900 font-malayalam dark:text-white">
              മരുന്ന് കഴിക്കേണ്ട വിധം • Medicine Instructions
            </h1>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-900">
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            {guard.verified ? "Guard Verified" : "Doctor Approved"}
          </span>
        </div>

        {/* Malayalam + English Side-by-Side */}
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-teal-100 bg-teal-50/70 p-5 dark:border-teal-900/50 dark:bg-teal-950/30">
            <span className="text-xs font-bold uppercase text-teal-800 dark:text-teal-300">
              മലയാളം • Malayalam
            </span>
            <p className="mt-2 text-xl font-semibold leading-relaxed text-slate-900 font-malayalam dark:text-white">
              {malayalamText}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 dark:border-slate-700 dark:bg-slate-800/60">
            <span className="text-xs font-bold uppercase text-slate-600 dark:text-slate-300">
              English (Verified Back-Translation)
            </span>
            <p className="mt-2 text-lg font-medium leading-relaxed text-slate-800 dark:text-slate-100">
              {backTranslation}
            </p>
          </div>
        </div>

        {/* Pictograms */}
        {fieldsOriginal && (
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="flex flex-col items-center rounded-2xl border border-teal-100 bg-teal-50/30 p-4 text-center dark:border-slate-700 dark:bg-slate-800/40">
              <Pill className="h-8 w-8 text-teal-700 dark:text-teal-400" aria-hidden="true" />
              <span className="mt-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
                അളവ് • Dose
              </span>
              <span className="mt-0.5 text-base font-bold text-slate-900 font-malayalam dark:text-white">
                {fieldsOriginal.dose_amount !== null
                  ? `${fieldsOriginal.dose_amount} ${
                      UNIT_ML[(fieldsOriginal.dose_unit ?? "tablet").toLowerCase()] ??
                      fieldsOriginal.dose_unit ??
                      ""
                    }`
                  : "—"}
              </span>
              <span className="text-xs text-slate-600 dark:text-slate-300">
                {fieldsOriginal.dose_amount ?? "—"} {fieldsOriginal.dose_unit ?? ""}
              </span>
            </div>

            <div className="flex flex-col items-center rounded-2xl border border-teal-100 bg-teal-50/30 p-4 text-center dark:border-slate-700 dark:bg-slate-800/40">
              <div className="flex gap-1">
                <Sun className="h-7 w-7 text-amber-500" aria-hidden="true" />
                <Moon className="h-7 w-7 text-indigo-500" aria-hidden="true" />
              </div>
              <span className="mt-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
                ദിവസത്തിൽ • Frequency
              </span>
              <span className="mt-0.5 text-base font-bold text-slate-900 font-malayalam dark:text-white">
                {fieldsOriginal.frequency_per_day
                  ? `ദിവസത്തിൽ ${fieldsOriginal.frequency_per_day} തവണ`
                  : "—"}
              </span>
              <span className="text-xs text-slate-600 dark:text-slate-300">
                {fieldsOriginal.frequency_per_day
                  ? `${fieldsOriginal.frequency_per_day}x / day`
                  : "—"}
              </span>
            </div>

            <div className="flex flex-col items-center rounded-2xl border border-teal-100 bg-teal-50/30 p-4 text-center dark:border-slate-700 dark:bg-slate-800/40">
              <Utensils className="h-8 w-8 text-teal-700 dark:text-teal-400" aria-hidden="true" />
              <span className="mt-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
                സമയം • Timing
              </span>
              <span className="mt-0.5 text-base font-bold text-slate-900 font-malayalam dark:text-white">
                {fieldsOriginal.timing
                  ? TIMING_ML[fieldsOriginal.timing] ??
                    fieldsOriginal.timing.replace(/_/g, " ")
                  : "—"}
              </span>
              <span className="text-xs text-slate-600 dark:text-slate-300">
                {fieldsOriginal.timing
                  ? fieldsOriginal.timing.replace(/_/g, " ")
                  : "—"}
              </span>
            </div>

            <div className="flex flex-col items-center rounded-2xl border border-teal-100 bg-teal-50/30 p-4 text-center dark:border-slate-700 dark:bg-slate-800/40">
              <Calendar className="h-8 w-8 text-teal-700 dark:text-teal-400" aria-hidden="true" />
              <span className="mt-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
                ദിവസങ്ങൾ • Duration
              </span>
              <span className="mt-0.5 text-base font-bold text-slate-900 font-malayalam dark:text-white">
                {fieldsOriginal.duration_days
                  ? `${fieldsOriginal.duration_days} ദിവസം`
                  : "—"}
              </span>
              <span className="text-xs text-slate-600 dark:text-slate-300">
                {fieldsOriginal.duration_days
                  ? `${fieldsOriginal.duration_days} days`
                  : "—"}
              </span>
            </div>
          </div>
        )}

        {fieldsOriginal && fieldsOriginal.negations.length > 0 && (
          <div className="mt-5 flex flex-wrap items-center gap-2 rounded-2xl border border-red-200 bg-red-50 p-4 dark:border-red-900/50 dark:bg-red-950/30">
            <Ban className="h-5 w-5 text-red-700 dark:text-red-400 shrink-0" aria-hidden="true" />
            <span className="text-sm font-bold text-red-900 dark:text-red-200">
              ഒഴിവാക്കേണ്ടത് • Do Not:
            </span>
            {fieldsOriginal.negations.map((neg) => (
              <span
                key={neg}
                className="rounded-full border border-red-200 bg-white px-3 py-1 text-xs font-bold text-red-800 font-malayalam dark:border-red-800 dark:bg-slate-900 dark:text-red-200"
              >
                {NEGATION_ML[neg]
                  ? `${NEGATION_ML[neg]} • ${neg.replace(/_/g, " ")}`
                  : neg.replace(/_/g, " ")}
              </span>
            ))}
          </div>
        )}

        <div className="mt-8 border-t border-slate-200 pt-4 text-center text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
          <p className="font-semibold text-slate-700 dark:text-slate-300">
            Verified by HealSpeak guard. Confirm with your doctor.
          </p>
          <p className="mt-1">Synthetic demo data - not medical advice.</p>
        </div>
      </article>

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
