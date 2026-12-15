"use client";

import React from "react";
import { AlertCircle, CheckCircle2, X } from "lucide-react";

export interface ToastMessage {
  id: number;
  type: "success" | "error" | "info";
  text: string;
}

export function Toast({
  toast,
  onDismiss,
}: {
  toast: ToastMessage | null;
  onDismiss: () => void;
}) {
  if (!toast) return null;

  const styles =
    toast.type === "error"
      ? "border-red-200 bg-red-50 text-red-900"
      : toast.type === "success"
      ? "border-emerald-200 bg-emerald-50 text-emerald-900"
      : "border-teal-200 bg-teal-50 text-teal-900";

  return (
    <div
      role="alert"
      className={`fixed bottom-5 right-5 z-50 flex max-w-sm items-center gap-3 rounded-2xl border px-4 py-3 shadow-lg ${styles}`}
    >
      {toast.type === "error" ? (
        <AlertCircle className="h-5 w-5 shrink-0 text-red-600" aria-hidden="true" />
      ) : (
        <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" />
      )}
      <p className="text-sm font-medium">{toast.text}</p>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notification"
        className="ml-auto rounded-lg p-1 hover:bg-black/5 focus:outline-none focus:ring-2 focus:ring-teal-600"
      >
        <X className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
}
