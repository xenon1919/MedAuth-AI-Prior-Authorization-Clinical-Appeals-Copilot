
"use client";

import React, { useRef, useState } from "react";
import {
  Upload,
  FileText,
  FileImage,
  ShieldCheck,
  AlertTriangle,
  XCircle,
  Loader2,
  RefreshCw,
  CheckCircle2,
  Lock,
} from "lucide-react";
import * as pdfjsLib from "pdfjs-dist/legacy/build/pdf.mjs";

export type DocumentCategory =
  | "EHR_NOTE"
  | "LAB_IMAGING"
  | "POLICY_DENIAL";

export interface ExtractedPage {
  pageNumber: number;
  text: string;
}

export interface UploadedPDF {
  id: string;
  category: DocumentCategory;
  filename: string;
  size: number;
  file: File;
  extractedPages: ExtractedPage[];
  extractionStatus: "PROCESSING" | "COMPLETED" | "NEEDS_OCR" | "FAILED";
  extractionError?: string;
}

interface IntakeDropzoneProps {
  onFilesAdded: (files: UploadedPDF[]) => void;
}

const CATEGORY_LABELS: Record<DocumentCategory, string> = {
  EHR_NOTE: "Clinical / EHR Note",
  LAB_IMAGING: "Lab / Imaging Report",
  POLICY_DENIAL: "Insurance / Policy Document",
};

pdfjsLib.GlobalWorkerOptions.workerSrc = "/pdf.worker.mjs";

async function extractPDFText(file: File): Promise<ExtractedPage[]> {
  const buffer = await file.arrayBuffer();

  const pdf = await pdfjsLib.getDocument({
    data: new Uint8Array(buffer),
  }).promise;

  const pages: ExtractedPage[] = [];

  for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
    const page = await pdf.getPage(pageNumber);
    const content = await page.getTextContent();

    const text = content.items
      .map((item: any) => {
        if (typeof item.str === "string") {
          return item.str;
        }
        return "";
      })
      .filter(Boolean)
      .join(" ")
      .replace(/\s+/g, " ")
      .trim();

    pages.push({
      pageNumber,
      text,
    });
  }

  return pages;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function createDocumentId(): string {
  return `doc-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function IntakeDropzone({
  onFilesAdded,
}: IntakeDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  const [documents, setDocuments] = useState<UploadedPDF[]>([]);
  const [category, setCategory] =
    useState<DocumentCategory>("EHR_NOTE");
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState("");

  const updateDocument = (updated: UploadedPDF) => {
    setDocuments((current) =>
      current.map((doc) => (doc.id === updated.id ? updated : doc))
    );

    onFilesAdded([updated]);
  };

  const processFile = async (
    file: File,
    documentCategory: DocumentCategory,
    existingId?: string
  ) => {
    const id = existingId ?? createDocumentId();

    const processingDocument: UploadedPDF = {
      id,
      category: documentCategory,
      filename: file.name,
      size: file.size,
      file,
      extractedPages: [],
      extractionStatus: "PROCESSING",
    };

    setDocuments((current) => {
      const exists = current.some((doc) => doc.id === id);

      if (exists) {
        return current.map((doc) =>
          doc.id === id ? processingDocument : doc
        );
      }

      return [...current, processingDocument];
    });

    onFilesAdded([processingDocument]);

    try {
      const pages = await extractPDFText(file);
      const hasExtractableText = pages.some(
        (page) => page.text.trim().length > 0
      );

      const completedDocument: UploadedPDF = {
        ...processingDocument,
        extractedPages: pages,
        extractionStatus: hasExtractableText
          ? "COMPLETED"
          : "NEEDS_OCR",
        extractionError: hasExtractableText
          ? undefined
          : "No selectable text was found. This may be a scanned PDF. OCR is not available in this demo.",
      };

      updateDocument(completedDocument);
    } catch (err) {
      const failedDocument: UploadedPDF = {
        ...processingDocument,
        extractionStatus: "FAILED",
        extractionError:
          err instanceof Error
            ? err.message
            : "The PDF could not be processed.",
      };

      updateDocument(failedDocument);
    }
  };

  const handleFiles = async (fileList: FileList | File[]) => {
    setError("");

    const files = Array.from(fileList);

    if (!files.length) return;

    const validFiles = files.filter((file) => {
      if (
        file.type !== "application/pdf" &&
        !file.name.toLowerCase().endsWith(".pdf")
      ) {
        setError(`${file.name} is not a PDF file.`);
        return false;
      }

      if (file.size > 25 * 1024 * 1024) {
        setError(`${file.name} exceeds the 25 MB file limit.`);
        return false;
      }

      if (file.size === 0) {
        setError(`${file.name} is empty.`);
        return false;
      }

      const duplicate = documents.some(
        (doc) =>
          doc.filename.toLowerCase() === file.name.toLowerCase() &&
          doc.extractionStatus !== "FAILED"
      );

      if (duplicate) {
        setError(`${file.name} has already been added.`);
        return false;
      }

      return true;
    });

    if (!validFiles.length) return;

    setIsUploading(true);

    for (const file of validFiles) {
      await processFile(file, category);
    }

    setIsUploading(false);

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  };

  const retryDocument = async (document: UploadedPDF) => {
    setError("");
    setIsUploading(true);

    await processFile(
      document.file,
      document.category,
      document.id
    );

    setIsUploading(false);
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);

    if (event.dataTransfer.files.length) {
      void handleFiles(event.dataTransfer.files);
    }
  };

  const completedCount = documents.filter(
    (doc) => doc.extractionStatus === "COMPLETED"
  ).length;

  const needsOcrCount = documents.filter(
    (doc) => doc.extractionStatus === "NEEDS_OCR"
  ).length;

  const failedCount = documents.filter(
    (doc) => doc.extractionStatus === "FAILED"
  ).length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-cyan-400" />
            <h2 className="text-lg font-semibold text-white">
              Document Intake
            </h2>
          </div>
          <p className="mt-1 text-xs text-slate-400">
            Upload clinical records, imaging reports and payer policies.
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1.5">
          <Lock className="h-3.5 w-3.5 text-emerald-400" />
          <span className="text-[10px] font-medium text-emerald-300">
            Local PDF extraction
          </span>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3">
          <p className="text-[10px] uppercase tracking-wider text-slate-500">
            Text ready
          </p>
          <p className="mt-1 text-xl font-semibold text-emerald-400">
            {completedCount}
          </p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3">
          <p className="text-[10px] uppercase tracking-wider text-slate-500">
            OCR needed
          </p>
          <p className="mt-1 text-xl font-semibold text-amber-400">
            {needsOcrCount}
          </p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3">
          <p className="text-[10px] uppercase tracking-wider text-slate-500">
            Failed
          </p>
          <p className="mt-1 text-xl font-semibold text-rose-400">
            {failedCount}
          </p>
        </div>
      </div>

      <div className="space-y-2">
        <label className="text-xs font-medium text-slate-300">
          Document category
        </label>

        <select
          value={category}
          onChange={(event) =>
            setCategory(event.target.value as DocumentCategory)
          }
          className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-3 text-sm text-slate-200 outline-none transition focus:border-cyan-500"
        >
          {Object.entries(CATEGORY_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </div>

      <div
        onDragOver={(event) => {
          event.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
        className={`cursor-pointer rounded-2xl border-2 border-dashed p-8 text-center transition ${
          isDragging
            ? "border-cyan-400 bg-cyan-500/10"
            : "border-slate-700 bg-slate-900/40 hover:border-cyan-500/60 hover:bg-slate-900/70"
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,application/pdf"
          multiple
          className="hidden"
          onChange={(event) => {
            if (event.target.files) {
              void handleFiles(event.target.files);
            }
          }}
        />

        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-cyan-500/20 bg-cyan-500/10">
          {isUploading ? (
            <Loader2 className="h-6 w-6 animate-spin text-cyan-400" />
          ) : (
            <Upload className="h-6 w-6 text-cyan-400" />
          )}
        </div>

        <p className="mt-4 text-sm font-semibold text-white">
          {isUploading
            ? "Processing documents..."
            : "Drop PDF files here or browse"}
        </p>

        <p className="mt-2 text-xs text-slate-500">
          PDF only · Maximum 25 MB per file
        </p>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-rose-500/20 bg-rose-500/10 p-3">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
          <p className="text-xs text-rose-300">{error}</p>
          <button
            onClick={() => setError("")}
            className="ml-auto text-rose-300"
          >
            <XCircle className="h-4 w-4" />
          </button>
        </div>
      )}

      {documents.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-200">
              Uploaded documents
            </h3>
            <span className="text-xs text-slate-500">
              {documents.length} file{documents.length !== 1 ? "s" : ""}
            </span>
          </div>

          {documents.map((document) => (
            <div
              key={document.id}
              className="rounded-xl border border-slate-800 bg-slate-900/60 p-3"
            >
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-800">
                  {document.category === "LAB_IMAGING" ? (
                    <FileImage className="h-5 w-5 text-violet-400" />
                  ) : (
                    <FileText className="h-5 w-5 text-cyan-400" />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <p className="break-all text-sm font-medium text-slate-200">
                    {document.filename}
                  </p>
                  <p className="mt-1 text-[10px] text-slate-500">
                    {CATEGORY_LABELS[document.category]} ·{" "}
                    {formatFileSize(document.size)}
                  </p>

                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    {document.extractionStatus === "PROCESSING" && (
                      <span className="inline-flex items-center gap-1.5 text-[10px] text-cyan-300">
                        <Loader2 className="h-3 w-3 animate-spin" />
                        Extracting text
                      </span>
                    )}

                    {document.extractionStatus === "COMPLETED" && (
                      <span className="inline-flex items-center gap-1.5 text-[10px] text-emerald-300">
                        <CheckCircle2 className="h-3 w-3" />
                        Text extracted · {document.extractedPages.length} pages
                      </span>
                    )}

                    {document.extractionStatus === "NEEDS_OCR" && (
                      <span className="inline-flex items-center gap-1.5 text-[10px] text-amber-300">
                        <AlertTriangle className="h-3 w-3" />
                        Scanned PDF · OCR required
                      </span>
                    )}

                    {document.extractionStatus === "FAILED" && (
                      <span className="inline-flex items-center gap-1.5 text-[10px] text-rose-300">
                        <XCircle className="h-3 w-3" />
                        Extraction failed
                      </span>
                    )}
                  </div>

                  {document.extractionError && (
                    <p className="mt-2 text-[10px] leading-relaxed text-amber-300/80">
                      {document.extractionError}
                    </p>
                  )}

                  {document.extractionStatus === "FAILED" && (
                    <button
                      onClick={() => void retryDocument(document)}
                      disabled={isUploading}
                      className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-cyan-300 hover:text-cyan-200 disabled:opacity-50"
                    >
                      <RefreshCw className="h-3 w-3" />
                      Retry extraction
                    </button>
                  )}
                </div>

                <ShieldCheck className="h-4 w-4 shrink-0 text-slate-600" />
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-3">
        <div className="flex items-start gap-2">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
          <p className="text-[10px] leading-relaxed text-slate-400">
            Text extraction does not perform OCR or establish medical
            necessity. Scanned PDFs require OCR before they can be searched.
            Extracted text and keyword matches must be checked against the
            original document by a qualified reviewer.
          </p>
        </div>
      </div>
    </div>
  );
}
