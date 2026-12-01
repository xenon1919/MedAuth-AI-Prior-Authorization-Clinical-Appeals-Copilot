"use client";

import React from "react";
import {
  Search,
  Bell,
  Activity,
  LayoutDashboard,
  Users,
  BarChart3,
  BookOpen,
  ShieldCheck,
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
  searchQuery?: string;
  onSearchChange?: (value: string) => void;
}

const MOBILE_NAV: {
  id: ActiveTab;
  label: string;
  icon: React.ElementType;
}[] = [
  { id: "workstation", label: "Workspace", icon: LayoutDashboard },
  { id: "queue", label: "Queue", icon: Users },
  { id: "analytics", label: "Analytics", icon: BarChart3 },
  { id: "policies", label: "Guidelines", icon: BookOpen },
];

export function Header({
  data,
  activeTab,
  onSelectTab,
  searchQuery = "",
  onSearchChange,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#060C18]/90 backdrop-blur-xl">
      <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-6">
        {/* Mobile Brand Logo (desktop has Sidebar) */}
        <div className="flex items-center gap-2 lg:hidden">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-cyan-400/30 bg-cyan-500/15 text-cyan-300">
            <Activity className="h-4 w-4" />
          </div>
          <span className="text-sm font-black text-white">
            MedAuth<span className="text-cyan-400"> AI</span>
          </span>
        </div>

        {/* Command Search Bar (like Image #3) */}
        <div className="relative flex-1 max-w-xl">
          <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange?.(e.target.value)}
            placeholder="Search patients, claims, or policy guidelines..."
            className="w-full rounded-xl border border-slate-700/80 bg-[#0B1222]/90 py-2 pl-10 pr-14 text-xs text-slate-100 placeholder-slate-500 outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-500/15"
          />
          <kbd className="hidden sm:inline-flex items-center gap-0.5 rounded-md border border-slate-700 bg-slate-900 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-400 absolute right-2.5 top-1.5">
            ⌘ K
          </kbd>
        </div>

        {/* Right Utility Status Pills */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => onSelectTab("queue")}
            title="View active patient queue alerts"
            className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-slate-800 bg-[#0B1222] text-slate-300 hover:border-cyan-500/40 hover:text-white transition"
          >
            <Bell className="h-4 w-4" />
            <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-rose-500 text-[9px] font-black text-white">
              3
            </span>
          </button>

          <div className="hidden sm:flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-950/50 px-3 py-1.5 text-[11px] font-bold text-emerald-300">
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            Online
          </div>

          <div className="hidden md:flex items-center gap-1.5 rounded-xl border border-indigo-500/30 bg-indigo-950/60 px-3 py-1.5 text-[11px] font-bold text-indigo-200">
            <ShieldCheck className="h-3.5 w-3.5 text-cyan-400" />
            {data.case_id}
          </div>
        </div>
      </div>

      {/* Mobile Navigation Strip */}
      <nav className="flex lg:hidden items-center gap-1 overflow-x-auto border-t border-slate-800/70 px-3 py-1.5">
        {MOBILE_NAV.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                active
                  ? "bg-cyan-500/20 text-cyan-300 border border-cyan-400/30"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
