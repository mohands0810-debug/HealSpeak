import React from "react";
import { ShieldCheck } from "lucide-react";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-teal-100 bg-white transition-colors duration-200 dark:border-slate-800 dark:bg-slate-900 print:hidden">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-5 text-xs text-slate-600 dark:text-slate-400 sm:flex-row sm:px-6">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-teal-700 dark:text-teal-400 shrink-0" aria-hidden="true" />
          <span>
            Session memory only — no database, no localStorage, no stored patient data.
          </span>
        </div>
        <span className="font-medium text-slate-500 dark:text-slate-400">
          AI-assisted build - disclosed per event rules
        </span>
      </div>
    </footer>
  );
}
