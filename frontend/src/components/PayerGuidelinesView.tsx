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
  Globe,
  Loader2,
  Sparkles,
} from "lucide-react";

interface PolicyRuleItem {
  text: string;
  ast: string;
}

interface PolicyCardItem {
  id: string;
  payer: string;
  title: string;
  cpt: string;
  category: string;
  effective: string;
  isLive?: boolean;
  sourceMode?: string;
  sources?: string[];
  rules: PolicyRuleItem[];
  denialCode: string;
  appealStrategy: string;
}

const INITIAL_GUIDELINES: PolicyCardItem[] = [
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
  { key: "Live Web Policy", label: "Live via Olostep" },
  { key: "Orthopedic Surgery", label: "Orthopedics" },
  { key: "Rheumatology / Biologics", label: "Biologics" },
  { key: "Interventional Cardiology", label: "Cardiology" },
  { key: "Preventive & Endocrinology", label: "CMS NCDs" },
];

const QUICK_OLOSTEP_QUERIES = [
  {
    label: "Aetna CPB #0016 (Spine Fusion)",
    query: "Aetna CPB 0016 Lumbar Spinal Fusion CPT 22612 medical necessity criteria",
  },
  {
    label: "UHC Adalimumab (Humira)",
    query: "UnitedHealthcare Adalimumab Humira J0135 prior authorization medical necessity criteria",
  },
  {
    label: "Cigna Left Heart Cath",
    query: "Cigna coronary angiography left heart catheterization CPT 93458 medical necessity policy",
  },
  {
    label: "CMS NCD #150.3 (DXA)",
    query: "CMS National Coverage Determination 150.3 bone mineral density DXA scan coverage criteria",
  },
];

export const PayerGuidelinesView: React.FC = () => {
  const [guidelines, setGuidelines] = useState<PolicyCardItem[]>(INITIAL_GUIDELINES);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [expandedId, setExpandedId] = useState<string | null>("CPB-0016");

  // Olostep live policy lookup state
  const [liveQuery, setLiveQuery] = useState(
    "Aetna CPB 0016 Lumbar Spinal Fusion CPT 22612 medical necessity criteria"
  );
  const [isFetchingLive, setIsFetchingLive] = useState(false);
  const [liveError, setLiveError] = useState<string | null>(null);
  const [liveNotice, setLiveNotice] = useState<string | null>(null);

  const apiBaseUrl =
    process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

  const handleFetchLivePolicy = async (queryOverride?: string) => {
    const query = (queryOverride ?? liveQuery).trim();
    if (!query) return;

    if (queryOverride) {
      setLiveQuery(queryOverride);
    }

    setIsFetchingLive(true);
    setLiveError(null);
    setLiveNotice(null);

    try {
      const response = await fetch(`${apiBaseUrl}/api/policies/fetch-live`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query_or_url: query }),
      });

      if (!response.ok) {
        throw new Error(`Backend returned HTTP ${response.status}`);
      }

      const payload = await response.json();
      const cardId = `LIVE-${payload.id}-${Date.now().toString().slice(-4)}`;
      const newCard: PolicyCardItem = {
        id: cardId,
        payer: payload.payer || "Live Payer Lookup",
        title: payload.title || query,
        cpt: payload.cpt || "See policy",
        category: "Live Web Policy",
        effective: payload.effective || "Live Sync",
        isLive: true,
        sourceMode: payload.source_mode,
        sources: payload.sources || [],
        rules: payload.rules || [],
        denialCode:
          (payload.denial_reasons && payload.denial_reasons.join(" • ")) ||
          "Verify exclusion clauses directly against the cited source policy.",
        appealStrategy:
          payload.appeal_guidance ||
          "Cross-reference patient EHR excerpts against verified source criteria.",
      };

      setGuidelines((prev) => [newCard, ...prev]);
      setExpandedId(cardId);
      setSelectedCategory("ALL");
      setSearchTerm("");
      setLiveNotice(
        payload.source_mode === "offline_fallback"
          ? `Loaded fallback specification for "${payload.title}" (backend running without live web key).`
          : `Retrieved live policy criteria via Olostep (${payload.source_mode}) with ${newCard.sources?.length || 0} cited web source(s).`
      );
    } catch (err) {
      setLiveError(
        `Could not reach FastAPI backend at ${apiBaseUrl}/api/policies/fetch-live. Start the backend server to fetch live policies via Olostep.`
      );
      console.error(err);
    } finally {
      setIsFetchingLive(false);
    }
  };

  const filtered = guidelines.filter((item) => {
    const search = searchTerm.toLowerCase().trim();

    const matchesSearch =
      !search ||
      item.title.toLowerCase().includes(search) ||
      item.payer.toLowerCase().includes(search) ||
      item.cpt.toLowerCase().includes(search) ||
      item.category.toLowerCase().includes(search) ||
      item.id.toLowerCase().includes(search);

    const matchesCategory =
      selectedCategory === "ALL" || item.category === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  return (
    <div className="space-y-6 text-slate-100">
      {/* LIVE OLOSTEP PAYER POLICY SYNC PANEL */}
      <div className="rounded-2xl border border-cyan-500/30 bg-gradient-to-br from-[#0F172A]/95 via-[#0B172B]/95 to-indigo-950/60 p-6 shadow-2xl backdrop-blur-xl">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-400/40 bg-cyan-500/15 text-cyan-300 shadow-md shadow-cyan-500/10">
              <Globe className="h-5 w-5" />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-black tracking-tight text-white">
                  Live Insurer Policy Sync
                </h2>
                <span className="inline-flex items-center gap-1 rounded-full border border-cyan-400/40 bg-cyan-950/80 px-2.5 py-0.5 text-[10px] font-bold text-cyan-300">
                  <Sparkles className="h-3 w-3 text-cyan-400" />
                  Powered by Olostep API
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-400">
                Fetch real-time payer Clinical Policy Bulletins (by search query or direct insurer URL) into structured AST criteria with verified source links.
              </p>
            </div>
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleFetchLivePolicy();
          }}
          className="mt-4 flex flex-col sm:flex-row gap-2.5"
        >
          <div className="relative flex-1">
            <Globe className="absolute left-3.5 top-3 h-4 w-4 text-cyan-400" />
            <input
              type="text"
              value={liveQuery}
              onChange={(e) => setLiveQuery(e.target.value)}
              placeholder="Enter payer policy query or URL (e.g. Aetna CPB 0016 or https://www.aetna.com/cpb/medical/data/1_99/0016.html)..."
              className="w-full rounded-xl border border-slate-700 bg-slate-950/90 py-2.5 pl-10 pr-4 text-xs sm:text-sm text-white placeholder-slate-500 outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-500/20"
            />
          </div>

          <button
            type="submit"
            disabled={isFetchingLive || !liveQuery.trim()}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 via-blue-600 to-indigo-600 px-5 py-2.5 text-xs font-black text-white shadow-lg shadow-cyan-500/20 transition hover:from-cyan-400 hover:to-indigo-500 disabled:opacity-50"
          >
            {isFetchingLive ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Fetching Live Policy...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                Fetch Live Policy
              </>
            )}
          </button>
        </form>

        {/* Quick-fill chips */}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-semibold text-slate-400">
            Quick lookup:
          </span>
          {QUICK_OLOSTEP_QUERIES.map((preset) => (
            <button
              key={preset.label}
              type="button"
              disabled={isFetchingLive}
              onClick={() => void handleFetchLivePolicy(preset.query)}
              className="rounded-lg border border-slate-700/80 bg-slate-900/90 px-2.5 py-1 text-[11px] font-semibold text-slate-300 transition hover:border-cyan-400/60 hover:text-cyan-300 disabled:opacity-50"
            >
              {preset.label}
            </button>
          ))}
        </div>

        {liveNotice && (
          <div className="mt-3 flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-950/40 px-3.5 py-2.5 text-xs text-emerald-200">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
            <span>{liveNotice}</span>
          </div>
        )}

        {liveError && (
          <div className="mt-3 flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-950/40 px-3.5 py-2.5 text-xs text-rose-200">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
            <span>{liveError}</span>
          </div>
        )}
      </div>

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
                  Live Olostep-synced guidelines alongside illustrative policy scenarios
                </p>
              </div>
            </div>
          </div>

          <span className="inline-flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs font-bold text-amber-300">
            <AlertCircle className="h-4 w-4" />
            Official source review required
          </span>
        </div>

        {/* SEARCH */}
        <div className="relative mt-5">
          <Search className="absolute left-3 top-3 h-4 w-4 text-slate-500" />

          <input
            type="text"
            placeholder="Filter policies by payer, policy ID, CPT code or specialty..."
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
                ? guidelines.length
                : guidelines.filter((item) => item.category === category.key)
                    .length;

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
              Important: Always verify coverage against official payer bulletins
            </p>
            <p className="mt-1 text-xs leading-5 text-slate-400">
              Cards tagged <strong className="text-cyan-300">Live via Olostep</strong> were fetched dynamically from live web sources; cards tagged <strong className="text-amber-300">Illustrative</strong> are static demo references. Always confirm the exact member plan, effective date, and official payer bulletin before submission.
            </p>
          </div>
        </div>
      </div>

      {/* RESULTS COUNT */}
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold text-slate-400">
          Showing{" "}
          <span className="font-bold text-white">{filtered.length}</span>{" "}
          of {guidelines.length} policies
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
              className={`flex flex-col overflow-hidden rounded-2xl border bg-[#0F172A]/90 shadow-xl transition ${
                item.isLive
                  ? "border-cyan-500/50 ring-1 ring-cyan-500/20 hover:border-cyan-400"
                  : "border-slate-800/90 hover:border-cyan-500/40"
              }`}
            >
              {/* CARD HEADER */}
              <button
                type="button"
                onClick={() => setExpandedId(expanded ? null : item.id)}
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

                  {item.isLive ? (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-950/80 px-2.5 py-1 text-[10px] font-bold text-emerald-300">
                      <Globe className="h-3 w-3 text-emerald-400" />
                      Live via Olostep
                    </span>
                  ) : (
                    <span className="shrink-0 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-[10px] font-bold text-amber-300">
                      Illustrative
                    </span>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-800 pt-3">
                  <span className="text-[11px] font-semibold text-slate-400">
                    {item.rules.length} documentation criteria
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
                  {/* VERIFIED WEB SOURCES (OLOSTEP) */}
                  {item.sources && item.sources.length > 0 && (
                    <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/20 p-3.5">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-300 mb-2">
                        Verified Payer Web Sources (Olostep)
                      </p>
                      <div className="space-y-1.5">
                        {item.sources.map((src) => (
                          <a
                            key={src}
                            href={src}
                            target="_blank"
                            rel="noreferrer"
                            className="flex items-center gap-1.5 text-xs font-mono text-cyan-300 hover:text-cyan-200 hover:underline break-all"
                          >
                            <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                            {src}
                          </a>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* RULES */}
                  <div>
                    <div className="mb-3 flex items-center gap-2">
                      <FileCheck className="h-4 w-4 text-emerald-400" />

                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300">
                        Documentation Criteria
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
                                  AST Boolean representation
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
                        Denial Triggers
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
                      Effective / Retrieved: {item.effective}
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
            Try a different search term or fetch a live policy using Olostep above.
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
              Policy requirements vary by member plan, state, and effective date. Always review the official insurer bulletin linked above and obtain qualified clinical sign-off before submitting any prior authorization or appeal.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
