
"use client";

import React, { useEffect, useState } from "react";
import { AppealLetter } from "@/types/audit";
import { EvidenceSearchResult } from "@/lib/evidenceEngine";
import {
  FileText,
  Copy,
  Download,
  Printer,
  Pencil,
  Check,
  X,
  RefreshCw,
  ShieldAlert,
  BookOpen,
  ExternalLink,
} from "lucide-react";

interface AppealLetterViewProps {
  appeal: AppealLetter;
  onGenerateDraft?: () => string;
  evidenceResults?: EvidenceSearchResult[];
  onSelectQuote?: (quote: string, page: number, documentId?: string) => void;
}

export function AppealLetterView({
  appeal,
  onGenerateDraft,
  evidenceResults = [],
  onSelectQuote,
}: AppealLetterViewProps) {
  const [activeTab, setActiveTab] = useState<"letter" | "citations">("letter");
  const [body, setBody] = useState(appeal.body_markdown || "");
  const [editing, setEditing] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setBody(appeal.body_markdown || "");
    setEditing(false);
  }, [appeal]);

  const allMatches = evidenceResults.flatMap((result) =>
    result.matches.map((match) => ({
      ...match,
      criterion: result.criterion,
      reviewStatus: result.reviewStatus,
    }))
  );

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(body);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      alert("Unable to copy. Please select and copy the text manually.");
    }
  };

  const handleDownload = () => {
    const content = [
      `Date: ${appeal.date || "Not provided"}`,
      `To: ${appeal.recipient || "Not provided"}`,
      `Subject: ${appeal.subject || "Not provided"}`,
      "",
      body,
      "",
      "DRAFT ONLY — REQUIRES CLINICIAN REVIEW",
    ].join("\n");

    const blob = new Blob([content], {
      type: "text/plain;charset=utf-8",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "medauth-appeal-draft.txt";
    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);
  };

  const handlePrint = () => {
    const printWindow = window.open("", "_blank");

    if (!printWindow) {
      alert("Please allow pop-ups to print the appeal draft.");
      return;
    }

    const escapeHTML = (value: string) =>
      value.replace(/[&<>"']/g, (character) => {
        const entities: Record<string, string> = {
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#039;",
        };

        return entities[character];
      });

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>MedAuth Appeal Draft</title>
          <style>
            body {
              font-family: Arial, sans-serif;
              color: #111827;
              padding: 40px;
              line-height: 1.65;
              max-width: 850px;
              margin: auto;
            }
            h1 { font-size: 22px; }
            .meta { margin-bottom: 24px; }
            .warning {
              border: 1px solid #d97706;
              background: #fffbeb;
              padding: 12px;
              margin-top: 24px;
              font-weight: bold;
            }
            pre {
              white-space: pre-wrap;
              overflow-wrap: anywhere;
              font-family: Arial, sans-serif;
            }
            @media print {
              body { padding: 0; }
            }
          </style>
        </head>
        <body>
          <h1>Prior Authorization Appeal — Draft</h1>
          <div class="meta">
            <p><strong>Date:</strong> ${escapeHTML(appeal.date || "Not provided")}</p>
            <p><strong>To:</strong> ${escapeHTML(appeal.recipient || "Not provided")}</p>
            <p><strong>Subject:</strong> ${escapeHTML(appeal.subject || "Not provided")}</p>
          </div>
          <hr />
          <pre>${escapeHTML(body)}</pre>
          <div class="warning">
            DRAFT ONLY — REQUIRES CLINICIAN REVIEW BEFORE SUBMISSION.
          </div>
          <script>
            window.onload = () => {
              window.print();
            };
          </script>
        </body>
      </html>
    `);

    printWindow.document.close();
  };

  const handleRegenerate = () => {
    if (!onGenerateDraft) return;

    const newDraft = onGenerateDraft();
    setBody(newDraft);
    setEditing(false);
  };

  return (
    <div className="flex h-full flex-col text-slate-200">
      <div className="mb-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-950/70 p-1">
          <button
            type="button"
            onClick={() => setActiveTab("letter")}
            className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-bold transition ${
              activeTab === "letter"
                ? "bg-indigo-600 text-white shadow"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <FileText className="h-3.5 w-3.5" />
            Letter
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("citations")}
            className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-bold transition ${
              activeTab === "citations"
                ? "bg-indigo-600 text-white shadow"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <BookOpen className="h-3.5 w-3.5" />
            Citations
            <span className="rounded-full bg-slate-700 px-1.5 py-0.5 text-[9px]">
              {allMatches.length}
            </span>
          </button>
        </div>

        <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-[9px] font-black uppercase tracking-wider text-amber-300">
          Draft only
        </span>
      </div>

      {activeTab === "letter" && (
        <>
          <div className="mb-4 rounded-xl border border-slate-700 bg-slate-950/60 p-3">
            <div className="space-y-2 text-xs">
              <p>
                <span className="font-bold text-slate-500">Date:</span>{" "}
                <span className="text-slate-200">
                  {appeal.date || "Not provided"}
                </span>
              </p>

              <p>
                <span className="font-bold text-slate-500">To:</span>{" "}
                <span className="text-slate-200">
                  {appeal.recipient || "Not provided"}
                </span>
              </p>

              <p>
                <span className="font-bold text-slate-500">Subject:</span>{" "}
                <span className="text-slate-200">
                  {appeal.subject || "Not provided"}
                </span>
              </p>
            </div>
          </div>

          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Appeal content
            </span>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setEditing(!editing)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-2 text-[10px] font-bold text-slate-300 hover:bg-slate-700"
              >
                {editing ? (
                  <>
                    <Check className="h-3 w-3" />
                    Done editing
                  </>
                ) : (
                  <>
                    <Pencil className="h-3 w-3" />
                    Edit
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-2 text-[10px] font-bold text-slate-300 hover:bg-slate-700"
              >
                {copied ? (
                  <Check className="h-3 w-3 text-emerald-400" />
                ) : (
                  <Copy className="h-3 w-3" />
                )}
                {copied ? "Copied" : "Copy"}
              </button>

              <button
                type="button"
                onClick={handleDownload}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-2 text-[10px] font-bold text-slate-300 hover:bg-slate-700"
              >
                <Download className="h-3 w-3" />
                Download
              </button>

              <button
                type="button"
                onClick={handlePrint}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-2 text-[10px] font-bold text-slate-300 hover:bg-slate-700"
              >
                <Printer className="h-3 w-3" />
                Print
              </button>
            </div>
          </div>

          {editing ? (
            <textarea
              value={body}
              onChange={(event) => setBody(event.target.value)}
              className="min-h-[480px] w-full flex-1 resize-y rounded-xl border border-indigo-500/50 bg-slate-950 p-4 text-xs leading-6 text-slate-200 outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          ) : (
            <pre className="min-h-[480px] flex-1 whitespace-pre-wrap break-words rounded-xl border border-slate-700/70 bg-slate-950/60 p-4 font-sans text-xs leading-6 text-slate-300">
              {body}
            </pre>
          )}

          <div className="mt-4 rounded-xl border border-amber-600/30 bg-amber-950/20 p-3">
            <div className="flex items-start gap-2">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />

              <p className="text-[10px] leading-relaxed text-amber-200">
                This is an editable demonstration draft. Clinical facts,
                policy requirements, source references, and patient details
                must be checked by an authorized clinician. Editing or
                exporting this document does not constitute approval or
                submission.
              </p>
            </div>
          </div>

          {onGenerateDraft && (
            <button
              type="button"
              onClick={handleRegenerate}
              className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-indigo-500/40 bg-indigo-500/10 px-4 py-3 text-xs font-bold text-indigo-300 hover:bg-indigo-500/20"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Regenerate Draft
            </button>
          )}
        </>
      )}

      {activeTab === "citations" && (
        <div className="flex-1 space-y-3">
          <div className="rounded-xl border border-cyan-700/30 bg-cyan-950/20 p-3">
            <div className="flex items-start gap-2">
              <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />

              <p className="text-[10px] leading-relaxed text-cyan-200">
                These are candidate evidence matches found through local
                keyword search. They are not verified citations and should
                not be treated as proof that a policy requirement is met.
              </p>
            </div>
          </div>

          {allMatches.length === 0 ? (
            <div className="flex min-h-[260px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-700 bg-slate-950/40 p-6 text-center">
              <BookOpen className="mb-3 h-8 w-8 text-slate-600" />

              <h4 className="text-sm font-bold text-slate-300">
                No evidence candidates yet
              </h4>

              <p className="mt-2 max-w-xs text-xs leading-relaxed text-slate-500">
                Upload a PDF with extractable text and run Local Evidence
                Search. Candidate matches will appear here for review.
              </p>
            </div>
          ) : (
            allMatches.map((match, index) => (
              <div
                key={`${match.documentId}-${match.page}-${index}`}
                className="rounded-xl border border-slate-700 bg-slate-950/60 p-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-white">
                      {match.filename}
                    </p>

                    <p className="mt-1 text-[10px] text-slate-500">
                      Page {match.page} · {match.category}
                    </p>
                  </div>

                  <span className="shrink-0 rounded-lg border border-cyan-700/40 bg-cyan-950/40 px-2 py-1 text-[9px] font-bold text-cyan-300">
                    Candidate
                  </span>
                </div>

                <p className="mt-3 text-[10px] font-bold text-indigo-300">
                  {match.criterion}
                </p>

                <blockquote className="mt-2 border-l-2 border-cyan-500/60 pl-3 text-xs leading-relaxed text-slate-300">
                  "{match.quote}"
                </blockquote>

                {match.qualitySignals.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {match.qualitySignals.map((signal, signalIndex) => (
                      <span
                        key={signalIndex}
                        className="rounded-md bg-slate-800 px-2 py-1 text-[9px] text-slate-400"
                      >
                        {signal}
                      </span>
                    ))}
                  </div>
                )}

                {match.reviewFlags.length > 0 && (
                  <div className="mt-2 space-y-1">
                    {match.reviewFlags.map((flag, flagIndex) => (
                      <p
                        key={flagIndex}
                        className="flex items-start gap-1.5 text-[10px] text-amber-300"
                      >
                        <ShieldAlert className="mt-0.5 h-3 w-3 shrink-0" />
                        {flag}
                      </p>
                    ))}
                  </div>
                )}

                {onSelectQuote && (
                  <button
                    type="button"
                    onClick={() =>
                      onSelectQuote(
                        match.quote,
                        match.page,
                        match.documentId
                      )
                    }
                    className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-indigo-500/40 bg-indigo-500/10 px-3 py-2 text-[10px] font-bold text-indigo-300 hover:bg-indigo-500/20"
                  >
                    Open source page
                    <ExternalLink className="h-3 w-3" />
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
