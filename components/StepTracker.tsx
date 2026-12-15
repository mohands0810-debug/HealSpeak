"use client";

import React from "react";
import { Check } from "lucide-react";
import type { PipelineStep } from "@/lib/store";

const STEPS: Array<{ id: PipelineStep; label: string }> = [
  { id: "extract", label: "Extract" },
  { id: "translate", label: "Translate" },
  { id: "verify", label: "Verify" },
  { id: "patient", label: "Patient" },
  { id: "teachback", label: "Teach-back" },
];

const ORDER: Record<PipelineStep, number> = {
  idle: -1,
  extract: 0,
  translate: 1,
  verify: 2,
  patient: 3,
  teachback: 4,
};

export function StepTracker({ currentStep }: { currentStep: PipelineStep }) {
  const activeIdx = ORDER[currentStep];

  return (
    <nav aria-label="Verification progress" className="w-full overflow-x-auto">
      <ol className="flex min-w-[480px] items-center justify-between gap-2 rounded-2xl border border-teal-100 bg-white px-4 py-3 shadow-sm transition-colors duration-200 dark:border-neutral-800 dark:bg-neutral-950">
        {STEPS.map((step, idx) => {
          const isDone = activeIdx > idx;
          const isCurrent = activeIdx === idx;
          return (
            <React.Fragment key={step.id}>
              <li className="flex items-center gap-2">
                <span
                  className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold transition-colors ${
                    isDone
                      ? "bg-emerald-600 text-white"
                      : isCurrent
                      ? "bg-teal-700 text-white ring-4 ring-teal-100"
                      : "bg-slate-100 text-slate-500"
                  }`}
                >
                  {isDone ? (
                    <Check className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    idx + 1
                  )}
                </span>
                <span
                  className={`text-xs font-semibold sm:text-sm ${
                    isCurrent
                      ? "text-teal-900"
                      : isDone
                      ? "text-emerald-800"
                      : "text-slate-500"
                  }`}
                >
                  {step.label}
                </span>
              </li>
              {idx < STEPS.length - 1 && (
                <div
                  aria-hidden="true"
                  className={`h-0.5 flex-1 rounded ${
                    isDone ? "bg-emerald-400" : "bg-slate-200"
                  }`}
                />
              )}
            </React.Fragment>
          );
        })}
      </ol>
    </nav>
  );
}
