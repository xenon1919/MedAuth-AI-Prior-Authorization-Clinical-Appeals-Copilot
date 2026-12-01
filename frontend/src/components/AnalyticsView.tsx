
"use client";

import React from "react";
import {
  BarChart3,
  Clock,
  ShieldCheck,
  DollarSign,
  Sparkles,
  FileCheck,
  AlertCircle,
  ClipboardCheck,
  Activity,
  Lock,
  Info,
} from "lucide-react";

const BENCHMARK_CASES = [
  {
    id: "CASE-01",
    name: "Lumbar Spinal Fusion",
    payer: "Aetna CPB #0016",
    category: "Clinical documentation",
  },
  {
    id: "CASE-02",
    name: "Humira Biologic",
    payer: "UHC Policy #042",
    category: "Medication authorization",
  },
  {
    id: "CASE-03",
    name: "Left Heart Catheterization",
    payer: "Cigna CPB #0189",
    category: "Cardiology",
  },
  {
    id: "CASE-04",
    name: "Cranial MRI with Contrast",
    payer: "Illustrative policy",
    category: "Radiology",
  },
  {
    id: "CASE-05",
    name: "Cervical Radiculopathy",
    payer: "Illustrative policy",
    category: "Clinical documentation",
  },
  {
    id: "CASE-06",
    name: "Infliximab Infusion",
    payer: "Illustrative policy",
    category: "Medication authorization",
  },
  {
    id: "CASE-07",
    name: "Knee Arthroplasty",
    payer: "Illustrative policy",
    category: "Orthopedics",
  },
  {
    id: "CASE-08",
    name: "Cardiac CT Angiography",
    payer: "Illustrative policy",
    category: "Cardiology",
  },
  {
    id: "CASE-09",
    name: "Buprenorphine Implant",
    payer: "Illustrative policy",
    category: "Medication authorization",
  },
  {
    id: "CASE-10",
    name: "Adversarial Evidence Scenario",
    payer: "Synthetic test scenario",
    category: "Evidence validation",
  },
];

const KPI_CARDS = [
  {
    title: "Processing Time",
    value: "Not measured",
    description: "No validated end-to-end timing dataset",
    icon: Clock,
    color: "cyan",
  },
  {
    title: "Cost per Case",
    value: "Not measured",
    description: "Actual operating costs have not been benchmarked",
    icon: DollarSign,
    color: "emerald",
  },
  {
    title: "Citation Accuracy",
    value: "Not measured",
    description: "Requires a verified ground-truth evaluation",
    icon: ShieldCheck,
    color: "purple",
  },
  {
    title: "Policy Recall",
    value: "Not measured",
    description: "Requires comparison against reviewed policy criteria",
    icon: BarChart3,
    color: "indigo",
  },
];

const colorStyles: Record<string, string> = {
  cyan: "border-cyan-800/50 bg-cyan-950/20 text-cyan-400",
  emerald: "border-emerald-800/50 bg-emerald-950/20 text-emerald-400",
  purple: "border-purple-800/50 bg-purple-950/20 text-purple-400",
  indigo: "border-indigo-800/50 bg-indigo-950/20 text-indigo-400",
};

export const AnalyticsView: React.FC = () => {
  return (
    <div className="space-y-6 text-slate-100">
      {/* HEADER */}
      <div className="rounded-2xl border border-slate-800/80 bg-[#0F172A]/90 p-6 shadow-xl backdrop-blur-xl">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-500/30 bg-cyan-500/15 text-cyan-400">
                <BarChart3 className="h-5 w-5" />
              </span>

              <div>
                <h2 className="text-xl font-black tracking-tight text-white">
                  Evaluation & Performance Analytics
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  Transparent evaluation of the MedAuth AI workflow
                </p>
              </div>
            </div>
          </div>

          <span className="inline-flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs font-bold text-amber-300">
            <AlertCircle className="h-4 w-4" />
            Evaluation in progress
          </span>
        </div>

        <div className="mt-5 rounded-xl border border-cyan-500/20 bg-cyan-500/5 p-4">
          <div className="flex items-start gap-3">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
            <p className="text-xs leading-6 text-slate-300">
              This dashboard distinguishes implemented functionality from
              experimentally validated performance. Metrics are marked
              "Not measured" until supported by actual benchmark runs and
              documented results. Demonstration scenarios are not represented
              as completed tests.
            </p>
          </div>
        </div>
      </div>

      {/* KPI CARDS */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {KPI_CARDS.map((item) => {
          const Icon = item.icon;

          return (
            <div
              key={item.title}
              className={`rounded-2xl border bg-gradient-to-br from-slate-900/90 to-[#0F172A] p-5 shadow-xl transition hover:-translate-y-0.5 hover:border-slate-600 ${colorStyles[item.color]}`}
            >
              <div className="flex items-center justify-between">
                <span className="rounded-xl border border-current/20 bg-slate-800/60 p-2.5">
                  <Icon className="h-5 w-5" />
                </span>

                <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-amber-300">
                  Pending
                </span>
              </div>

              <p className="mt-5 text-xs font-bold uppercase tracking-wider text-slate-400">
                {item.title}
              </p>

              <p className="mt-2 text-2xl font-black tracking-tight text-white">
                {item.value}
              </p>

              <p className="mt-2 min-h-9 text-xs leading-5 text-slate-400">
                {item.description}
              </p>
            </div>
          );
        })}
      </div>

      {/* IMPLEMENTATION STATUS */}
      <div className="rounded-2xl border border-slate-800/80 bg-[#0F172A]/90 p-6 shadow-xl">
        <div className="mb-5 flex items-center gap-3">
          <span className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-2.5 text-emerald-400">
            <Activity className="h-5 w-5" />
          </span>

          <div>
            <h3 className="text-base font-bold text-white">
              Current System Capabilities
            </h3>
            <p className="mt-1 text-xs text-slate-400">
              What the current frontend workflow supports
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <div className="flex items-start gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4">
            <FileCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
            <div>
              <p className="text-sm font-bold text-white">
                PDF Document Intake
              </p>
              <p className="mt-1 text-xs leading-5 text-slate-400">
                Accepts PDF documents and extracts selectable text locally.
                Scanned documents requiring OCR are identified separately.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4">
            <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
            <div>
              <p className="text-sm font-bold text-white">
                Local Evidence Matching
              </p>
              <p className="mt-1 text-xs leading-5 text-slate-400">
                Searches extracted document text for potential evidence
                matches using keyword-based relevance.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4">
            <ClipboardCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
            <div>
              <p className="text-sm font-bold text-white">
                Criteria Review
              </p>
              <p className="mt-1 text-xs leading-5 text-slate-400">
                Displays checklist criteria and potential supporting
                evidence for human review.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
            <div>
              <p className="text-sm font-bold text-white">
                Review-First Appeal Drafting
              </p>
              <p className="mt-1 text-xs leading-5 text-slate-400">
                Supports editable appeal drafts with evidence references.
                Drafts require clinician verification before use.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* COMPARISON TABLE */}
      <div className="rounded-2xl border border-slate-800/80 bg-[#0F172A]/90 p-6 shadow-xl">
        <div className="mb-5 flex items-center gap-3">
          <span className="rounded-xl border border-cyan-500/30 bg-cyan-500/10 p-2.5 text-cyan-400">
            <BarChart3 className="h-5 w-5" />
          </span>

          <div>
            <h3 className="text-base font-bold text-white">
              Workflow Comparison
            </h3>
            <p className="mt-1 text-xs text-slate-400">
              Qualitative comparison of the proposed workflow
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 bg-[#0A101E] text-[10px] font-bold uppercase tracking-wider text-slate-400">
                <th className="px-4 py-4">Workflow Area</th>
                <th className="px-4 py-4">Traditional Process</th>
                <th className="px-4 py-4 text-cyan-300">
                  MedAuth AI Workflow
                </th>
                <th className="px-4 py-4">Measurement Status</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-800/80">
              <tr>
                <td className="px-4 py-4 font-bold text-white">
                  Document Review
                </td>
                <td className="px-4 py-4 text-slate-400">
                  Manual document inspection
                </td>
                <td className="px-4 py-4 text-slate-300">
                  PDF intake and local text extraction
                </td>
                <td className="px-4 py-4 text-amber-300">
                  Time savings not measured
                </td>
              </tr>

              <tr>
                <td className="px-4 py-4 font-bold text-white">
                  Evidence Identification
                </td>
                <td className="px-4 py-4 text-slate-400">
                  Manual evidence search
                </td>
                <td className="px-4 py-4 text-slate-300">
                  Keyword-based candidate matching
                </td>
                <td className="px-4 py-4 text-amber-300">
                  Accuracy not measured
                </td>
              </tr>

              <tr>
                <td className="px-4 py-4 font-bold text-white">
                  Criteria Assessment
                </td>
                <td className="px-4 py-4 text-slate-400">
                  Manual policy checklist
                </td>
                <td className="px-4 py-4 text-slate-300">
                  Structured checklist with review indicators
                </td>
                <td className="px-4 py-4 text-amber-300">
                  Recall not measured
                </td>
              </tr>

              <tr>
                <td className="px-4 py-4 font-bold text-white">
                  Appeal Preparation
                </td>
                <td className="px-4 py-4 text-slate-400">
                  Manual letter preparation
                </td>
                <td className="px-4 py-4 text-slate-300">
                  Editable draft with evidence references
                </td>
                <td className="px-4 py-4 text-amber-300">
                  Cost savings not measured
                </td>
              </tr>

              <tr>
                <td className="px-4 py-4 font-bold text-white">
                  Final Authorization
                </td>
                <td className="px-4 py-4 text-slate-400">
                  Insurer review and decision
                </td>
                <td className="px-4 py-4 text-slate-300">
                  Human-reviewed preparation; no automated submission
                </td>
                <td className="px-4 py-4 text-slate-400">
                  Outside current workflow
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* BENCHMARK MATRIX */}
      <div className="rounded-2xl border border-slate-800/80 bg-[#0F172A]/90 p-6 shadow-xl">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="rounded-xl border border-purple-500/30 bg-purple-500/10 p-2.5 text-purple-400">
              <FileCheck className="h-5 w-5" />
            </span>

            <div>
              <h3 className="text-base font-bold text-white">
                Benchmark Scenario Matrix
              </h3>
              <p className="mt-1 text-xs text-slate-400">
                Illustrative scenarios for future evaluation
              </p>
            </div>
          </div>

          <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-amber-300">
            Not yet benchmarked
          </span>
        </div>

        <div className="mb-4 rounded-xl border border-amber-500/20 bg-amber-500/5 p-3">
          <p className="text-xs leading-5 text-slate-300">
            These scenarios are illustrative evaluation candidates, not
            verified insurer test results. No pass rate, processing latency,
            or hallucination rate is claimed.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-xs">
            <thead className="bg-[#0A101E] text-[10px] font-bold uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-4 py-3">Scenario ID</th>
                <th className="px-4 py-3">Clinical Scenario</th>
                <th className="px-4 py-3">Policy Reference</th>
                <th className="px-4 py-3">Evaluation Area</th>
                <th className="px-4 py-3 text-right">Status</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-800/80">
              {BENCHMARK_CASES.map((item) => (
                <tr
                  key={item.id}
                  className="transition hover:bg-slate-800/40"
                >
                  <td className="whitespace-nowrap px-4 py-3 font-mono font-bold text-cyan-300">
                    {item.id}
                  </td>

                  <td className="px-4 py-3 font-semibold text-white">
                    {item.name}
                  </td>

                  <td className="px-4 py-3 text-slate-400">
                    {item.payer}
                  </td>

                  <td className="px-4 py-3 text-slate-400">
                    {item.category}
                  </td>

                  <td className="px-4 py-3 text-right">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-600/50 bg-slate-800/70 px-2.5 py-1 text-[10px] font-bold text-slate-300">
                      <Clock className="h-3 w-3" />
                      Not run
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* SAFETY FOOTER */}
      <div className="rounded-2xl border border-purple-500/20 bg-purple-500/5 p-5">
        <div className="flex items-start gap-3">
          <Lock className="mt-0.5 h-5 w-5 shrink-0 text-purple-400" />

          <div>
            <h3 className="text-sm font-bold text-white">
              Clinical Safety & Evaluation Integrity
            </h3>

            <p className="mt-1 text-xs leading-6 text-slate-400">
              MedAuth AI is an administrative decision-support prototype.
              Potential evidence matches are not proof of clinical
              eligibility. Policy interpretation, clinical conclusions,
              appeal content, and final submission must be reviewed by
              qualified personnel. Performance claims should only be added
              after reproducible testing against documented ground truth.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
