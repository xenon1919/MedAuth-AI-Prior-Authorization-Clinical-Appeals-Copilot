
"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  AlertTriangle,
  ExternalLink,
  CheckSquare,
  Square,
  ClipboardCheck,
  ChevronDown,
  ChevronUp,
  FileWarning,
  ShieldCheck,
} from "lucide-react";
import { CriterionItem } from "@/types/audit";

interface CriteriaChecklistProps {
  criteria: CriterionItem[];
  onSelectQuote: (quote: string, page: number) => void;
  onToggleVerify: (id: string) => void;
}

export const CriteriaChecklist: React.FC<CriteriaChecklistProps> = ({
  criteria,
  onSelectQuote,
  onToggleVerify,
}) => {
  const [filter, setFilter] = useState<"ALL" | "SATISFIED" | "GAP">("ALL");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const totalCount = criteria.length;
  const reviewedCount = criteria.filter((item) => item.verified).length;

  const reviewPercentage =
    totalCount > 0 ? Math.round((reviewedCount / totalCount) * 100) : 0;

  const satisfiedCount = criteria.filter(
    (item) => item.status === "SATISFIED"
  ).length;

  const gapCount = criteria.filter(
    (item) => item.status === "GAP_DETECTED"
  ).length;

  const pendingCount = totalCount - satisfiedCount - gapCount;

  const filteredCriteria = criteria.filter((item) => {
    if (filter === "SATISFIED") return item.status === "SATISFIED";
    if (filter === "GAP") return item.status === "GAP_DETECTED";
    return true;
  });

  const getStatusBadge = (status: CriterionItem["status"]) => {
    switch (status) {
      case "SATISFIED":
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-950/80 px-2 py-0.5 text-[10px] font-bold text-emerald-300 border border-emerald-500/40">
            <CheckCircle2 className="h-3 w-3" />
            Requirement Satisfied
          </span>
        );

      case "GAP_DETECTED":
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-950/80 px-2 py-0.5 text-[10px] font-bold text-amber-300 border border-amber-500/40">
            <AlertTriangle className="h-3 w-3" />
            Documentation Gap
          </span>
        );

      default:
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-800 px-2 py-0.5 text-[10px] font-bold text-slate-300 border border-slate-700">
            Pending Assessment
          </span>
        );
    }
  };

  return (
    <div className="flex h-full min-h-0 flex-col rounded-xl border border-slate-800/80 bg-[#0B1323]/90 p-3 shadow-xl overflow-hidden text-slate-200">

      {/* Header */}
      <div className="mb-3 shrink-0">

        <div className="flex items-start justify-between gap-2">

          <div>
            <h2 className="text-sm font-bold text-white tracking-tight flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-cyan-400" />
              Policy Criteria Audit
            </h2>

            <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
              Evidence-based review of documented requirements against
              the selected payer policy.
            </p>
          </div>

          <span className="shrink-0 text-[11px] font-bold text-cyan-300 bg-cyan-950/80 px-2 py-1 rounded-md border border-cyan-700/50 font-mono">
            {satisfiedCount}/{totalCount}
          </span>

        </div>

        {/* Filter Tabs */}
        <div className="mt-3 flex flex-wrap items-center gap-1.5">

          <button
            type="button"
            onClick={() => setFilter("ALL")}
            className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
              filter === "ALL"
                ? "bg-indigo-600 text-white"
                : "bg-slate-800 text-slate-400 hover:text-white border border-slate-800"
            }`}
          >
            All ({totalCount})
          </button>

          <button
            type="button"
            onClick={() => setFilter("SATISFIED")}
            className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
              filter === "SATISFIED"
                ? "bg-emerald-600 text-white"
                : "bg-emerald-950/30 text-emerald-400 hover:bg-emerald-950/60 border border-emerald-800/40"
            }`}
          >
            Satisfied ({satisfiedCount})
          </button>

          <button
            type="button"
            onClick={() => setFilter("GAP")}
            className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
              filter === "GAP"
                ? "bg-amber-600 text-white"
                : "bg-amber-950/30 text-amber-400 hover:bg-amber-950/60 border border-amber-800/40"
            }`}
          >
            Gaps ({gapCount})
          </button>

        </div>
      </div>

      {/* Human Review Progress */}
      <div className="mb-3 shrink-0 rounded-xl border border-indigo-900/50 bg-gradient-to-r from-indigo-950/60 via-slate-900/60 to-cyan-950/50 p-3">

        <div className="mb-2 flex items-center justify-between gap-2">

          <div className="flex items-center gap-1.5">
            <ClipboardCheck className="h-3.5 w-3.5 text-cyan-400" />

            <span className="text-xs font-bold text-slate-200">
              Clinician Review
            </span>
          </div>

          <span className="text-[11px] font-bold text-cyan-300 font-mono">
            {reviewedCount}/{totalCount} ({reviewPercentage}%)
          </span>

        </div>

        <div
          className="h-2 w-full overflow-hidden rounded-full bg-slate-800"
          role="progressbar"
          aria-label="Clinician review progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={reviewPercentage}
        >
          <div
            className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-cyan-400 to-emerald-400 transition-all duration-300"
            style={{ width: `${reviewPercentage}%` }}
          />
        </div>

        <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-slate-400">
          <span>{satisfiedCount} satisfied</span>
          <span>{gapCount} gaps</span>
          <span>{pendingCount} pending</span>
        </div>

      </div>

      {/* Criteria List */}
      <div className="flex-1 min-h-0 space-y-2.5 overflow-y-auto pr-1">

        {/* Empty Dataset */}
        {totalCount === 0 && (
          <div className="flex min-h-[220px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-700 bg-slate-900/50 p-5 text-center">

            <FileWarning className="mb-3 h-8 w-8 text-slate-500" />

            <p className="text-sm font-semibold text-white">
              No criteria available
            </p>

            <p className="mt-2 max-w-xs text-xs leading-relaxed text-slate-400">
              Criteria will appear here when a policy audit has
              been generated.
            </p>

          </div>
        )}

        {/* Empty Filter Result */}
        {totalCount > 0 && filteredCriteria.length === 0 && (
          <div className="flex min-h-[180px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-700 bg-slate-900/50 p-5 text-center">

            <CheckCircle2 className="mb-3 h-7 w-7 text-emerald-400" />

            <p className="text-sm font-semibold text-white">
              No criteria in this category
            </p>

            <p className="mt-2 text-xs text-slate-400">
              Try switching to the All filter.
            </p>

            <button
              type="button"
              onClick={() => setFilter("ALL")}
              className="mt-3 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:bg-slate-700"
            >
              Show all criteria
            </button>

          </div>
        )}

        {/* Individual Criteria */}
        {filteredCriteria.map((item, index) => {
          const isSatisfied = item.status === "SATISFIED";
          const isGap = item.status === "GAP_DETECTED";
          const isExpanded = expandedId === item.id;

          const hasEvidence =
            Boolean(item.quote?.trim()) &&
            typeof item.page === "number" &&
            Number.isFinite(item.page) &&
            item.page >= 1;

          return (
            <div
              key={item.id}
              className={`rounded-xl border transition-all duration-150 overflow-hidden ${
                isSatisfied
                  ? "border-l-4 border-l-emerald-400 border-slate-800/90 bg-[#0E1729]/95"
                  : isGap
                  ? "border-l-4 border-l-amber-400 border-slate-800/90 bg-[#0E1729]/95"
                  : "border-l-4 border-l-slate-500 border-slate-800/90 bg-[#0E1729]/95"
              } ${item.verified ? "ring-1 ring-cyan-500/40" : ""}`}
            >

              <div className="p-3">

                {/* Criterion Heading */}
                <div className="flex items-start gap-2.5">

                  <button
                    type="button"
                    onClick={() => onToggleVerify(item.id)}
                    className="mt-0.5 shrink-0 text-slate-500 hover:text-cyan-400 transition"
                    title={
                      item.verified
                        ? "Undo clinician review"
                        : "Mark as reviewed"
                    }
                    aria-label={
                      item.verified
                        ? `Unmark ${item.rule} as reviewed`
                        : `Mark ${item.rule} as reviewed`
                    }
                  >
                    {item.verified ? (
                      <CheckSquare className="h-4 w-4 text-cyan-400" />
                    ) : (
                      <Square className="h-4 w-4 text-slate-600 hover:text-slate-400" />
                    )}
                  </button>

                  <div className="min-w-0 flex-1">

                    <div className="mb-1.5 flex flex-wrap items-center gap-1.5">

                      <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider font-mono">
                        Criterion {index + 1}
                      </span>

                      {getStatusBadge(item.status)}

                    </div>

                    <p className="text-xs font-bold text-white leading-snug break-words">
                      {item.rule}
                    </p>

                    {item.verified && (
                      <p className="mt-1 text-[10px] text-cyan-400">
                        Marked as reviewed
                      </p>
                    )}

                  </div>

                </div>

                {/* Evidence Citation */}
                {hasEvidence && (
                  <div className="mt-3 rounded-lg bg-slate-950/70 p-2.5 border border-slate-800/90">

                    <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">

                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-cyan-300 bg-cyan-950/80 px-1.5 py-0.5 rounded border border-cyan-800/50 font-mono">
                        Evidence • Page {item.page}
                      </span>

                      <button
                        type="button"
                        onClick={() =>
                          onSelectQuote(item.quote!, item.page!)
                        }
                        className="inline-flex items-center gap-1 text-[10px] font-bold text-indigo-400 hover:text-cyan-300 hover:underline"
                      >
                        View in document
                        <ExternalLink className="h-2.5 w-2.5" />
                      </button>

                    </div>

                    <p className="break-words text-[11px] leading-relaxed italic text-slate-300 border-l-2 border-cyan-500 pl-2">
                      &ldquo;{item.quote}&rdquo;
                    </p>

                  </div>
                )}

                {/* Missing Evidence */}
                {!hasEvidence && (
                  <div className="mt-3 rounded-lg border border-slate-700/80 bg-slate-950/60 p-2.5">

                    <div className="flex items-start gap-2">

                      <FileWarning className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />

                      <div>
                        <p className="text-[11px] font-semibold text-slate-300">
                          No linked page citation available
                        </p>

                        <p className="mt-1 text-[10px] leading-relaxed text-slate-500">
                          A supporting source page or evidence excerpt
                          has not been linked to this criterion.
                        </p>
                      </div>

                    </div>

                  </div>
                )}

                {/* Documentation Gap */}
                {isGap && item.action_needed && (
                  <div className="mt-3 rounded-lg bg-gradient-to-r from-amber-950/60 to-orange-950/50 p-2.5 text-[11px] text-amber-200 border border-amber-600/40">

                    <div className="mb-1 flex items-center gap-1.5 font-bold text-amber-300">
                      <AlertTriangle className="h-3.5 w-3.5 text-amber-400" />
                      Additional Documentation Needed
                    </div>

                    <p className="break-words text-amber-100/90 pl-5 leading-relaxed">
                      {item.action_needed}
                    </p>

                  </div>
                )}

                {/* Expandable Details */}
                <div className="mt-3 pt-2 border-t border-slate-800/60 flex items-center justify-between gap-2">

                  <button
                    type="button"
                    onClick={() =>
                      setExpandedId(isExpanded ? null : item.id)
                    }
                    className="inline-flex items-center gap-1 font-semibold text-[10px] text-slate-400 hover:text-white"
                    aria-expanded={isExpanded}
                  >
                    {isExpanded ? (
                      <>
                        <ChevronUp className="h-3 w-3" />
                        Hide criterion details
                      </>
                    ) : (
                      <>
                        <ChevronDown className="h-3 w-3" />
                        View criterion details
                      </>
                    )}
                  </button>

                  <span className="text-[9px] text-slate-500">
                    Human review required
                  </span>

                </div>

                {isExpanded && (
                  <div className="mt-2 space-y-2 rounded-lg bg-slate-950 p-3 border border-slate-800">

                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        Criterion
                      </p>

                      <p className="mt-1 break-words text-xs text-slate-200">
                        {item.rule}
                      </p>
                    </div>

                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        Assessment Status
                      </p>

                      <p className={`mt-1 text-xs font-semibold ${
                        isSatisfied
                          ? "text-emerald-400"
                          : isGap
                          ? "text-amber-400"
                          : "text-slate-300"
                      }`}>
                        {isSatisfied
                          ? "Requirement marked as satisfied"
                          : isGap
                          ? "Documentation gap flagged"
                          : "Pending assessment"}
                      </p>
                    </div>

                    {item.action_needed && (
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                          Recommended Follow-up
                        </p>

                        <p className="mt-1 break-words text-xs leading-relaxed text-slate-300">
                          {item.action_needed}
                        </p>
                      </div>
                    )}

                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        Evidence Linkage
                      </p>

                      <p className="mt-1 text-xs text-slate-300">
                        {hasEvidence
                          ? `A text excerpt is linked to page ${item.page}. Inspect the source document to verify context.`
                          : "No page-level citation is linked. Source documentation should be reviewed."}
                      </p>
                    </div>

                    <p className="border-t border-slate-800 pt-2 text-[10px] leading-relaxed text-slate-500">
                      This status reflects the available audit data.
                      It is not a clinical determination or a guarantee
                      of insurer approval. Verify findings against
                      the original records and applicable policy.
                    </p>

                  </div>
                )}

              </div>
            </div>
          );
        })}

      </div>

      {/* Footer Safety Notice */}
      {totalCount > 0 && (
        <div className="mt-3 shrink-0 rounded-lg border border-slate-800 bg-slate-950/50 px-3 py-2">

          <p className="text-[10px] leading-relaxed text-slate-500">
            <ShieldCheck className="mr-1 inline h-3 w-3 text-cyan-500" />
            Automated findings are decision-support only. Confirm
            criteria, citations and clinical documentation before
            submission.
          </p>

        </div>
      )}

    </div>
  );
};
