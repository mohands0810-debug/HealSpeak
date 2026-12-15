import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  BellRing,
  CheckCircle2,
  FileSearch,
  Languages,
  MessageSquare,
  ShieldCheck,
} from "lucide-react";

const FIVE_STEPS = [
  {
    step: "1",
    title: "Extract",
    desc: "Structure doctor's English/Kannada instruction into critical clinical fields.",
    icon: FileSearch,
  },
  {
    step: "2",
    title: "Translate & Guard",
    desc: "Translate to simple Malayalam and verify meaning via independent back-translation.",
    icon: ShieldCheck,
  },
  {
    step: "3",
    title: "Care Card + Audio",
    desc: "Deliver a pictogram-rich Malayalam care card with voice playback.",
    icon: Languages,
  },
  {
    step: "4",
    title: "Teach-Back",
    desc: "Check patient understanding with large tap cards or Malayalam voice.",
    icon: MessageSquare,
  },
  {
    step: "5",
    title: "Escalate",
    desc: "Alert the doctor immediately if any critical detail is misunderstood.",
    icon: BellRing,
  },
];

export default function HomePage() {
  return (
    <div className="space-y-10 animate-fade-in">
      {/* Hero */}
      <section className="rounded-3xl border border-teal-100 bg-white p-6 shadow-sm transition-colors duration-200 dark:border-neutral-800 dark:bg-neutral-950 sm:p-10">
        <div className="max-w-3xl space-y-5">
          <div className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-teal-50 px-3.5 py-1.5 text-xs font-semibold text-teal-800 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200">
            <CheckCircle2 className="h-4 w-4 text-teal-700 dark:text-white" aria-hidden="true" />
            <span>Clinical Communication Integrity System</span>
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-5xl">
            HealSpeak
          </h1>
          <p className="text-xl font-semibold text-teal-700 dark:text-neutral-200 sm:text-2xl">
            Beyond Translation. Towards Verified Understanding.
          </p>
          <p className="text-base leading-relaxed text-slate-600 dark:text-neutral-300 sm:text-lg">
            When a doctor speaks Kannada or English and a patient only understands
            Malayalam, raw translation can silently drop a dose, timing, or
            negation—HealSpeak verifies meaning before the patient sees it and
            checks understanding through teach-back.
          </p>
          <p className="text-sm italic text-slate-500 dark:text-neutral-400">
            &ldquo;Others translate. HealSpeak verifies meaning and measures
            understanding.&rdquo;
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              href="/patient"
              className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl bg-teal-700 px-6 py-3 text-base font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-teal-800 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:ring-offset-2 dark:bg-white dark:text-black dark:hover:bg-neutral-200"
            >
              <span>Start Demo</span>
              <ArrowRight className="h-5 w-5" aria-hidden="true" />
            </Link>
            <Link
              href="/doctor"
              className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl border border-teal-200 bg-teal-50 px-5 py-3 text-base font-semibold text-teal-900 transition-all duration-200 hover:-translate-y-0.5 hover:bg-teal-100 focus:outline-none focus:ring-2 focus:ring-teal-600 dark:border-neutral-700 dark:bg-neutral-900 dark:text-white dark:hover:bg-neutral-800"
            >
              <span>Open Doctor Console</span>
            </Link>
            <Link
              href="/evaluate"
              className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl border border-slate-200 bg-white px-5 py-3 text-base font-semibold text-slate-700 transition-all duration-200 hover:-translate-y-0.5 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-teal-600 dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-200 dark:hover:bg-neutral-900"
            >
              <span>View Guard Evaluation</span>
            </Link>
          </div>
        </div>
      </section>

      {/* 5-step loop */}
      <section aria-labelledby="loop-heading" className="space-y-4">
        <div className="flex items-baseline justify-between">
          <h2
            id="loop-heading"
            className="text-xl font-bold text-slate-900 dark:text-white sm:text-2xl"
          >
            The 5-Step Verification Loop
          </h2>
          <span className="text-xs font-medium text-slate-500 dark:text-neutral-400">
            Doctor &rarr; Guard &rarr; Patient &rarr; Doctor
          </span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {FIVE_STEPS.map(({ step, title, desc, icon: Icon }) => (
            <div
              key={step}
              className="flex flex-col gap-3 rounded-2xl border border-teal-100 bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md dark:border-neutral-800 dark:bg-neutral-950"
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-teal-700 text-sm font-bold text-white dark:bg-white dark:text-black">
                  {step}
                </span>
                <Icon className="h-5 w-5 text-teal-700 dark:text-white" aria-hidden="true" />
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">{title}</h3>
              <p className="text-sm leading-relaxed text-slate-600 dark:text-neutral-300">{desc}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
