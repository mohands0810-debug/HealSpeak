"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  BarChart3,
  CheckCircle2,
  Loader2,
  Play,
  ShieldCheck,
} from "lucide-react";

interface EvalCaseResult {
  id: string;
  category: string;
  expectError: boolean;
  guardVerified: boolean;
  passed: boolean;
  failedFields: string[];
  originalText: string;
  backTranslatedText: string;
}

interface CategoryStat {
  category: string;
  total: number;
  correct: number;
  rate: number;
}

interface EvalReport {
  mockMode: boolean;
  totalCases: number;
  errorDetectionRate: number;
  falseAlarmRate: number;
  fieldPreservationRate: number;
  categoryBreakdown: CategoryStat[];
  cases: EvalCaseResult[];
}

function pct(val: number): string {
  return `${Math.round(val * 100)}%`;
}

export default function EvaluatePage() {
  const [report, setReport] = useState<EvalReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runEval = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/eval/run", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Evaluation failed");
      }
      setReport(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to run evaluation");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    runEval();
  }, [runEval]);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
            Guard Evaluation Dashboard
          </h1>
          <p className="mt-1 inline-flex items-center gap-1.5 text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-full px-3 py-1">
            <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Measured on synthetic test set - not clinical accuracy.</span>
          </p>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={runEval}
          className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-teal-800 disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-teal-600"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>Running 25 Cases...</span>
            </>
          ) : (
            <>
              <Play className="h-4 w-4" aria-hidden="true" />
              <span>Re-run Evaluation</span>
            </>
          )}
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-900"
        >
          {error}
        </div>
      )}

      {loading && !report && (
        <div className="grid gap-4 sm:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-28 animate-pulse rounded-2xl border border-teal-100 bg-white p-5"
            />
          ))}
        </div>
      )}

      {report && (
        <>
          {/* Top Metric Cards */}
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-teal-100 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-500">
                <span>Error Detection Rate</span>
                <ShieldCheck className="h-4 w-4 text-emerald-600" aria-hidden="true" />
              </div>
              <p className="mt-2 text-3xl font-bold text-slate-900">
                {pct(report.errorDetectionRate)}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Across 20 synthetic error cases
              </p>
            </div>

            <div className="rounded-2xl border border-teal-100 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-500">
                <span>False Alarm Rate</span>
                <BarChart3 className="h-4 w-4 text-teal-700" aria-hidden="true" />
              </div>
              <p className="mt-2 text-3xl font-bold text-slate-900">
                {pct(report.falseAlarmRate)}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Across 5 clean control cases
              </p>
            </div>

            <div className="rounded-2xl border border-teal-100 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-500">
                <span>Field Preservation Rate</span>
                <CheckCircle2 className="h-4 w-4 text-teal-700" aria-hidden="true" />
              </div>
              <p className="mt-2 text-3xl font-bold text-slate-900">
                {pct(report.fieldPreservationRate)}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Critical fields matched across {report.totalCases} cases
              </p>
            </div>
          </div>

          {/* Per-Category Breakdown */}
          <section
            aria-label="Per-category breakdown"
            className="rounded-2xl border border-teal-100 bg-white p-5 shadow-sm sm:p-6"
          >
            <h2 className="text-lg font-bold text-slate-900">
              Per-Category Breakdown
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-5">
              {report.categoryBreakdown.map((cat) => (
                <div
                  key={cat.category}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-4"
                >
                  <span className="text-xs font-bold uppercase text-slate-500">
                    {cat.category}
                  </span>
                  <p className="mt-1 text-2xl font-bold text-slate-900">
                    {pct(cat.rate)}
                  </p>
                  <p className="text-xs text-slate-600">
                    {cat.correct} / {cat.total} passed
                  </p>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                    <div
                      className="h-full rounded-full bg-teal-600"
                      style={{ width: pct(cat.rate) }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Raw Per-Case Table */}
          <section
            aria-label="Per-case evaluation results"
            className="rounded-2xl border border-teal-100 bg-white p-5 shadow-sm sm:p-6"
          >
            <h2 className="pb-4 text-lg font-bold text-slate-900">
              Raw Per-Case Results ({report.cases.length} Cases)
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                    <th className="py-2 pr-3 font-semibold">ID</th>
                    <th className="py-2 pr-3 font-semibold">Category</th>
                    <th className="py-2 pr-3 font-semibold">Expected</th>
                    <th className="py-2 pr-3 font-semibold">Guard</th>
                    <th className="py-2 pr-3 font-semibold">Flagged Fields</th>
                    <th className="py-2 pr-3 font-semibold">Original vs Back-Trans</th>
                    <th className="py-2 font-semibold">Result</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {report.cases.map((c) => (
                    <tr key={c.id} className={c.passed ? "" : "bg-red-50/50"}>
                      <td className="py-2.5 pr-3 font-mono font-semibold text-slate-800">
                        {c.id}
                      </td>
                      <td className="py-2.5 pr-3 capitalize text-slate-700">
                        {c.category}
                      </td>
                      <td className="py-2.5 pr-3 text-slate-700">
                        {c.expectError ? "Block" : "Verify"}
                      </td>
                      <td className="py-2.5 pr-3 text-slate-700">
                        {c.guardVerified ? "Verify" : "Block"}
                      </td>
                      <td className="py-2.5 pr-3 font-mono text-xs text-slate-600">
                        {c.failedFields.length > 0
                          ? c.failedFields.join(", ")
                          : "—"}
                      </td>
                      <td className="py-2.5 pr-3 max-w-xs text-xs text-slate-600">
                        <div className="truncate" title={c.originalText}>
                          <span className="font-semibold text-slate-800">
                            Orig:
                          </span>{" "}
                          {c.originalText}
                        </div>
                        <div className="truncate" title={c.backTranslatedText}>
                          <span className="font-semibold text-slate-800">
                            Back:
                          </span>{" "}
                          {c.backTranslatedText}
                        </div>
                      </td>
                      <td className="py-2.5">
                        {c.passed ? (
                          <span className="inline-flex items-center rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-900">
                            Pass
                          </span>
                        ) : (
                          <span className="inline-flex items-center rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-bold text-red-900">
                            Fail
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
