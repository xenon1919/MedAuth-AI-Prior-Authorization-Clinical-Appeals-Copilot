
"use client";

import React, { useMemo, useState } from "react";
import {
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  FileText,
  Search,
  ShieldCheck,
  CircleHelp,
  Eye,
} from "lucide-react";
import type { CriterionItem } from "../types/audit";
import type { EvidenceSearchResult } from "../lib/evidenceEngine";

interface CriteriaChecklistProps {
  criteria: CriterionItem[];
  onSelectQuote: (
    quote: string,
    page: number,
    documentId?: string
  ) => void;
  onToggleVerify: (id: string) => void;
  evidenceResults?: EvidenceSearchResult[];
}

type FilterType = "ALL" | "SATISFIED" | "GAP";

export function CriteriaChecklist({
  criteria,
  onSelectQuote,
  onToggleVerify,
  evidenceResults = [],
}: CriteriaChecklistProps) {
  const [filter, setFilter] = useState<FilterType>("ALL");
  const [expandedIds, setExpandedIds] = useState<string[]>([]);

  const evidenceByCriterion = useMemo(() => {
    return new Map(
      evidenceResults.map((result) => [result.criterionId, result])
    );
  }, [evidenceResults]);

  const satisfiedCount = criteria.filter(
    (item) => item.status === "SATISFIED"
  ).length;

  const gapCount = criteria.filter(
    (item) => item.status !== "SATISFIED"
  ).length;

  const reviewedCount = criteria.filter(
    (item) => item.verified
  ).length;

  const filteredCriteria = criteria.filter((item) => {
    if (filter === "SATISFIED") {
      return item.status === "SATISFIED";
    }

    if (filter === "GAP") {
      return item.status !== "SATISFIED";
    }

    return true;
  });

  const toggleExpanded = (id: string) => {
    setExpandedIds((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id]
    );
  };

  const getStatusIcon = (status: CriterionItem["status"]) => {
    if (status === "SATISFIED") {
      return <CheckCircle2 className="h-4 w-4 text-emerald-400" />;
    }

    if (status === "UNMET") {
      return <AlertCircle className="h-4 w-4 text-rose-400" />;
    }

    return <AlertTriangle className="h-4 w-4 text-amber-400" />;
  };

  const getStatusLabel = (status: CriterionItem["status"]) => {
    if (status === "SATISFIED") return "Satisfied (sample)";
    if (status === "UNMET") return "Requirement unmet";
    return "Evidence gap";
  };

  const getStatusStyle = (status: CriterionItem["status"]) => {
    if (status === "SATISFIED") {
      return "border-emerald-500/20 bg-emerald-500/10 text-emerald-300";
    }

    if (status === "UNMET") {
      return "border-rose-500/20 bg-rose-500/10 text-rose-300";
    }

    return "border-amber-500/20 bg-amber-500/10 text-amber-300";
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-cyan-400" />
            <h2 className="text-lg font-semibold text-white">
              Policy Criteria Audit
            </h2>
          </div>

          <p className="mt-1 text-xs text-slate-400">
            Review each requirement against the available clinical evidence.
          </p>
        </div>

        <span className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-[10px] text-slate-400">
          {criteria.length} criteria
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3">
          <p className="text-[10px] text-slate-500">Sample satisfied</p>
          <p className="mt-1 text-xl font-semibold text-emerald-400">
            {satisfiedCount}
          </p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3">
          <p className="text-[10px] text-slate-500">Needs attention</p>
          <p className="mt-1 text-xl font-semibold text-amber-400">
            {gapCount}
          </p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3">
          <p className="text-[10px] text-slate-500">Reviewed</p>
          <p className="mt-1 text-xl font-semibold text-cyan-400">
            {reviewedCount}/{criteria.length}
          </p>
        </div>
      </div>

      <div className="h-1.5 overflow-hidden rounded-full bg-slate-800">
        <div
          className="h-full rounded-full bg-cyan-500 transition-all"
          style={{
            width: `${
              criteria.length
                ? (reviewedCount / criteria.length) * 100
                : 0
            }%`,
          }}
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {(["ALL", "SATISFIED", "GAP"] as FilterType[]).map((item) => (
          <button
            key={item}
            onClick={() => setFilter(item)}
            className={`rounded-lg border px-3 py-1.5 text-[10px] font-semibold transition ${
              filter === item
                ? "border-cyan-500/40 bg-cyan-500/10 text-cyan-300"
                : "border-slate-800 bg-slate-900 text-slate-400 hover:border-slate-600"
            }`}
          >
            {item === "ALL"
              ? `All (${criteria.length})`
              : item === "SATISFIED"
                ? `Satisfied (${satisfiedCount})`
                : `Needs attention (${gapCount})`}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {filteredCriteria.map((criterion) => {
          const expanded = expandedIds.includes(criterion.id);
          const evidence = evidenceByCriterion.get(criterion.id);
          const matches = evidence?.matches ?? [];

          return (
            <div
              key={criterion.id}
              className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900/50"
            >
              <div className="p-4">
                <div className="flex items-start gap-3">
                  <div className="mt-0.5">
                    {getStatusIcon(criterion.status)}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                        {criterion.id}
                      </span>

                      <span
                        className={`rounded-md border px-2 py-0.5 text-[9px] font-medium ${getStatusStyle(
                          criterion.status
                        )}`}
                      >
                        {getStatusLabel(criterion.status)}
                      </span>
                    </div>

                    <p className="mt-2 text-sm font-medium leading-relaxed text-slate-200">
                      {criterion.rule}
                    </p>

                    {criterion.quote && (
                      <div className="mt-3 rounded-lg border border-slate-800 bg-slate-950/70 p-3">
                        <div className="mb-1 flex items-center gap-1.5 text-[9px] font-semibold uppercase tracking-wider text-slate-500">
                          <FileText className="h-3 w-3" />
                          Sample case citation · Page {criterion.page ?? "—"}
                        </div>

                        <p className="text-xs italic leading-relaxed text-slate-300">
                          "{criterion.quote}"
                        </p>

                        {criterion.page && (
                          <button
                            onClick={() =>
                              onSelectQuote(
                                criterion.quote!,
                                criterion.page!,
                                criterion.documentId
                              )
                            }
                            className="mt-2 inline-flex items-center gap-1.5 text-[10px] font-medium text-cyan-300 hover:text-cyan-200"
                          >
                            <Eye className="h-3 w-3" />
                            View citation
                          </button>
                        )}
                      </div>
                    )}

                    {!criterion.quote && (
                      <p className="mt-2 text-[10px] text-slate-500">
                        No source quotation is attached to this sample criterion.
                      </p>
                    )}
                  </div>

                  <button
                    onClick={() => toggleExpanded(criterion.id)}
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-800 hover:text-white"
                    aria-label={
                      expanded ? "Collapse criterion" : "Expand criterion"
                    }
                  >
                    {expanded ? (
                      <ChevronDown className="h-4 w-4" />
                    ) : (
                      <ChevronRight className="h-4 w-4" />
                    )}
                  </button>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-3">
                  <button
                    onClick={() => onToggleVerify(criterion.id)}
                    className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-[10px] font-medium transition ${
                      criterion.verified
                        ? "border-cyan-500/30 bg-cyan-500/10 text-cyan-300"
                        : "border-slate-700 bg-slate-900 text-slate-400 hover:border-slate-500"
                    }`}
                  >
                    <ShieldCheck className="h-3.5 w-3.5" />
                    {criterion.verified
                      ? "Clinician reviewed"
                      : "Mark clinician reviewed"}
                  </button>

                  <button
                    onClick={() => toggleExpanded(criterion.id)}
                    className="text-[10px] font-medium text-slate-400 hover:text-white"
                  >
                    {expanded ? "Hide details" : "View details"}
                  </button>
                </div>
              </div>

              {expanded && (
                <div className="space-y-3 border-t border-slate-800 bg-slate-950/40 p-4">
                  {criterion.action_needed && (
                    <div>
                      <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-amber-400">
                        Recommended follow-up
                      </p>
                      <p className="text-xs leading-relaxed text-slate-300">
                        {criterion.action_needed}
                      </p>
                    </div>
                  )}

                  <div>
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        Uploaded document search
                      </p>

                      <span className="text-[9px] text-slate-500">
                        {matches.length} potential match
                        {matches.length === 1 ? "" : "es"}
                      </span>
                    </div>

                    {!evidence && (
                      <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-3">
                        <p className="text-xs text-slate-400">
                          No local evidence search has been run for this criterion yet.
                        </p>
                      </div>
                    )}

                    {evidence && matches.length === 0 && (
                      <div className="rounded-lg border border-amber-500/20 bg-amber-500/5 p-3">
                        <div className="flex items-center gap-2">
                          <CircleHelp className="h-4 w-4 text-amber-400" />
                          <p className="text-xs font-medium text-amber-300">
                            No keyword matches found
                          </p>
                        </div>
                        <p className="mt-2 text-[10px] leading-relaxed text-slate-400">
                          This search did not find matching text. It does not
                          establish that the clinical evidence is absent.
                        </p>
                      </div>
                    )}

                    {matches.map((match, index) => (
                      <div
                        key={`${match.documentId}-${match.page}-${index}`}
                        className="mb-2 rounded-lg border border-slate-800 bg-slate-900/70 p-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="min-w-0 break-all text-xs font-medium text-slate-200">
                            {match.filename}
                          </p>
                          <span className="shrink-0 text-[9px] text-slate-500">
                            Page {match.page}
                          </span>
                        </div>

                        <p className="mt-2 text-xs leading-relaxed text-slate-400">
                          "{match.quote}"
                        </p>

                        {match.reviewFlags.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {match.reviewFlags.map((flag) => (
                              <span
                                key={flag}
                                className="rounded-md border border-amber-500/20 bg-amber-500/5 px-2 py-1 text-[9px] text-amber-300"
                              >
                                {flag}
                              </span>
                            ))}
                          </div>
                        )}

                        <button
                          onClick={() =>
                            onSelectQuote(
                              match.quote,
                              match.page,
                              match.documentId
                            )
                          }
                          className="mt-3 inline-flex items-center gap-1.5 text-[10px] font-semibold text-cyan-300 hover:text-cyan-200"
                        >
                          <Search className="h-3 w-3" />
                          Open exact document and page
                        </button>
                      </div>
                    ))}

                    {evidence && (
                      <p className="mt-2 text-[10px] leading-relaxed text-slate-500">
                        {evidence.disclaimer}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-3">
        <p className="text-[10px] leading-relaxed text-slate-500">
          Sample criterion statuses are not independently verified policy
          determinations. Keyword matches are candidate evidence only.
          Clinician review is a separate action and does not automatically
          establish that a requirement is satisfied.
        </p>
      </div>
    </div>
  );
}
