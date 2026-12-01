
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
} from "lucide-react";
import type { UploadedPDF } from "./IntakeDropzone";

interface PDFViewerProps {
  activeQuote: string | null;
  activePage: number | null;
  uploadedPDFs: UploadedPDF[];
  selectedPDFId: string | null;
  onSelectPDF: (id: string | null) => void;
}

export function PDFViewer({
  activeQuote,
  activePage,
  uploadedPDFs,
  selectedPDFId,
  onSelectPDF,
}: PDFViewerProps) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<"PREVIEW" | "TEXT">("PREVIEW");

  const selectedDocument = useMemo(
    () => uploadedPDFs.find((doc) => doc.id === selectedPDFId) ?? null,
    [uploadedPDFs, selectedPDFId]
  );

  const currentPage = Math.max(1, activePage ?? 1);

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
    if (activeQuote) {
      setViewMode("TEXT");
    }
  }, [activeQuote, activePage, selectedPDFId]);

  const currentExtractedPage = selectedDocument?.extractedPages.find(
    (page) => page.pageNumber === currentPage
  );

  const totalPages = selectedDocument?.extractedPages.length ?? 0;

  const goToPage = (page: number) => {
    if (!selectedDocument || totalPages === 0) return;

    const safePage = Math.min(Math.max(page, 1), totalPages);

    // The parent controls the active citation page.
    // Page navigation remains local to this viewer.
    setLocalPage(safePage);
  };

  const [localPage, setLocalPage] = useState(1);

  useEffect(() => {
    setLocalPage(currentPage);
  }, [selectedPDFId, currentPage]);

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
        <mark className="rounded bg-amber-300/30 px-0.5 text-amber-100">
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
    <div className="flex h-full min-h-[520px] flex-col overflow-hidden rounded-2xl border border-slate-800 bg-[#0B1120]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 p-4">
        <div className="flex items-center gap-2">
          <FileText className="h-5 w-5 text-cyan-400" />
          <div>
            <h2 className="text-sm font-semibold text-white">
              Document Viewer
            </h2>
            <p className="text-[10px] text-slate-500">
              Uploaded source documents
            </p>
          </div>
        </div>

        <span className="rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-[9px] text-slate-400">
          {uploadedPDFs.length} document
          {uploadedPDFs.length === 1 ? "" : "s"}
        </span>
      </div>

      <div className="border-b border-slate-800 p-3">
        <label className="mb-2 block text-[10px] font-semibold uppercase tracking-wider text-slate-500">
          Select source document
        </label>

        <select
          value={selectedPDFId ?? ""}
          onChange={(event) =>
            onSelectPDF(event.target.value || null)
          }
          className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-xs text-slate-200 outline-none focus:border-cyan-500"
        >
          <option value="">Choose an uploaded document</option>

          {uploadedPDFs.map((document) => (
            <option key={document.id} value={document.id}>
              {document.filename}
            </option>
          ))}
        </select>
      </div>

      {!selectedDocument && (
        <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-slate-800 bg-slate-900">
            <FileText className="h-8 w-8 text-slate-600" />
          </div>

          <h3 className="mt-4 text-sm font-semibold text-slate-300">
            No document selected
          </h3>

          <p className="mt-2 max-w-xs text-xs leading-relaxed text-slate-500">
            Upload a clinical note, imaging report or payer policy to view
            its original PDF and extracted text here.
          </p>
        </div>
      )}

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
                Extracted text
              </button>
            </div>
          </div>

          {selectedDocument.extractionStatus === "PROCESSING" && (
            <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-cyan-400 border-t-transparent" />
              <p className="mt-4 text-sm text-slate-300">
                Extracting document text...
              </p>
            </div>
          )}

          {selectedDocument.extractionStatus === "FAILED" && (
            <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
              <FileWarning className="h-10 w-10 text-rose-400" />
              <p className="mt-3 text-sm font-semibold text-rose-300">
                Document extraction failed
              </p>
              <p className="mt-2 text-xs text-slate-500">
                {selectedDocument.extractionError ??
                  "This document could not be processed."}
              </p>
            </div>
          )}

          {selectedDocument.extractionStatus === "NEEDS_OCR" && (
            <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
              <AlertTriangle className="h-10 w-10 text-amber-400" />
              <p className="mt-3 text-sm font-semibold text-amber-300">
                OCR required
              </p>
              <p className="mt-2 max-w-sm text-xs leading-relaxed text-slate-500">
                This PDF has no selectable text. Its original file can still
                be viewed, but text-based evidence search is unavailable.
              </p>

              {previewUrl && (
                <button
                  onClick={openOriginalPDF}
                  className="mt-4 inline-flex items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-xs text-cyan-300 hover:bg-slate-800"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Open original PDF
                </button>
              )}
            </div>
          )}

          {selectedDocument.extractionStatus === "COMPLETED" && (
            <>
              <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900/40 px-3 py-2">
                <div className="flex items-center gap-2 text-[10px] text-slate-400">
                  <Eye className="h-3.5 w-3.5" />
                  {viewMode === "PREVIEW"
                    ? "Original PDF preview"
                    : "Extracted document text"}
                </div>

                {viewMode === "TEXT" && (
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => goToPage(localPage - 1)}
                      disabled={localPage <= 1}
                      className="rounded-md p-1 text-slate-400 hover:bg-slate-800 disabled:opacity-30"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>

                    <span className="text-[10px] tabular-nums text-slate-400">
                      Page {localPage} / {totalPages}
                    </span>

                    <button
                      onClick={() => goToPage(localPage + 1)}
                      disabled={localPage >= totalPages}
                      className="rounded-md p-1 text-slate-400 hover:bg-slate-800 disabled:opacity-30"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>

              <div className="min-h-0 flex-1 overflow-auto bg-[#080D18]">
                {viewMode === "PREVIEW" && previewUrl && (
                  <iframe
                    key={`${selectedDocument.id}-${previewUrl}`}
                    src={`${previewUrl}#page=${localPage}&toolbar=1&navpanes=0`}
                    title={`PDF preview: ${selectedDocument.filename}`}
                    className="h-full min-h-[480px] w-full border-0 bg-white"
                  />
                )}

                {viewMode === "TEXT" && (
                  <div className="p-4">
                    {displayedPage ? (
                      <div className="mx-auto max-w-3xl rounded-xl border border-slate-800 bg-slate-900/70 p-5">
                        <div className="mb-4 flex items-center justify-between border-b border-slate-800 pb-3">
                          <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                            {selectedDocument.filename}
                          </span>
                          <span className="text-[10px] text-slate-500">
                            Page {displayedPage.pageNumber}
                          </span>
                        </div>

                        {activeQuote && (
                          <div className="mb-4 flex items-start gap-2 rounded-lg border border-amber-500/20 bg-amber-500/5 p-3">
                            <Search className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
                            <p className="text-[10px] leading-relaxed text-amber-200">
                              Selected evidence quotation is highlighted when
                              it appears in the extracted text.
                            </p>
                          </div>
                        )}

                        <p className="whitespace-pre-wrap break-words text-xs leading-7 text-slate-300">
                          {highlightQuote(
                            displayedPage.text,
                            activeQuote
                          )}
                        </p>

                        {activeQuote &&
                          !displayedPage.text
                            .toLowerCase()
                            .includes(activeQuote.toLowerCase()) && (
                            <p className="mt-4 rounded-lg border border-amber-500/20 bg-amber-500/5 p-3 text-[10px] leading-relaxed text-amber-300">
                              The selected quotation was not found as an exact
                              text sequence on this page. Check the original
                              PDF before relying on this citation.
                            </p>
                          )}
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

      <div className="border-t border-slate-800 bg-slate-900/50 p-3">
        <div className="flex items-start gap-2">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
          <p className="text-[10px] leading-relaxed text-slate-500">
            Extracted text is provided for navigation and review. Always
            confirm quotations, page numbers and clinical context against
            the original PDF.
          </p>
        </div>
      </div>
    </div>
  );
}
