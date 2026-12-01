
"use client";

import React, { useState } from "react";
import {
  BookOpen,
  Search,
  ShieldCheck,
  FileCheck,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  Info,
  ExternalLink,
  Lock,
} from "lucide-react";

const GUIDELINES = [
  {
    id: "CPB-0016",
    payer: "Aetna Commercial",
    title: "Vertebral Arthrodesis (Lumbar Spinal Fusion)",
    cpt: "CPT 22612, 63047",
    category: "Orthopedic Surgery",
    effective: "2026-01-01",
    rules: [
      {
        text: "Supervised conservative therapy, such as physical therapy, documented within the relevant review period.",
        ast: "AND(conservative_therapy, documented_evidence)",
      },
      {
        text: "MRI or CT imaging documenting the relevant spinal abnormality.",
        ast: "AND(imaging_available, clinical_findings_documented)",
      },
      {
        text: "Dynamic flexion/extension imaging where clinically and policy relevant.",
        ast: "AND(dynamic_imaging, supporting_findings)",
      },
    ],
    denialCode:
      "Example denial scenario: insufficient conservative-treatment or imaging documentation.",
    appealStrategy:
      "Review the denial notice and applicable official policy. Identify missing records and attach relevant, verified clinical evidence.",
  },
  {
    id: "POLICY-042",
    payer: "UnitedHealthcare",
    title: "Tumor Necrosis Factor (TNF) Inhibitors: Adalimumab (Humira)",
    cpt: "HCPCS J0135",
    category: "Rheumatology / Biologics",
    effective: "2026",
    rules: [
      {
        text: "Documentation of prior conventional treatment and response, where required by the applicable policy.",
        ast: "AND(prior_treatment, treatment_response_documented)",
      },
      {
        text: "Relevant safety screening and laboratory documentation, as required by the applicable policy.",
        ast: "AND(safety_screening, laboratory_evidence)",
      },
      {
        text: "Supporting clinical documentation from the treating provider.",
        ast: "AND(provider_documentation, clinical_rationale)",
      },
    ],
    denialCode:
      "Example denial scenario: insufficient documentation of previous treatment or clinical rationale.",
    appealStrategy:
      "Review the exact denial reason and current policy requirements. Include relevant treatment history, test results and provider documentation where applicable.",
  },
  {
    id: "CPB-0189",
    payer: "Cigna Healthcare",
    title: "Diagnostic Coronary Angiography & Left Heart Catheterization",
    cpt: "CPT 93458",
    category: "Interventional Cardiology",
    effective: "2026",
    rules: [
      {
        text: "Clinical documentation supporting the indication for the requested procedure.",
        ast: "AND(clinical_indication, provider_documentation)",
      },
      {
        text: "Relevant non-invasive cardiac testing and supporting findings, where required.",
        ast: "AND(test_results, clinical_findings)",
      },
      {
        text: "Relevant laboratory and renal-function documentation before contrast administration.",
        ast: "AND(laboratory_evidence, review_required)",
      },
    ],
    denialCode:
      "Example denial scenario: missing supporting clinical or diagnostic documentation.",
    appealStrategy:
      "Check the applicable policy and denial notice. Gather the relevant cardiac testing, clinical notes and laboratory records.",
  },
  {
    id: "NCD-150.3",
    payer: "Centers for Medicare & Medicaid Services (CMS)",
    title: "Bone Density Studies & DXA Imaging Coverage",
    cpt: "CPT 77080",
    category: "Preventive & Endocrinology",
    effective: "2026",
    rules: [
      {
        text: "Documentation of the clinical indication and relevant risk factors.",
        ast: "AND(clinical_indication, risk_factors_documented)",
      },
      {
        text: "Relevant imaging or medical history supporting the requested study.",
        ast: "AND(supporting_history, evidence_available)",
      },
      {
        text: "Review of applicable coverage and frequency requirements.",
        ast: "AND(coverage_criteria, frequency_review)",
      },
    ],
    denialCode:
      "Example denial scenario: coverage criteria or frequency requirements not sufficiently documented.",
    appealStrategy:
      "Verify the applicable Medicare coverage determination and attach records supporting the indication and timing of the requested study.",
  },
];

const CATEGORIES = [
  { key: "ALL", label: "All Policies" },
  { key: "Orthopedic Surgery", label: "Orthopedics" },
  { key: "Rheumatology / Biologics", label: "Biologics" },
  { key: "Interventional Cardiology", label: "Cardiology" },
  { key: "Preventive & Endocrinology", label: "CMS NCDs" },
];

export const PayerGuidelinesView: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [expandedId, setExpandedId] = useState<string | null>("CPB-0016");

  const filtered = GUIDELINES.filter((item) => {
    const search = searchTerm.toLowerCase().trim();

    const matchesSearch =
      !search ||
      item.title.toLowerCase().includes(search) ||
      item.payer.toLowerCase().includes(search) ||
      item.cpt.toLowerCase().includes(search) ||
      item.category.toLowerCase().includes(search) ||
      item.id.toLowerCase().includes(search);

    const matchesCategory =
      selectedCategory === "ALL" ||
      item.category === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  return (
    <div className="space-y-6 text-slate-100">
      {/* HEADER */}
      <div className="rounded-2xl border border-slate-800/80 bg-[#0F172A]/90 p-6 shadow-xl backdrop-blur-xl">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-purple-500/30 bg-purple-500/15 text-purple-400">
                <BookOpen className="h-5 w-5" />
              </span>

              <div>
                <h2 className="text-xl font-black tracking-tight text-white">
                  Payer Policy Reference Library
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  Illustrative policy scenarios and documentation requirements
                </p>
              </div>
            </div>
          </div>

          <span className="inline-flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs font-bold text-amber-300">
            <AlertCircle className="h-4 w-4" />
            Demo reference data
          </span>
        </div>

        {/* SEARCH */}
        <div className="relative mt-5">
          <Search className="absolute left-3 top-3 h-4 w-4 text-slate-500" />

          <input
            type="text"
            placeholder="Search payer, policy ID, CPT code or specialty..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full rounded-xl border border-slate-700 bg-slate-950/80 py-3 pl-10 pr-4 text-sm text-white placeholder-slate-500 shadow-inner outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-500/10"
          />
        </div>

        {/* CATEGORY FILTERS */}
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-800 pt-4">
          {CATEGORIES.map((category) => {
            const active = selectedCategory === category.key;

            const count =
              category.key === "ALL"
                ? GUIDELINES.length
                : GUIDELINES.filter(
                    (item) => item.category === category.key
                  ).length;

            return (
              <button
                key={category.key}
                type="button"
                onClick={() => setSelectedCategory(category.key)}
                className={`rounded-xl px-3 py-2 text-xs font-bold transition ${
                  active
                    ? "bg-gradient-to-r from-indigo-600 to-cyan-500 text-white shadow-lg shadow-indigo-600/20"
                    : "border border-slate-800 bg-slate-900 text-slate-400 hover:border-slate-600 hover:text-white"
                }`}
              >
                {category.label}
                <span className="ml-1.5 opacity-70">({count})</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* TRANSPARENCY NOTICE */}
      <div className="rounded-2xl border border-amber-500/20 bg-amber-500/5 p-4">
        <div className="flex items-start gap-3">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />

          <div>
            <p className="text-sm font-bold text-amber-200">
              Important: These are illustrative policy references
            </p>
            <p className="mt-1 text-xs leading-5 text-slate-400">
              The policy examples, rule descriptions, identifiers, dates,
              denial scenarios and suggested appeal approaches below have
              not been independently verified against current official payer
              publications. They are not authoritative coverage guidance.
              Always consult the applicable official policy and denial notice.
            </p>
          </div>
        </div>
      </div>

      {/* RESULTS COUNT */}
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold text-slate-400">
          Showing{" "}
          <span className="font-bold text-white">{filtered.length}</span>{" "}
          of {GUIDELINES.length} reference scenarios
        </p>

        {searchTerm && (
          <button
            type="button"
            onClick={() => setSearchTerm("")}
            className="text-xs font-semibold text-cyan-400 transition hover:text-cyan-300"
          >
            Clear search
          </button>
        )}
      </div>

      {/* POLICY CARDS */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        {filtered.map((item) => {
          const expanded = expandedId === item.id;

          return (
            <div
              key={item.id}
              className="flex flex-col overflow-hidden rounded-2xl border border-slate-800/90 bg-[#0F172A]/90 shadow-xl transition hover:border-cyan-500/40"
            >
              {/* CARD HEADER */}
              <button
                type="button"
                onClick={() =>
                  setExpandedId(expanded ? null : item.id)
                }
                aria-expanded={expanded}
                className="w-full p-5 text-left transition hover:bg-slate-800/20 sm:p-6"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-lg border border-indigo-700/50 bg-indigo-950/80 px-2.5 py-1 font-mono text-[10px] font-bold text-cyan-300">
                        {item.id}
                      </span>

                      <span className="rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-[10px] font-bold text-slate-300">
                        {item.payer}
                      </span>
                    </div>

                    <h3 className="mt-3 text-base font-bold leading-snug text-white">
                      {item.title}
                    </h3>

                    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400">
                      <span>
                        Codes:{" "}
                        <strong className="font-mono text-cyan-300">
                          {item.cpt}
                        </strong>
                      </span>

                      <span className="text-slate-600">•</span>

                      <span>{item.category}</span>
                    </div>
                  </div>

                  <span className="shrink-0 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-[10px] font-bold text-amber-300">
                    Illustrative
                  </span>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-800 pt-3">
                  <span className="text-[11px] font-semibold text-slate-400">
                    {item.rules.length} example documentation criteria
                  </span>

                  <span className="flex items-center gap-1 text-xs font-bold text-cyan-400">
                    {expanded ? "Collapse" : "View details"}
                    {expanded ? (
                      <ChevronUp className="h-4 w-4" />
                    ) : (
                      <ChevronDown className="h-4 w-4" />
                    )}
                  </span>
                </div>
              </button>

              {/* EXPANDED DETAILS */}
              {expanded && (
                <div className="space-y-4 border-t border-slate-800 px-5 pb-5 pt-4 sm:px-6 sm:pb-6">
                  {/* RULES */}
                  <div>
                    <div className="mb-3 flex items-center gap-2">
                      <FileCheck className="h-4 w-4 text-emerald-400" />

                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300">
                        Example Documentation Criteria
                      </h4>
                    </div>

                    <div className="space-y-2.5">
                      {item.rules.map((rule, index) => (
                        <div
                          key={index}
                          className="rounded-xl border border-slate-800/80 bg-slate-950/70 p-3"
                        >
                          <div className="flex items-start gap-2.5">
                            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />

                            <div className="min-w-0">
                              <p className="text-xs font-semibold leading-5 text-slate-200">
                                {rule.text}
                              </p>

                              <div className="mt-2">
                                <span className="mb-1 block text-[9px] font-bold uppercase tracking-wider text-slate-500">
                                  Illustrative rule representation
                                </span>

                                <code className="inline-block max-w-full break-all rounded-lg border border-cyan-800/40 bg-cyan-950/40 px-2 py-1 font-mono text-[10px] leading-5 text-cyan-300">
                                  {rule.ast}
                                </code>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* DENIAL SCENARIO */}
                  <div className="rounded-xl border border-amber-600/30 bg-amber-950/20 p-4">
                    <div className="mb-2 flex items-center gap-2">
                      <AlertCircle className="h-4 w-4 text-amber-400" />

                      <h4 className="text-xs font-bold text-amber-300">
                        Example Denial Scenario
                      </h4>
                    </div>

                    <p className="text-xs leading-5 text-amber-100/80">
                      {item.denialCode}
                    </p>
                  </div>

                  {/* APPEAL APPROACH */}
                  <div className="rounded-xl border border-cyan-500/20 bg-cyan-500/5 p-4">
                    <div className="mb-2 flex items-center gap-2">
                      <ShieldCheck className="h-4 w-4 text-cyan-400" />

                      <h4 className="text-xs font-bold text-cyan-300">
                        Suggested Review Approach
                      </h4>
                    </div>

                    <p className="text-xs leading-5 text-slate-300">
                      {item.appealStrategy}
                    </p>
                  </div>

                  {/* POLICY METADATA */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-3 text-[10px] text-slate-500">
                    <span className="font-mono">
                      Reference date in demo data: {item.effective}
                    </span>

                    <span className="inline-flex items-center gap-1.5 text-amber-300">
                      <AlertCircle className="h-3.5 w-3.5" />
                      Official verification required
                    </span>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* EMPTY STATE */}
      {filtered.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-700 bg-slate-900/50 px-6 py-14 text-center">
          <Search className="mx-auto h-9 w-9 text-slate-500" />

          <h3 className="mt-4 text-base font-bold text-white">
            No matching policies found
          </h3>

          <p className="mt-2 text-xs text-slate-400">
            Try a different search term or select another category.
          </p>

          <button
            type="button"
            onClick={() => {
              setSearchTerm("");
              setSelectedCategory("ALL");
            }}
            className="mt-5 rounded-xl bg-cyan-500/10 px-4 py-2 text-xs font-bold text-cyan-300 transition hover:bg-cyan-500/20"
          >
            Reset filters
          </button>
        </div>
      )}

      {/* SAFETY FOOTER */}
      <div className="rounded-2xl border border-purple-500/20 bg-purple-500/5 p-5">
        <div className="flex items-start gap-3">
          <Lock className="mt-0.5 h-5 w-5 shrink-0 text-purple-400" />

          <div>
            <h3 className="text-sm font-bold text-white">
              Policy Verification & Clinical Review
            </h3>

            <p className="mt-1 text-xs leading-6 text-slate-400">
              This library is a demonstration reference, not a live payer
              policy database. Policy requirements can change by plan,
              jurisdiction and effective date. Verify the exact policy
              version, applicable coverage criteria and denial rationale
              before using any information in a real authorization or appeal.
              Final decisions require qualified human review.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
