
"use client";

import React, { useEffect, useState } from "react";
import {
  Copy,
  Check,
  Download,
  FileText,
  Pencil,
  Eye,
  Printer,
  ShieldCheck,
  Stamp,
  Table,
  AlertTriangle,
  RotateCcw,
} from "lucide-react";
import { AppealLetter } from "@/types/audit";

interface AppealLetterViewProps {
  appeal: AppealLetter;
  onGenerateDraft?: () => string;
}

export const AppealLetterView: React.FC<AppealLetterViewProps> = ({
  appeal,
  onGenerateDraft,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<"LETTER" | "CITATIONS">(
    "LETTER"
  );
  const [copied, setCopied] = useState(false);
  const [editing, setEditing] = useState(false);
  const [body, setBody] = useState(appeal.body_markdown);
  const [copyError, setCopyError] = useState<string | null>(null);
  const [generateError, setGenerateError] = useState<string | null>(null);

  const isDirty = body !== appeal.body_markdown;

  useEffect(() => {
    setBody(appeal.body_markdown);
    setEditing(false);
    setCopied(false);
    setCopyError(null);
    setGenerateError(null);
  }, [appeal.body_markdown, appeal.date, appeal.subject, appeal.recipient]);

  useEffect(() => {
    if (!copied) return;

    const timer = setTimeout(() => setCopied(false), 2000);

    return () => clearTimeout(timer);
  }, [copied]);

  const buildLetter = () => {
    return [
      `DATE: ${appeal.date}`,
      `TO: ${appeal.recipient}`,
      `SUBJECT: ${appeal.subject}`,
      "",
      body,
      "",
      "Physician signature and credentials: To be completed and verified by the treating clinician.",
    ].join("\n");
  };

  const handleCopy = async () => {
    setCopyError(null);

    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error("Clipboard unavailable");
      }

      await navigator.clipboard.writeText(buildLetter());
      setCopied(true);
    } catch {
      setCopyError(
        "Clipboard access failed. Select and copy the letter manually."
      );
      setCopied(false);
    }
  };

  const handleDownload = () => {
    try {
      const letter = buildLetter();

      const blob = new Blob([letter], {
        type: "text/plain;charset=utf-8",
      });

      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");

      const safeDate = appeal.date.replace(/[^a-zA-Z0-9-_]/g, "");

      link.href = url;
      link.download = `MedAuth_Appeal_${safeDate || "draft"}.txt`;

      document.body.appendChild(link);
      link.click();
      link.remove();

      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      alert("Unable to export the letter. Please try again.");
    }
  };

  const handlePrint = () => {
    setActiveSubTab("LETTER");
    setEditing(false);

    requestAnimationFrame(() => {
      window.print();
    });
  };

  const handleGenerate = () => {
    if (!onGenerateDraft) {
      setGenerateError("Draft generation is not connected.");
      return;
    }

    try {
      const generated = onGenerateDraft();

      if (typeof generated !== "string" || !generated.trim()) {
        setGenerateError(
          "Draft generation returned empty content. Your current draft has been preserved."
        );
        return;
      }

      setBody(generated);
      setEditing(true);
      setGenerateError(null);
      setCopyError(null);
    } catch {
      setGenerateError(
        "Unable to generate the draft. Your current letter has been preserved."
      );
    }
  };

  const handleReset = () => {
    if (!isDirty) return;

    const confirmed = window.confirm(
      "Discard your edits and restore the original appeal draft?"
    );

    if (!confirmed) return;

    setBody(appeal.body_markdown);
    setEditing(false);
    setGenerateError(null);
    setCopyError(null);
  };

  return (
    <div className="flex h-full min-h-0 flex-col rounded-xl border border-slate-800/80 bg-[#0B1323]/90 p-3 shadow-xl overflow-hidden text-slate-200">

      {/* Print Styles */}
      <style>{`
        @media print {
          body * {
            visibility: hidden !important;
          }

          #medauth-appeal-print-area,
          #medauth-appeal-print-area * {
            visibility: visible !important;
          }

          #medauth-appeal-print-area {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            background: white !important;
            color: black !important;
            padding: 24px !important;
            margin: 0 !important;
            border: none !important;
            box-shadow: none !important;
            font-family: Arial, sans-serif !important;
            font-size: 12pt !important;
          }

          #medauth-appeal-print-area * {
            color: black !important;
            background: transparent !important;
            border-color: #cccccc !important;
            box-shadow: none !important;
          }

          #medauth-appeal-print-area textarea {
            display: none !important;
          }

          @page {
            margin: 0.7in;
          }
        }
      `}</style>

      {/* Header Toolbar */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3 shrink-0">

        <div>
          <div className="flex items-center gap-1.5 flex-wrap">

            <h2 className="text-sm font-bold text-white tracking-tight">
              Appeal Letter Draft
            </h2>

            {isDirty && (
              <span className="rounded-full bg-amber-950/80 px-2 py-0.5 text-[10px] font-bold text-amber-300 border border-amber-500/40">
                UNSAVED EDITS
              </span>
            )}

          </div>

          <p className="text-[11px] text-slate-400">
            Review, edit and export the generated appeal draft.
          </p>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center gap-1.5">

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs font-semibold text-slate-200 hover:bg-slate-800 transition"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-emerald-400" />
            ) : (
              <Copy className="h-3.5 w-3.5 text-slate-400" />
            )}
            {copied ? "Copied" : "Copy"}
          </button>

          <button
            type="button"
            onClick={() => setEditing(!editing)}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs font-semibold text-slate-200 hover:bg-slate-800 transition"
          >
            {editing ? (
              <Eye className="h-3.5 w-3.5 text-cyan-400" />
            ) : (
              <Pencil className="h-3.5 w-3.5 text-cyan-400" />
            )}
            {editing ? "Preview" : "Edit"}
          </button>

          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1 text-xs font-bold text-white hover:bg-indigo-500 transition"
          >
            <Download className="h-3.5 w-3.5" />
            Export
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs font-semibold text-slate-300 hover:bg-slate-800 transition"
            title="Print appeal letter"
          >
            <Printer className="h-3.5 w-3.5" />
            Print
          </button>

        </div>
      </div>

      {/* Error / Feedback Messages */}
      {(copyError || generateError) && (
        <div className="mb-3 shrink-0 rounded-lg border border-amber-600/40 bg-amber-950/30 p-2.5">

          <div className="flex items-start gap-2">

            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400 mt-0.5" />

            <div className="space-y-1">

              {copyError && (
                <p className="text-[11px] text-amber-200">
                  {copyError}
                </p>
              )}

              {generateError && (
                <p className="text-[11px] text-amber-200">
                  {generateError}
                </p>
              )}

            </div>
          </div>
        </div>
      )}

      {/* Sub Tabs */}
      <div className="mb-3 flex items-center gap-1 rounded-lg bg-[#070D18] p-0.5 text-xs font-semibold border border-slate-800 shrink-0">

        <button
          type="button"
          onClick={() => setActiveSubTab("LETTER")}
          className={`flex-1 flex items-center justify-center gap-1.5 rounded-md py-1.5 transition ${
            activeSubTab === "LETTER"
              ? "bg-indigo-600 text-white"
              : "text-slate-400 hover:text-white"
          }`}
        >
          <FileText className="h-3.5 w-3.5" />
          Formal Appeal Letter
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab("CITATIONS")}
          className={`flex-1 flex items-center justify-center gap-1.5 rounded-md py-1.5 transition ${
            activeSubTab === "CITATIONS"
              ? "bg-indigo-600 text-white"
              : "text-slate-400 hover:text-white"
          }`}
        >
          <Table className="h-3.5 w-3.5" />
          Citations
        </button>

      </div>

      {/* Letter Canvas */}
      <div className="flex-1 min-h-0 overflow-y-auto rounded-xl border border-slate-800 bg-[#080E1C] p-4 shadow-inner font-sans text-slate-200">

        {activeSubTab === "LETTER" ? (

          <div id="medauth-appeal-print-area">

            {/* Letter Header */}
            <div className="border-b-2 border-indigo-500/40 pb-4 mb-4">

              <div className="flex flex-wrap items-start justify-between gap-3">

                <div>

                  <h3 className="text-sm font-black uppercase tracking-wider text-white">
                    Medical Appeal
                  </h3>

                  <p className="text-[11px] text-cyan-300 font-medium">
                    Clinical Authorization Review
                  </p>

                  <p className="mt-1 text-[10px] text-slate-400">
                    Template header — verify provider and facility details before submission.
                  </p>

                </div>

                <div className="text-right">

                  <span className="inline-block rounded border border-rose-500/40 bg-rose-950/80 px-2 py-0.5 text-[10px] font-bold text-rose-300">
                    APPEAL DRAFT
                  </span>

                  <p className="text-[10px] text-slate-400 mt-1">
                    Date: {appeal.date}
                  </p>

                </div>

              </div>
            </div>

            {/* Recipient & Subject */}
            <div className="mb-4 text-xs bg-slate-900/90 p-3 rounded-lg border border-slate-800 space-y-1">

              <div>
                <strong className="text-cyan-400 font-semibold">
                  TO:
                </strong>{" "}
                {appeal.recipient}
              </div>

              <div>
                <strong className="text-cyan-400 font-semibold">
                  SUBJECT:
                </strong>{" "}
                {appeal.subject}
              </div>

            </div>

            {/* Body */}
            {editing ? (
              <textarea
                value={body}
                onChange={(e) => {
                  setBody(e.target.value);
                  setCopied(false);
                  setCopyError(null);
                }}
                className="min-h-[420px] w-full resize-y rounded-lg border border-indigo-500/50 bg-slate-950 p-4 font-mono text-xs text-slate-100 leading-relaxed outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-900/50"
                placeholder="Write or edit appeal letter..."
                aria-label="Editable appeal letter draft"
              />
            ) : (
              <div className="whitespace-pre-wrap break-words font-sans text-xs text-slate-200 leading-relaxed">
                {body || "The appeal draft is empty. Generate or enter the appeal content."}
              </div>
            )}

            {/* Sign-off Placeholder */}
            <div className="mt-8 pt-4 border-t border-slate-800">

              <div className="flex flex-wrap items-start justify-between gap-3">

                <div>

                  <p className="text-xs font-semibold text-slate-400">
                    Respectfully submitted,
                  </p>

                  <p className="mt-2 text-xs font-bold text-white">
                    Treating Physician
                  </p>

                  <p className="text-[10px] text-slate-400">
                    Name, credentials, signature and provider details
                    to be completed by the clinician.
                  </p>

                </div>

                <div className="flex items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-950/40 p-2 text-amber-300 text-[10px] font-semibold">

                  <Stamp className="h-5 w-5 shrink-0" />

                  <span>
                    Signature Required
                  </span>

                </div>

              </div>

            </div>

          </div>

        ) : (

          /* Citations Tab */
          <div className="space-y-3 text-xs">

            <h4 className="font-bold text-white">
              Evidence & Citation Review
            </h4>

            <p className="text-[11px] leading-relaxed text-slate-400">
              Citation details should be validated against the original
              clinical records and the applicable payer policy.
            </p>

            <div className="rounded-lg border border-slate-800 bg-slate-900/50 p-4">

              <div className="flex items-start gap-2">

                <ShieldCheck className="h-4 w-4 text-cyan-400 shrink-0 mt-0.5" />

                <div>

                  <p className="text-xs font-semibold text-slate-200">
                    Citation data integration
                  </p>

                  <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
                    The current AppealLetter data model does not expose
                    citation records directly to this component. Evidence
                    citations must be connected to the audit results
                    before a case-specific citation table can be generated.
                  </p>

                </div>

              </div>

            </div>

            <div className="rounded-lg border border-slate-800 bg-slate-950/50 p-3">

              <p className="text-[11px] font-semibold text-slate-300">
                Before submission
              </p>

              <ul className="mt-2 list-disc pl-4 space-y-1 text-[10px] text-slate-400">

                <li>Verify every clinical assertion.</li>

                <li>Confirm citations and source page references.</li>

                <li>Verify the current payer policy.</li>

                <li>Complete provider information and signature.</li>

              </ul>

            </div>

          </div>

        )}

      </div>

      {/* Footer Controls */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 shrink-0">

        <div className="flex flex-wrap items-center gap-2">

          {onGenerateDraft && (
            <button
              type="button"
              onClick={handleGenerate}
              className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-500/40 bg-indigo-950/40 px-3 py-1.5 text-xs font-semibold text-indigo-300 hover:bg-indigo-950/70 transition"
            >
              <FileText className="h-3.5 w-3.5" />
              Regenerate Draft
            </button>
          )}

          {isDirty && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-400 hover:text-white hover:bg-slate-800 transition"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Draft
            </button>
          )}

        </div>

        {isDirty && (
          <span className="text-[10px] text-amber-400">
            Edited draft
          </span>
        )}

      </div>

      {/* Safety Notice */}
      <div className="mt-3 flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-900/60 p-2 text-[10px] text-slate-400 shrink-0">

        <ShieldCheck className="h-4 w-4 text-cyan-400 shrink-0" />

        <span>
          Draft only. Verify patient details, clinical claims,
          citations and provider identity before submission.
        </span>

      </div>

    </div>
  );
};
