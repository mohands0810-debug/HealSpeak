"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  AlertTriangle,
  BarChart3,
  Stethoscope,
  UserRound,
  WifiOff,
} from "lucide-react";
import { Logo } from "./Logo";
import { useHealSpeakStore } from "@/lib/store";

const NAV_ITEMS = [
  { href: "/doctor", label: "Doctor", icon: Stethoscope },
  { href: "/patient", label: "Patient", icon: UserRound },
  { href: "/evaluate", label: "Evaluate", icon: BarChart3 },
];

export function Navbar() {
  const pathname = usePathname();
  const mockMode = useHealSpeakStore((s) => s.mockMode);

  return (
    <header className="sticky top-0 z-40 border-b border-teal-100 bg-white/95 backdrop-blur">
      {/* Mandatory synthetic data banner */}
      <div
        role="status"
        className="flex items-center justify-center gap-2 bg-amber-50 px-4 py-1.5 text-center text-xs font-semibold text-amber-900 border-b border-amber-200"
      >
        <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-700" aria-hidden="true" />
        <span>Synthetic demo data - not medical advice</span>
      </div>

      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-2.5 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
          aria-label="HealSpeak home"
        >
          <Logo className="h-9 w-9 shrink-0" />
          <div className="leading-tight">
            <span className="block text-lg font-bold tracking-tight text-slate-900">
              HealSpeak
            </span>
            <span className="hidden text-[11px] font-medium text-teal-700 sm:block">
              Clinical Communication Integrity
            </span>
          </div>
        </Link>

        <div className="flex items-center gap-2 sm:gap-3">
          {mockMode && (
            <span
              className="inline-flex items-center gap-1.5 rounded-full border border-teal-200 bg-teal-50 px-2.5 py-1 text-xs font-medium text-teal-800"
              title="Running with deterministic mock fixtures"
            >
              <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Offline demo mode</span>
              <span className="sm:hidden">Demo</span>
            </span>
          )}

          <nav aria-label="Primary navigation" className="flex items-center gap-1 sm:gap-2">
            {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
              const active = pathname === href || pathname.startsWith(`${href}/`);
              return (
                <Link
                  key={href}
                  href={href}
                  className={`inline-flex min-h-[48px] items-center gap-1 rounded-xl px-2.5 py-2 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-teal-600 sm:gap-1.5 sm:px-3.5 sm:text-sm ${
                    active
                      ? "bg-teal-700 text-white shadow-sm"
                      : "text-slate-700 hover:bg-teal-50 hover:text-teal-800"
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  <span>{label}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      </div>
    </header>
  );
}
