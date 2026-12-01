"use client";

import React from "react";
import {
  LayoutDashboard,
  Users,
  BarChart3,
  BookOpen,
  Activity,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Stethoscope,
} from "lucide-react";
import type { ActiveTab } from "./Header";

interface SidebarProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onQuickAudit: () => void;
  queueCount?: number;
}

const NAV_ITEMS: {
  id: ActiveTab;
  label: string;
  icon: React.ElementType;
  badge?: string;
}[] = [
  { id: "workstation", label: "Workspace", icon: LayoutDashboard },
  { id: "queue", label: "Patient Queue", icon: Users, badge: "4" },
  { id: "analytics", label: "Analytics", icon: BarChart3 },
  { id: "policies", label: "Payer Guidelines", icon: BookOpen, badge: "Olostep" },
];

export function Sidebar({
  activeTab,
  onSelectTab,
  onQuickAudit,
}: SidebarProps) {
  return (
    <aside className="hidden lg:flex lg:w-64 lg:shrink-0 flex-col justify-between border-r border-slate-800/80 bg-[#050B16] bg-[radial-gradient(circle_at_bottom_left,_rgba(6,182,212,0.14),_transparent_55%)] text-slate-200 select-none">
      {/* TOP BRAND & NAVIGATION */}
      <div className="p-4">
        {/* Brand */}
        <div className="flex items-center gap-3 px-2 py-2.5 mb-6">
          <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-cyan-400/30 bg-gradient-to-br from-cyan-500/25 via-blue-600/20 to-indigo-600/25 text-cyan-300 shadow-[0_0_20px_rgba(34,211,238,0.22)]">
            <Activity className="h-5 w-5" />
            <span className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-400 border-2 border-[#050B16]" />
          </div>
          <div className="min-w-0">
            <h1 className="text-base font-black tracking-tight text-white leading-none">
              MedAuth<span className="text-cyan-400"> AI</span>
            </h1>
            <p className="mt-1 text-[10px] font-semibold text-slate-400 truncate">
              Your $15/hr Expert Copilot
            </p>
          </div>
        </div>

        {/* Nav List */}
        <nav className="space-y-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`group relative flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-xs font-bold transition-all duration-150 ${
                  isActive
                    ? "bg-gradient-to-r from-cyan-500/25 via-teal-500/15 to-blue-600/10 text-white border border-cyan-400/35 shadow-[0_6px_24px_-6px_rgba(6,182,212,0.45)]"
                    : "text-slate-400 hover:text-white hover:bg-slate-800/50 border border-transparent"
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon
                    className={`h-4 w-4 transition ${
                      isActive
                        ? "text-cyan-300"
                        : "text-slate-500 group-hover:text-slate-300"
                    }`}
                  />
                  {item.label}
                </span>

                {item.badge && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      item.badge === "Olostep"
                        ? "bg-cyan-950/90 text-cyan-300 border border-cyan-500/40"
                        : isActive
                        ? "bg-cyan-400 text-slate-950"
                        : "bg-slate-800 text-slate-300"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* BOTTOM PROMO CARD & USER PROFILE */}
      <div className="p-4 space-y-4">
        {/* Futuristic Glass Promo Card */}
        <div className="relative overflow-hidden rounded-2xl border border-cyan-500/30 bg-gradient-to-br from-[#0A1D2E] via-[#091627] to-[#0B1120] p-4 shadow-xl">
          <div className="absolute -right-4 -top-4 h-20 w-20 rounded-full bg-cyan-500/15 blur-xl pointer-events-none" />
          <div className="mb-2 flex items-center gap-2 text-cyan-300">
            <Stethoscope className="h-4 w-4" />
            <span className="text-[10px] font-bold uppercase tracking-wider">
              Track C1 Copilot
            </span>
          </div>

          <h3 className="text-sm font-black leading-snug text-white">
            Turn Denials Into Approvals
          </h3>
          <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
            AI-Powered. Evidence-Backed. Appeal-Ready.
          </p>

          <button
            type="button"
            onClick={onQuickAudit}
            className="mt-3.5 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-400 to-teal-300 px-3 py-2 text-xs font-black text-slate-950 shadow-lg shadow-cyan-500/25 transition hover:from-cyan-300 hover:to-teal-200"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Run Search
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* User Footer */}
        <div className="flex items-center justify-between rounded-xl border border-slate-800/80 bg-slate-900/60 px-3 py-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-tr from-indigo-600 to-purple-500 text-xs font-black text-white shadow-md">
              RR
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-white">
                Rishi &amp; Pooja
              </p>
              <p className="truncate text-[10px] text-slate-400">
                Clinic Desk · $15/hr
              </p>
            </div>
          </div>
          <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400" />
        </div>
      </div>
    </aside>
  );
}
