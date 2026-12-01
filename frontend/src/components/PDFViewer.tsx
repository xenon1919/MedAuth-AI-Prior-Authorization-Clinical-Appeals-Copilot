"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  FileText,
  FileImage,
  ChevronLeft,
  ChevronRight,
  Search,
  AlertTriangle,
  Eye,
  FileWarning,
  ExternalLink,
  ZoomIn,
  ZoomOut,
  MapPin,
} from "lucide-react";
import type { UploadedPDF } from "./IntakeDropzone";

interface PDFViewerProps {
  activeQuote: string | null;
  activePage: number | null;
  uploadedPDFs: UploadedPDF[];
  selectedPDFId: string | null;
  onSelectPDF: (id: string | null) => void;
  insurerName?: string;
  policyId?: string;
  procedureName?: string;
}

export function PDFViewer({
  activeQuote,
  activePage,
  uploadedPDFs,
  selectedPDFId,
  onSelectPDF,
  insurerName = "Aetna",
  policyId = "CPB #0016",
  procedureName = "Lumbar Spinal Fusion",
}: PDFViewerProps) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<"PREVIEW" | "TEXT">("PREVIEW");
  const [demoDocTab, setDemoDocTab] = useState<
    "denial" | "clinical" | "mri" | "policy"
  >("denial");
  const [zoom, setZoom] = useState(100);

  const selectedDocument = useMemo(
    () => uploadedPDFs.find((doc) => doc.id === selectedPDFId) ?? null,
    [uploadedPDFs, selectedPDFId]
  );

  const currentPage = Math.max(1, activePage ?? 1);
  const [localPage, setLocalPage] = useState(1);

  useEffect(() => {
    if (!selectedDocument?.file) {
      setPreviewUrl(null);
      return;
    }

    const url = URL.createObjectURL(selectedDocument.file);
    setPreviewUrl(url);

    return () => URL.revokeObjectURL(url);
  }, [selectedDocument]);

  useEffect(() => {
    if (activeQuote && selectedDocument) {
      setViewMode("TEXT");
    }
  }, [activeQuote, activePage, selectedPDFId, selectedDocument]);

  useEffect(() => {
    setLocalPage(currentPage);
  }, [selectedPDFId, currentPage]);

  const totalPages = selectedDocument?.extractedPages.length ?? 0;

  const goToPage = (page: number) => {
    if (!selectedDocument || totalPages === 0) return;
    const safePage = Math.min(Math.max(page, 1), totalPages);
    setLocalPage(safePage);
  };

  const displayedPage = selectedDocument
    ? selectedDocument.extractedPages.find(
        (page) => page.pageNumber === localPage
      )
    : null;

  const highlightQuote = (text: string, quote: string | null) => {
    if (!quote?.trim()) return text;
    const index = text.toLowerCase().indexOf(quote.toLowerCase());
    if (index === -1) return text;

    return (
      <>
        {text.slice(0, index)}
        <mark className="rounded bg-amber-300/35 px-1 text-amber-100 ring-1 ring-amber-400/40">
          {text.slice(index, index + quote.length)}
        </mark>
        {text.slice(index + quote.length)}
      </>
    );
  };

  const openOriginalPDF = () => {
    if (!previewUrl) return;
    window.open(
      `${previewUrl}#page=${localPage}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  return (
    <div className="flex h-full min-h-[500px] flex-col overflow-hidden rounded-2xl border border-slate-700/70 bg-[#080F1E]">
      {/* TOP DOCUMENT TAB STRIP (Image #3 Style) */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-[#0B1325] px-3 py-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: "clinical" as const, label: "Clinical Notes" },
            { id: "mri" as const, label: "MRI Report" },
            { id: "denial" as const, label: "Denial Letter" },
            { id: "policy" as const, label: "Policy Guide" },
          ].map((tab) => {
            const active = !selectedDocument && demoDocTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  onSelectPDF(null);
                  setDemoDocTab(tab.id);
                }}
                className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition ${
                  active
                    ? "bg-slate-800 text-cyan-300 border border-cyan-400/40 shadow-sm"
                    : "text-slate-400 hover:text-white hover:bg-slate-800/50 border border-transparent"
                }`}
              >
                <FileText className="h-3 w-3" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Zoom & Uploaded selector */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(75, z - 10))}
            className="rounded-md p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
            title="Zoom out"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <span className="font-mono text-[10px] font-bold text-slate-300">
            {zoom}%
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(130, z + 10))}
            className="rounded-md p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
            title="Zoom in"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Uploaded Document Selector Strip (when files exist) */}
      {uploadedPDFs.length > 0 && (
        <div className="flex items-center gap-2 border-b border-slate-800 bg-[#091120] px-3 py-2">
          <select
            value={selectedPDFId ?? ""}
            onChange={(event) => onSelectPDF(event.target.value || null)}
            className="flex-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-200 outline-none focus:border-cyan-500"
          >
            <option value="">Demo document preview ({uploadedPDFs.length} PDF uploaded)</option>
            {uploadedPDFs.map((document) => (
              <option key={document.id} value={document.id}>
                Uploaded: {document.filename}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* DEMO WHITE-PAPER SHEET INSIDE DARK FRAME (Image #3 Signature Look) */}
      {!selectedDocument && (
        <div className="flex-1 overflow-y-auto bg-[#060B16] p-4 sm:p-5">
          <div
            className="mx-auto max-w-xl rounded-xl bg-white p-6 text-slate-900 shadow-2xl border border-slate-200 origin-top transition-transform"
            style={{ zoom: `${zoom}%` }}
          >
            {/* Document Header */}
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <p className="text-2xl font-black tracking-tight text-indigo-700">
                  {insurerName.split(" ")[0]}
                </p>
                <p className="mt-0.5 text-sm font-bold text-slate-900">
                  {demoDocTab === "denial"
                    ? "Claim Denial Notice"
                    : demoDocTab === "clinical"
                    ? "Orthopedic Clinic Encounter Note"
                    : demoDocTab === "mri"
                    ? "Lumbar Spine MRI Diagnostic Report"
                    : `${policyId} Coverage Guidelines`}
                </p>
              </div>
              <div className="text-right font-mono text-[11px] text-slate-500">
                <p className="font-bold text-slate-700">Policy: {policyId}</p>
                <p>Demo Record Preview</p>
              </div>
            </div>

            {demoDocTab === "denial" && (
              <div className="mt-5 space-y-4 text-xs leading-relaxed">
                <div className="relative rounded-xl border border-rose-200 bg-rose-50/90 p-4 text-slate-800 shadow-xs">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-bold text-rose-900 mb-1">
                        Reason for Denial ({procedureName}):
                      </p>
                      <p className="text-rose-950">
                        Insufficient verification of recent dynamic imaging / prerequisite medical necessity criteria in initial submission packet.
                      </p>
                    </div>
                    <span className="shrink-0 rounded-lg border border-indigo-200 bg-white px-2.5 py-1 text-[10px] font-bold text-indigo-700 shadow-xs">
                      {policyId}
                    </span>
                  </div>
                </div>

                <div className="space-y-2 text-slate-700">
                  <p className="font-bold text-slate-900">Policy Requirement Excerpt:</p>
                  <p>
                    Coverage requires documented supervised conservative therapy (at least{" "}
                    <mark className="rounded bg-amber-200 px-1 py-0.5 font-semibold text-slate-950">
                      6 weeks of formal physical therapy
                    </mark>
                    ) alongside diagnostic imaging and dynamic flexion/extension evaluation prior to surgical approval.
                  </p>
                </div>
              </div>
            )}

            {demoDocTab === "clinical" && (
              <div className="mt-5 space-y-3 text-xs leading-relaxed text-slate-700">
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 p-4">
                  <div className="flex items-center gap-1.5 text-[10px] font-bold text-emerald-800 mb-1">
                    <MapPin className="h-3 w-3" />
                    ILLUSTRATIVE EXCERPT • CONSERVATIVE THERAPY
                  </div>
                  <p className="font-medium text-slate-900">
                    “Patient completed{" "}
                    <mark className="rounded bg-amber-200 px-1 font-semibold">
                      8 weeks of formal physical therapy
                    </mark>{" "}
                    (twice weekly) focusing on core stabilization without sustained functional improvement.”
                  </p>
                </div>
                <p>
                  <strong>Exam:</strong> Antalgic gait favoring right lower extremity; positive straight-leg raise at 35 degrees.
                </p>
              </div>
            )}

            {demoDocTab === "mri" && (
              <div className="mt-5 space-y-3 text-xs leading-relaxed text-slate-700">
                <div className="rounded-xl border border-cyan-200 bg-cyan-50/80 p-4">
                  <p className="text-[10px] font-bold text-cyan-800 mb-1">
                    ILLUSTRATIVE DIAGNOSTIC FINDING
                  </p>
                  <p className="font-medium text-slate-900">
                    “MRI of Lumbar Spine reveals Grade II anterolisthesis of L4 on L5 with severe secondary central canal stenosis.”
                  </p>
                </div>
                <p>
                  <strong>Note:</strong> Upload real patient PDFs via Document Intake above to extract and highlight actual document pages.
                </p>
              </div>
            )}

            {demoDocTab === "policy" && (
              <div className="mt-5 space-y-3 text-xs leading-relaxed text-slate-700">
                <div className="rounded-xl border border-indigo-200 bg-indigo-50/80 p-4">
                  <p className="text-[10px] font-bold text-indigo-800 mb-1">
                    {policyId} • COVERAGE SUMMARY
                  </p>
                  <p className="text-slate-900">
                    Open the <strong>Payer Guidelines</strong> view in the sidebar to query live insurer bulletins via Olostep.
                  </p>
                </div>
              </div>
            )}

            <div className="mt-6 flex items-center justify-between border-t border-slate-200 pt-3 text-[10px] text-slate-400">
              <span>Demonstration content · Upload PDF for live source verification</span>
              <span className="font-mono font-bold text-slate-500">Page 1 / 1</span>
            </div>
          </div>
        </div>
      )}

      {/* UPLOADED REAL PDF VIEWER */}
      {selectedDocument && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 px-3 py-2">
            <div className="flex min-w-0 items-center gap-2">
              {selectedDocument.category === "LAB_IMAGING" ? (
                <FileImage className="h-4 w-4 shrink-0 text-violet-400" />
              ) : (
                <FileText className="h-4 w-4 shrink-0 text-cyan-400" />
              )}
              <span className="truncate text-xs font-medium text-slate-300">
                {selectedDocument.filename}
              </span>
            </div>

            <div className="flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-900 p-1">
              <button
                onClick={() => setViewMode("PREVIEW")}
                className={`rounded-md px-2.5 py-1.5 text-[10px] font-medium ${
                  viewMode === "PREVIEW"
                    ? "bg-cyan-500/15 text-cyan-300"
                    : "text-slate-500 hover:text-white"
                }`}
              >
                PDF
              </button>
              <button
                onClick={() => setViewMode("TEXT")}
                className={`rounded-md px-2.5 py-1.5 text-[10px] font-medium ${
                  viewMode === "TEXT"
                    ? "bg-cyan-500/15 text-cyan-300"
                    : "text-slate-500 hover:text-white"
                }`}
              >
                Text
              </button>
            </div>
          </div>

          {selectedDocument.extractionStatus === "FAILED" && (
            <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
              <FileWarning className="h-10 w-10 text-rose-400" />
              <p className="mt-3 text-sm font-semibold text-rose-300">
                Document extraction failed
              </p>
              <p className="mt-1 max-w-xs text-xs text-slate-400">
                {selectedDocument.extractionError ||
                  "Unable to inspect this PDF."}
              </p>
            </div>
          )}

          {selectedDocument.extractionStatus === "COMPLETED" && (
            <>
              <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900/60 px-3 py-2">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => goToPage(localPage - 1)}
                    disabled={localPage <= 1}
                    className="rounded-md border border-slate-700 bg-slate-800 p-1.5 text-slate-300 disabled:opacity-40"
                    title="Previous page"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </button>
                  <span className="text-xs font-medium text-slate-300">
                    Page {localPage} of {totalPages || 1}
                  </span>
                  <button
                    onClick={() => goToPage(localPage + 1)}
                    disabled={localPage >= totalPages}
                    className="rounded-md border border-slate-700 bg-slate-800 p-1.5 text-slate-300 disabled:opacity-40"
                    title="Next page"
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>

                {previewUrl && (
                  <button
                    onClick={openOriginalPDF}
                    className="flex items-center gap-1 rounded-md border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-[10px] font-medium text-slate-300 hover:text-white"
                  >
                    <ExternalLink className="h-3 w-3" />
                    Open PDF
                  </button>
                )}
              </div>

              <div className="flex-1 overflow-y-auto bg-[#060B16]">
                {viewMode === "PREVIEW" ? (
                  previewUrl ? (
                    <iframe
                      key={`${selectedDocument.id}-${localPage}`}
                      src={`${previewUrl}#page=${localPage}`}
                      title={selectedDocument.filename}
                      className="h-full min-h-[460px] w-full bg-white"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center p-8 text-xs text-slate-500">
                      PDF preview is unavailable.
                    </div>
                  )
                ) : (
                  <div className="p-4">
                    {displayedPage ? (
                      <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
                        <div className="mb-3 flex items-center justify-between border-b border-slate-800 pb-2">
                          <span className="flex items-center gap-1.5 text-[10px] font-semibold text-cyan-300">
                            <Eye className="h-3.5 w-3.5" />
                            Extracted document text
                          </span>
                          <span className="text-[10px] text-slate-500">
                            Page {displayedPage.pageNumber}
                          </span>
                        </div>

                        {activeQuote && (
                          <div className="mb-4 flex items-start gap-2 rounded-lg border border-amber-500/20 bg-amber-500/5 p-3">
                            <Search className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
                            <p className="text-[10px] leading-relaxed text-amber-200">
                              Selected evidence quotation is highlighted when it appears in the extracted text.
                            </p>
                          </div>
                        )}

                        <p className="whitespace-pre-wrap break-words text-xs leading-7 text-slate-300">
                          {highlightQuote(displayedPage.text, activeQuote)}
                        </p>
                      </div>
                    ) : (
                      <div className="py-16 text-center">
                        <FileText className="mx-auto h-8 w-8 text-slate-700" />
                        <p className="mt-3 text-xs text-slate-500">
                          No extracted text is available for this page.
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </>
          )}
        </>
      )}

      <div className="border-t border-slate-800 bg-slate-900/50 px-3 py-2.5">
        <div className="flex items-start gap-2">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
          <p className="text-[10px] leading-relaxed text-slate-500">
            Always confirm quotations, page numbers, and clinical context against the original source PDF before submission.
          </p>
        </div>
      </div>
    </div>
  );
}
