
"use client";

import React from "react";
import {
  Activity,
  ClipboardList,
  BarChart3,
  BookOpen,
  ShieldCheck,
  Stethoscope,
  WifiOff,
  FlaskConical,
} from "lucide-react";

import { AuditCaseData } from "@/types/audit";

export type ActiveTab =
  | "workstation"
  | "queue"
  | "analytics"
  | "policies";

interface HeaderProps {
  data: AuditCaseData;
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
}

const NAV_ITEMS: {
  id: ActiveTab;
  label: string;
  icon: React.ElementType;
}[] = [
  {
    id: "workstation",
    label: "Audit Workstation",
    icon: Activity,
  },
  {
    id: "queue",
    label: "Patient Queue",
    icon: ClipboardList,
  },
  {
    id: "analytics",
    label: "Analytics",
    icon: BarChart3,
  },
  {
    id: "policies",
    label: "Payer Guidelines",
    icon: BookOpen,
  },
];

export function Header({
  data,
  activeTab,
  onSelectTab,
}: HeaderProps) {
  const statusLabel =
    data.overall_status === "READY_FOR_APPEAL"
      ? "Ready for clinician review"
      : data.overall_status === "ACTION_REQUIRED"
      ? "Action required"
      : "Under review";

  const statusColor =
    data.overall_status === "READY_FOR_APPEAL"
      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
      : "border-amber-500/30 bg-amber-500/10 text-amber-300";

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-800/90 bg-[#080E1B]/95 backdrop-blur-2xl shadow-lg shadow-black/10">
      {/* TOP BRAND BAR */}
      <div className="mx-auto flex max-w-[2000px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-cyan-400/20 bg-gradient-to-br from-cyan-500/20 to-indigo-500/20 text-cyan-300 shadow-lg shadow-cyan-950/20">
            <Stethoscope className="h-5 w-5" />
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-black tracking-tight text-white sm:text-xl">
                MedAuth
                <span className="text-cyan-400"> AI</span>
              </h1>

              <span className="hidden rounded-md border border-indigo-500/30 bg-indigo-500/10 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-indigo-300 sm:inline-flex">
                Clinic Copilot
              </span>
            </div>

            <p className="text-[10px] font-medium tracking-wide text-slate-500">
              Evidence-assisted prior authorization review
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <div className="hidden items-center gap-2 rounded-lg border border-slate-700/70 bg-slate-900/70 px-3 py-2 md:flex">
            <WifiOff className="h-3.5 w-3.5 text-amber-400" />
            <span className="text-[10px] font-semibold text-slate-400">
              No live payer connection
            </span>
          </div>

          <div className="flex items-center gap-2 rounded-lg border border-cyan-500/20 bg-cyan-500/5 px-3 py-2">
            <FlaskConical className="h-3.5 w-3.5 text-cyan-400" />
            <span className="text-[10px] font-bold text-cyan-300">
              Demonstration Mode
            </span>
          </div>
        </div>
      </div>

      {/* NAVIGATION */}
      <div className="border-t border-slate-800/70">
        <nav className="mx-auto flex max-w-[2000px] items-center gap-1 overflow-x-auto px-3 sm:px-6 lg:px-8">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`relative flex shrink-0 items-center gap-2 px-3 py-3.5 text-xs font-bold transition-all sm:px-4 ${
                  isActive
                    ? "text-cyan-300"
                    : "text-slate-500 hover:text-slate-200"
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}

                {isActive && (
                  <span className="absolute bottom-0 left-3 right-3 h-0.5 rounded-full bg-cyan-400 shadow-[0_0_10px_rgba(34,211,238,0.5)] sm:left-4 sm:right-4" />
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* ACTIVE CASE STATUS */}
      <div className="border-t border-slate-800/50 bg-slate-950/40">
        <div className="mx-auto flex max-w-[2000px] flex-wrap items-center justify-between gap-2 px-4 py-2 sm:px-6 lg:px-8">
          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
            <span className="text-[9px] font-bold uppercase tracking-[0.15em] text-slate-500">
              Active case
            </span>

            <span className="text-[11px] font-bold text-slate-200">
              {data.case_id}
            </span>

            <span className="hidden text-slate-700 sm:inline">/</span>

            <span className="text-[11px] text-slate-400">
              {data.patient_name}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[9px] font-bold ${statusColor}`}
            >
              <span className="h-1.5 w-1.5 rounded-full bg-current" />
              {statusLabel}
            </span>

            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-700 bg-slate-900 px-2.5 py-1 text-[9px] font-semibold text-slate-400">
              <ShieldCheck className="h-3 w-3 text-cyan-400" />
              Human review required
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}