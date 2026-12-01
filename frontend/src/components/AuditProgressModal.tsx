
"use client";

import React, { useEffect, useState } from "react";
import {
  Activity,
  FileSearch,
  ClipboardCheck,
  Search,
  ShieldCheck,
  CheckCircle2,
  Loader2,
  X,
} from "lucide-react";

interface AuditProgressModalProps {
  isOpen: boolean;
  onComplete: () => void;
}

const STEPS = [
  {
    title: "Reviewing uploaded documents",
    description: "Checking document extraction status and available text.",
    icon: FileSearch,
  },
  {
    title: "Reviewing demonstration criteria",
    description: "Preparing the checklist requirements for comparison.",
    icon: ClipboardCheck,
  },
  {
    title: "Searching for candidate evidence",
    description: "Running local keyword matching against extracted text.",
    icon: Search,
  },
  {
    title: "Preparing review results",
    description: "Organizing potential matches and review reminders.",
    icon: ShieldCheck,
  },
];

export function AuditProgressModal({
  isOpen,
  onComplete,
}: AuditProgressModalProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!isOpen) {
      setCurrentStep(0);
      setProgress(0);
      return;
    }

    let step = 0;

    const interval = window.setInterval(() => {
      step += 1;

      const nextStep = Math.min(
        Math.floor((step / 12) * STEPS.length),
        STEPS.length - 1
      );

      setCurrentStep(nextStep);
      setProgress(Math.min(Math.round((step / 12) * 100), 100));

      if (step >= 12) {
        window.clearInterval(interval);

        window.setTimeout(() => {
          onComplete();
        }, 500);
      }
    }, 250);

    return () => window.clearInterval(interval);
  }, [isOpen, onComplete]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4 backdrop-blur-md">
      <div className="w-full max-w-xl overflow-hidden rounded-3xl border border-slate-700 bg-[#0B1425] shadow-2xl shadow-black/50">
        {/* HEADER */}
        <div className="relative overflow-hidden border-b border-slate-800 px-6 py-6">
          <div className="absolute -right-12 -top-16 h-48 w-48 rounded-full bg-indigo-500/10 blur-3xl" />

          <div className="relative flex items-start justify-between gap-4">
            <div>
              <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl border border-indigo-400/30 bg-indigo-500/10 text-indigo-300">
                <Activity className="h-5 w-5" />
              </div>

              <h2 className="text-xl font-black tracking-tight text-white">
                Evidence Search
              </h2>

              <p className="mt-1 text-xs text-slate-400">
                Processing the current demonstration case
              </p>
            </div>

            <span className="rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1.5 text-[9px] font-bold uppercase tracking-wider text-cyan-300">
              Local processing
            </span>
          </div>
        </div>

        {/* PROGRESS */}
        <div className="px-6 py-5">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Search progress
            </span>

            <span className="font-mono text-sm font-black text-cyan-300">
              {progress}%
            </span>
          </div>

          <div className="h-2 overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-cyan-400 transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* STEPS */}
        <div className="space-y-3 px-6 pb-6">
          {STEPS.map((step, index) => {
            const Icon = step.icon;
            const completed = progress === 100 || index < currentStep;
            const active = index === currentStep && progress < 100;

            return (
              <div
                key={step.title}
                className={`flex items-center gap-3 rounded-xl border p-3 transition-all duration-300 ${
                  active
                    ? "border-indigo-500/50 bg-indigo-500/10"
                    : completed
                    ? "border-emerald-500/20 bg-emerald-500/5"
                    : "border-slate-800 bg-slate-950/40"
                }`}
              >
                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                    completed
                      ? "bg-emerald-500/10 text-emerald-400"
                      : active
                      ? "bg-indigo-500/15 text-indigo-300"
                      : "bg-slate-800 text-slate-500"
                  }`}
                >
                  {completed ? (
                    <CheckCircle2 className="h-4 w-4" />
                  ) : active ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Icon className="h-4 w-4" />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <p
                    className={`text-xs font-bold ${
                      completed || active
                        ? "text-white"
                        : "text-slate-500"
                    }`}
                  >
                    {step.title}
                  </p>

                  <p className="mt-0.5 text-[10px] text-slate-500">
                    {step.description}
                  </p>
                </div>

                <span className="shrink-0 text-[9px] font-bold uppercase tracking-wider text-slate-500">
                  {completed ? "Done" : active ? "Running" : "Waiting"}
                </span>
              </div>
            );
          })}
        </div>

        {/* TRANSPARENCY NOTICE */}
        <div className="border-t border-slate-800 bg-slate-950/60 px-6 py-4">
          <div className="flex items-start gap-2.5">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />

            <p className="text-[10px] leading-relaxed text-slate-400">
              Demonstration progress animation. Evidence retrieval uses
              local keyword matching on extracted PDF text. No external AI
              service, live payer gateway, or clinical verification is
              performed by this process.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
