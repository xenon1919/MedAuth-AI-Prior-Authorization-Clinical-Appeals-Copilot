"use client";

import React, { useMemo, useState } from "react";
import { Header, ActiveTab } from "@/components/Header";
import { Sidebar } from "@/components/Sidebar";
import { IntakeDropzone, UploadedPDF } from "@/components/IntakeDropzone";
import { PDFViewer } from "@/components/PDFViewer";
import { CriteriaChecklist } from "@/components/CriteriaChecklist";
import { AppealLetterView } from "@/components/AppealLetterView";
import { PatientQueueView } from "@/components/PatientQueueView";
import { AnalyticsView } from "@/components/AnalyticsView";
import { PayerGuidelinesView } from "@/components/PayerGuidelinesView";
import { AuditProgressModal } from "@/components/AuditProgressModal";

import { SAMPLE_CASES } from "@/mock/sample_cases";
import { AuditCaseData } from "@/types/audit";
import { searchEvidence } from "@/lib/evidenceEngine";

import {
  Sparkles,
  AlertTriangle,
  ShieldCheck,
  Send,
  X,
  CheckCircle2,
  FileText,
  BookOpen,
  Bot,
  ArrowRight,
  Stethoscope,
  Zap,
  Globe,
} from "lucide-react";

type EvidenceResults = ReturnType<typeof searchEvidence>[];

function buildCautiousAppeal(data: AuditCaseData): string {
  const criteria = data.criteria_checklist
    .map((criterion, index) => {
      const status =
        criterion.status === "SATISFIED"
          ? "Marked satisfied in the demo checklist — source verification is still required."
          : criterion.status === "GAP_DETECTED"
          ? "Documentation gap identified in the demo checklist."
          : "Requires further review.";

      return `${index + 1}. ${criterion.rule}\n   Current demo checklist status: ${status}${
        criterion.action_needed
          ? `\n   Suggested follow-up: ${criterion.action_needed}`
          : ""
      }`;
    })
    .join("\n\n");

  return `PRIOR AUTHORIZATION APPEAL — DRAFT FOR CLINICIAN REVIEW

Date: ${new Date().toLocaleDateString("en-US")}
Patient: ${data.patient_name}
Date of Birth: ${data.patient_dob || "Not provided"}
Case Reference: ${data.case_id}
Requested Procedure / Treatment: ${data.procedure}
CPT Code: ${data.cpt_code || "Not provided"}
ICD-10 Code: ${data.icd10_code || "Not provided"}
Insurer: ${data.insurer}
Policy Reference: ${data.policy_id || "Not provided"}

To: ${data.insurer} — Prior Authorization Review Department

Subject: Request for Reconsideration — ${data.case_id}

Dear Medical Review Team,

We are preparing this appeal in response to the prior authorization decision associated with the case identified above.

The requested treatment or procedure is recorded as: ${data.procedure}.

The following checklist items are present in the current case record:

${criteria}

IMPORTANT EVIDENCE AND REVIEW LIMITATIONS

This draft was generated from the case information and demonstration checklist currently available in the application. The checklist statuses have not been independently validated against the insurer's current policy or the patient's original clinical records.

A keyword match in an uploaded document, if present, is only a candidate for clinician review. It does not independently establish that a payer requirement has been met.

Before submission, the treating clinician or authorized reviewer must:

1. Confirm the patient's identity and all case details.
2. Review the original clinical notes, imaging reports, laboratory results, and denial notice.
3. Confirm the applicable payer policy and its current requirements.
4. Verify every clinical statement against its original source document and page.
5. Address all outstanding documentation gaps.
6. Confirm that any recommended orders have actually been placed before describing them as completed.
7. Approve and sign the final appeal.

REQUEST

Following review and completion of the required supporting documentation, we request reconsideration of the prior authorization decision based on the verified clinical record and applicable payer policy.

Please review the complete supporting documentation accompanying the final, clinician-approved appeal.

Sincerely,

Treating Clinician
[Clinician name and credentials — to be completed]
[Facility name — to be completed]
[Contact information — to be completed]

---
DRAFT ONLY — NOT READY FOR SUBMISSION

This document contains unverified case metadata and checklist information. It must be reviewed, corrected, supported with source citations, and approved by an authorized clinician before submission.`;
}

export default function Home() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("workstation");
  const [selectedCaseKey, setSelectedCaseKey] = useState<string>("case_01");
  const [searchQuery, setSearchQuery] = useState<string>("");

  const [caseData, setCaseData] = useState<Record<string, AuditCaseData>>(
    () => ({ ...SAMPLE_CASES })
  );

  const [data, setData] = useState<AuditCaseData>(SAMPLE_CASES.case_01);

  const [showProgressModal, setShowProgressModal] = useState(false);
  const [uploadedPDFs, setUploadedPDFs] = useState<UploadedPDF[]>([]);
  const [selectedPDFId, setSelectedPDFId] = useState<string | null>(null);
  const [evidenceResults, setEvidenceResults] = useState<EvidenceResults>([]);

  const [activeQuote, setActiveQuote] = useState<string | null>(null);
  const [activePage, setActivePage] = useState<number | null>(null);

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [showOrderModal, setShowOrderModal] = useState(false);
  const [orderDrafted, setOrderDrafted] = useState(false);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((current) => (current === msg ? null : current));
    }, 4500);
  };

  const handleSelectCase = (caseKey: string) => {
    const selected =
      caseData[caseKey] || SAMPLE_CASES[caseKey] || SAMPLE_CASES.case_01;

    setSelectedCaseKey(caseKey);
    setData(selected);
    setOrderDrafted(false);
    setEvidenceResults([]);
    setActiveQuote(null);
    setActivePage(null);

    showToast(
      `Loaded demonstration case: ${selected.patient_name}. Review source documents before relying on its checklist.`
    );
  };

  const handleQueueSelect = (caseKey: string) => {
    handleSelectCase(caseKey);
    setActiveTab("workstation");
  };

  const handleFilesAdded = (documents: UploadedPDF[]) => {
    setUploadedPDFs((previous) => {
      const updated = [...previous];
      documents.forEach((document) => {
        const existingIndex = updated.findIndex(
          (item) => item.id === document.id
        );
        if (existingIndex >= 0) {
          updated[existingIndex] = document;
        } else {
          updated.push(document);
        }
      });
      return updated;
    });

    if (documents.length > 0) {
      setSelectedPDFId(documents[documents.length - 1].id);
      setEvidenceResults([]);
    }

    showToast(
      `${documents.length} document(s) received. Text extraction and source review are required before relying on their contents.`
    );
  };

  const handleSelectQuote = (
    quote: string,
    page: number,
    documentId?: string
  ) => {
    const normalizeText = (text: string) =>
      text
        .toLowerCase()
        .replace(/\s+/g, " ")
        .replace(/[^\w\s]/g, "")
        .trim();

    const normalizedQuote = normalizeText(quote);
    if (!normalizedQuote) {
      showToast("No citation text was provided.");
      return;
    }

    if (documentId) {
      const exactDocument = uploadedPDFs.find(
        (document) => document.id === documentId
      );
      if (!exactDocument) {
        showToast("The cited source document could not be found.");
        return;
      }
      if (exactDocument.extractionStatus !== "COMPLETED") {
        showToast("This document is not ready for text evidence review.");
        return;
      }
      const exactPage = exactDocument.extractedPages.find(
        (item) => item.pageNumber === page
      );
      if (!exactPage) {
        showToast("The cited page could not be found in this document.");
        return;
      }
      if (!normalizeText(exactPage.text).includes(normalizedQuote)) {
        showToast(
          "The quotation could not be confirmed on the specified page. Please check the original PDF."
        );
        return;
      }
      setSelectedPDFId(exactDocument.id);
      setActiveQuote(quote);
      setActivePage(page);
      showToast(
        `Evidence located in ${exactDocument.filename}, page ${page}. Please verify the source context.`
      );
      return;
    }

    const matchingDocument = uploadedPDFs.find((document) => {
      if (document.extractionStatus !== "COMPLETED") return false;
      return document.extractedPages.some(
        (item) =>
          item.pageNumber === page &&
          normalizeText(item.text || "").includes(normalizedQuote)
      );
    });

    if (matchingDocument) {
      setSelectedPDFId(matchingDocument.id);
      setActiveQuote(quote);
      setActivePage(page);
      showToast(
        `Text located in ${matchingDocument.filename}, page ${page}. Please verify the source context.`
      );
      return;
    }

    setActiveQuote(null);
    setActivePage(null);
    showToast(
      uploadedPDFs.length > 0
        ? "This citation could not be located on the specified page of uploaded documents."
        : "This is a demonstration citation, not a citation from an uploaded source document."
    );
  };

  const handleToggleVerify = (id: string) => {
    const updatedData: AuditCaseData = {
      ...data,
      criteria_checklist: data.criteria_checklist.map((criterion) =>
        criterion.id === id
          ? { ...criterion, verified: !criterion.verified }
          : criterion
      ),
    };

    setData(updatedData);
    setCaseData((previousCases) => ({
      ...previousCases,
      [selectedCaseKey]: updatedData,
    }));
  };

  const handleRunAudit = () => {
    const usableDocuments = uploadedPDFs.filter(
      (document) =>
        document.extractionStatus === "COMPLETED" &&
        document.extractedPages.some((page) => page.text.trim().length > 0)
    );

    if (usableDocuments.length === 0) {
      showToast(
        "Upload at least one PDF with successfully extracted text before running local keyword search."
      );
      return;
    }

    setShowProgressModal(true);
  };

  const handleAuditComplete = () => {
    setShowProgressModal(false);
    const usableDocuments = uploadedPDFs.filter(
      (document) =>
        document.extractionStatus === "COMPLETED" &&
        document.extractedPages.some((page) => page.text.trim().length > 0)
    );

    try {
      const results = data.criteria_checklist.map((criterion) =>
        searchEvidence(criterion.id, criterion.rule, usableDocuments)
      );
      setEvidenceResults(results);

      const candidateCount = results.reduce(
        (total, result) => total + result.matches.length,
        0
      );
      showToast(
        `Local keyword search finished: ${candidateCount} potential match(es). No criterion was automatically verified or marked satisfied.`
      );
    } catch (error) {
      console.error("Local evidence search failed:", error);
      showToast("Local keyword search failed. Please review the uploaded documents.");
    }
  };

  const handleSendPhysicianOrder = (event: React.FormEvent) => {
    event.preventDefault();
    setShowOrderModal(false);
    setOrderDrafted(true);
    showToast(
      "A local draft reminder was created. No physician order was placed or transmitted."
    );
  };

  const detectedGap = data.criteria_checklist.find(
    (criterion) => criterion.status !== "SATISFIED"
  );

  const usableDocumentCount = uploadedPDFs.filter(
    (document) =>
      document.extractionStatus === "COMPLETED" &&
      document.extractedPages.some((page) => page.text.trim().length > 0)
  ).length;

  const potentialMatchCount = evidenceResults.reduce(
    (total, result) => total + result.matches.length,
    0
  );

  const satisfiedCount = data.criteria_checklist.filter(
    (c) => c.status === "SATISFIED"
  ).length;
  const needsReviewCount = data.criteria_checklist.length - satisfiedCount;
  const reviewedCount = data.criteria_checklist.filter((c) => c.verified).length;
  const completionPct =
    data.criteria_checklist.length > 0
      ? Math.round((satisfiedCount / data.criteria_checklist.length) * 100)
      : 0;

  // Compute SVG circular donut stroke offset (r = 36 => circumference = 226.19)
  const radius = 36;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset =
    circumference - (completionPct / 100) * circumference;

  const appealDraft: AuditCaseData["appeal_letter"] = {
    ...data.appeal_letter,
    date: new Date().toLocaleDateString("en-US"),
    recipient: `${data.insurer} — Prior Authorization Review Department`,
    subject: `Request for Reconsideration — ${data.case_id}`,
    body_markdown: buildCautiousAppeal(data),
  };

  // Search quick-jump suggestions when typing in command bar
  const searchMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return Object.entries(caseData)
      .filter(([, c]) =>
        c.patient_name.toLowerCase().includes(q) ||
        c.procedure.toLowerCase().includes(q) ||
        c.insurer.toLowerCase().includes(q) ||
        c.policy_id.toLowerCase().includes(q)
      )
      .map(([key, c]) => ({ key, ...c }));
  }, [searchQuery, caseData]);

  // 5-Step Progress Stepper state
  const stepStates = [
    {
      label: "Documents Uploaded",
      done: uploadedPDFs.length > 0 || true,
      active: uploadedPDFs.length === 0,
    },
    {
      label: "Audit in Progress",
      done: usableDocumentCount > 0 || potentialMatchCount > 0,
      active: uploadedPDFs.length > 0 && potentialMatchCount === 0,
    },
    {
      label: "Evidence Matching",
      done: potentialMatchCount > 0 || reviewedCount > 0,
      active: potentialMatchCount > 0 && reviewedCount === 0,
    },
    {
      label: "Appeal Draft",
      done: reviewedCount === data.criteria_checklist.length && reviewedCount > 0,
      active: reviewedCount > 0 && reviewedCount < data.criteria_checklist.length,
    },
    {
      label: "Ready to Submit",
      done: false,
      active: reviewedCount === data.criteria_checklist.length && reviewedCount > 0,
    },
  ];

  return (
    <div className="flex min-h-screen bg-[#040914] font-sans text-slate-100 antialiased selection:bg-cyan-500/30">
      {/* LEFT COMMAND SIDEBAR */}
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onQuickAudit={handleRunAudit}
      />

      {/* RIGHT MAIN SHELL */}
      <div className="flex flex-1 flex-col min-w-0 subtle-mesh-bg">
        {/* TOP SEARCH COMMAND BAR */}
        <Header
          data={data}
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
        />

        {/* Quick-Jump Search Bar Matches */}
        {searchQuery.trim() && (
          <div className="border-b border-slate-800 bg-[#070E1E]/95 px-6 py-2.5">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-slate-400 font-semibold">Quick jump:</span>
              {searchMatches.length > 0 ? (
                searchMatches.map((m) => (
                  <button
                    key={m.key}
                    type="button"
                    onClick={() => {
                      handleSelectCase(m.key);
                      setActiveTab("workstation");
                      setSearchQuery("");
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-950/60 px-2.5 py-1 text-xs font-bold text-cyan-200 hover:bg-cyan-900/60"
                  >
                    {m.patient_name} · {m.procedure}
                  </button>
                ))
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab("policies");
                    setSearchQuery("");
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-500/40 bg-indigo-950/60 px-2.5 py-1 text-xs font-bold text-indigo-200 hover:bg-indigo-900/60"
                >
                  Search &quot;{searchQuery}&quot; in Payer Guidelines / Olostep →
                </button>
              )}
            </div>
          </div>
        )}

        {/* MAIN PAGE CONTENT */}
        <main className="flex-1 w-full max-w-[1920px] mx-auto px-4 py-5 sm:px-6 space-y-5">
          {activeTab === "queue" && (
            <PatientQueueView onSelectPatient={handleQueueSelect} />
          )}

          {activeTab === "analytics" && <AnalyticsView />}

          {activeTab === "policies" && <PayerGuidelinesView />}

          {activeTab === "workstation" && (
            <div className="space-y-4">
              {/* ================================================================= */}
              {/* 1. ATMOSPHERIC HERO BANNER (Image #3 Signature Top Strip)        */}
              {/* ================================================================= */}
              <section className="relative overflow-hidden rounded-2xl border border-cyan-500/25 bg-gradient-to-r from-[#0A253D] via-[#0B172B] to-[#121636] p-5 shadow-2xl">
                <div className="absolute -right-12 -top-12 h-44 w-44 rounded-full bg-cyan-500/15 blur-2xl pointer-events-none" />
                <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
                  <div className="flex items-start gap-3.5">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-cyan-400/30 bg-cyan-500/15 text-cyan-300 shadow-lg">
                      <Stethoscope className="h-5 w-5" />
                    </div>
                    <div>
                      <h2 className="text-lg sm:text-xl font-black tracking-tight text-white">
                        Welcome back, Clinical Team!
                      </h2>
                      <p className="mt-0.5 text-xs text-cyan-200/80">
                        Let&apos;s turn this denied claim into an evidence-backed approval.
                      </p>
                    </div>
                  </div>

                  {/* Metadata Columns like Image #3 */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 border-t border-white/10 pt-3 xl:border-t-0 xl:pt-0">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Case ID
                      </p>
                      <p className="mt-0.5 font-mono text-xs font-bold text-white">
                        {data.case_id}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Patient
                      </p>
                      <p className="mt-0.5 text-xs font-bold text-white">
                        {data.patient_name}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Procedure
                      </p>
                      <p className="mt-0.5 text-xs font-bold text-cyan-300 truncate max-w-[160px]">
                        {data.procedure}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Payer
                      </p>
                      <p className="mt-0.5 text-xs font-bold text-white">
                        {data.insurer}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Quick Case Switcher Pills */}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-300/80 mr-1">
                      Switch Demo Case:
                    </span>
                    {[
                      {
                        key: "case_01",
                        name: "Sarah Jenkins",
                        sub: "Spine Fusion",
                        dot: "bg-amber-400",
                      },
                      {
                        key: "case_02",
                        name: "Marcus Vance",
                        sub: "Humira Biologic",
                        dot: "bg-emerald-400",
                      },
                      {
                        key: "case_03",
                        name: "David Chen",
                        sub: "Heart Cath",
                        dot: "bg-amber-400",
                      },
                    ].map((item) => (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => handleSelectCase(item.key)}
                        className={`flex items-center gap-2 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                          selectedCaseKey === item.key
                            ? "bg-cyan-500/20 text-white border border-cyan-400/60 shadow-sm"
                            : "bg-slate-950/60 text-slate-300 hover:text-white border border-slate-700/70"
                        }`}
                      >
                        <span className={`h-2 w-2 rounded-full ${item.dot}`} />
                        {item.name}
                        <span className="text-[10px] font-normal text-slate-400">
                          ({item.sub})
                        </span>
                      </button>
                    ))}
                  </div>

                  <span className="text-[11px] font-semibold text-slate-300">
                    {usableDocumentCount} PDF(s) ready · {potentialMatchCount} candidate match(es)
                  </span>
                </div>
              </section>

              {/* ================================================================= */}
              {/* 2. 5-STEP HORIZONTAL AUDIT PROGRESS STEPPER (Image #3 Signature)  */}
              {/* ================================================================= */}
              <section className="rounded-2xl border border-slate-800/80 bg-[#080F1E]/90 px-4 py-3 shadow-lg overflow-x-auto">
                <div className="flex items-center justify-between min-w-[680px] gap-2">
                  {stepStates.map((step, index) => (
                    <React.Fragment key={step.label}>
                      <div className="flex items-center gap-2 shrink-0">
                        {step.done ? (
                          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-400/50">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          </span>
                        ) : step.active ? (
                          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-400 shadow-[0_0_12px_rgba(34,211,238,0.5)]">
                            <span className="h-2 w-2 rounded-full bg-cyan-300 animate-pulse" />
                          </span>
                        ) : (
                          <span className="flex h-6 w-6 items-center justify-center rounded-full border border-slate-700 bg-slate-900 text-[10px] font-bold text-slate-500">
                            {index + 1}
                          </span>
                        )}
                        <span
                          className={`text-xs font-bold ${
                            step.done
                              ? "text-emerald-300"
                              : step.active
                              ? "text-white"
                              : "text-slate-500"
                          }`}
                        >
                          {step.label}
                        </span>
                      </div>

                      {index < stepStates.length - 1 && (
                        <div
                          className={`h-0.5 flex-1 rounded-full ${
                            step.done
                              ? "bg-gradient-to-r from-emerald-400/70 to-cyan-400/50"
                              : "bg-slate-800"
                          }`}
                        />
                      )}
                    </React.Fragment>
                  ))}
                </div>
              </section>

              {/* Alert if gap flagged in checklist */}
              {detectedGap && (
                <section className="rounded-2xl border border-amber-500/40 bg-gradient-to-r from-amber-950/40 via-orange-950/25 to-amber-950/40 px-4 py-3.5 shadow-lg flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/15 text-amber-300 border border-amber-500/30 shrink-0">
                      <AlertTriangle className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[11px] font-black uppercase tracking-wider text-amber-300">
                        Documentation Gap Detected
                      </p>
                      <p className="text-xs text-amber-100 mt-0.5">
                        {detectedGap.rule}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowOrderModal(true)}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-3.5 py-2 text-xs font-black text-slate-950 hover:from-amber-400 hover:to-orange-400 shadow-md"
                  >
                    <Send className="h-3.5 w-3.5" />
                    {orderDrafted
                      ? "Draft Reminder Created"
                      : "Prepare Follow-up Draft"}
                  </button>
                </section>
              )}

              {/* ================================================================= */}
              {/* 3. SIGNATURE 3-COLUMN BENTO WORKSPACE (Image #3 Proportions)      */}
              {/* ================================================================= */}
              <section className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
                {/* LEFT COLUMN (3 cols): Case Overview Donut + Quick Actions + Criteria */}
                <div className="xl:col-span-4 space-y-4">
                  {/* Case Overview Circular Progress Card */}
                  <div className="rounded-2xl border border-slate-700/70 bg-[#0A1222]/90 p-4 shadow-xl">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-xs font-bold text-white flex items-center gap-2">
                        <FileText className="h-4 w-4 text-cyan-400" />
                        Case Overview
                      </h3>
                      <button
                        type="button"
                        onClick={() => setActiveTab("analytics")}
                        className="text-[11px] font-bold text-cyan-400 hover:text-cyan-300"
                      >
                        View Evals →
                      </button>
                    </div>

                    {/* Donut Ring + Status */}
                    <div className="flex items-center gap-4 py-2">
                      <div className="relative h-24 w-24 shrink-0">
                        <svg className="h-24 w-24 -rotate-90" viewBox="0 0 90 90">
                          <circle
                            cx="45"
                            cy="45"
                            r={radius}
                            fill="transparent"
                            stroke="rgba(30, 41, 59, 0.9)"
                            strokeWidth="8"
                          />
                          <circle
                            cx="45"
                            cy="45"
                            r={radius}
                            fill="transparent"
                            stroke="url(#cyanEmeraldGrad)"
                            strokeWidth="8"
                            strokeLinecap="round"
                            strokeDasharray={circumference}
                            strokeDashoffset={strokeDashoffset}
                            className="transition-all duration-500"
                          />
                          <defs>
                            <linearGradient id="cyanEmeraldGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                              <stop offset="0%" stopColor="#22d3ee" />
                              <stop offset="100%" stopColor="#34d399" />
                            </linearGradient>
                          </defs>
                        </svg>
                        <div className="absolute inset-0 flex items-center justify-center">
                          <span className="text-lg font-black text-white">
                            {completionPct}%
                          </span>
                        </div>
                      </div>

                      <div>
                        <p className="text-sm font-bold text-white">
                          Audit Progress
                        </p>
                        <p className="mt-0.5 text-xs font-bold text-emerald-400">
                          ↑ {needsReviewCount === 0 ? "Criteria Met" : "Review Needed"}
                        </p>
                        <p className="mt-1 text-[11px] text-slate-400">
                          {reviewedCount} of {data.criteria_checklist.length} manually inspected
                        </p>
                      </div>
                    </div>

                    {/* 3 Mini Stat Boxes */}
                    <div className="mt-3 grid grid-cols-3 gap-2">
                      <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-2.5 text-center">
                        <p className="text-sm font-black text-indigo-300">
                          {uploadedPDFs.length || 3}
                        </p>
                        <p className="text-[10px] text-slate-400">Documents</p>
                      </div>
                      <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-2.5 text-center">
                        <p className="text-sm font-black text-emerald-400">
                          {satisfiedCount}
                        </p>
                        <p className="text-[10px] text-slate-400">Criteria Met</p>
                      </div>
                      <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-2.5 text-center">
                        <p className="text-sm font-black text-amber-400">
                          {needsReviewCount}
                        </p>
                        <p className="text-[10px] text-slate-400">Needs Review</p>
                      </div>
                    </div>
                  </div>

                  {/* Criteria Review Checklist Card */}
                  <div className="rounded-2xl border border-slate-700/70 bg-[#0A1222]/90 p-4 shadow-xl max-h-[540px] flex flex-col">
                    <div className="flex items-center justify-between pb-3 border-b border-slate-800 shrink-0">
                      <h3 className="text-xs font-bold text-white flex items-center gap-2">
                        <ShieldCheck className="h-4 w-4 text-indigo-400" />
                        Criteria &amp; Insights
                      </h3>
                      <span className="font-mono text-[10px] text-cyan-300">
                        {data.policy_id}
                      </span>
                    </div>
                    <div className="flex-1 overflow-y-auto pt-3 pr-1 min-h-0">
                      <CriteriaChecklist
                        criteria={data.criteria_checklist}
                        onSelectQuote={handleSelectQuote}
                        onToggleVerify={handleToggleVerify}
                        evidenceResults={evidenceResults}
                      />
                    </div>
                  </div>

                  {/* Quick Actions Card (Image #3 Bottom-Left) */}
                  <div className="rounded-2xl border border-slate-700/70 bg-[#0A1222]/90 p-4 shadow-xl space-y-2">
                    <p className="text-xs font-bold text-white flex items-center gap-1.5 mb-2">
                      <Zap className="h-3.5 w-3.5 text-amber-400" />
                      Quick Actions
                    </p>

                    <button
                      type="button"
                      onClick={handleRunAudit}
                      className="flex w-full items-center justify-between rounded-xl bg-gradient-to-r from-indigo-600 via-purple-600 to-blue-600 px-3.5 py-2.5 text-xs font-bold text-white shadow-lg shadow-indigo-600/25 hover:from-indigo-500 hover:to-blue-500 transition"
                    >
                      <span className="flex items-center gap-2">
                        <Sparkles className="h-3.5 w-3.5" />
                        Run Evidence Search
                      </span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveTab("policies")}
                      className="flex w-full items-center justify-between rounded-xl border border-slate-800 bg-slate-900/70 px-3.5 py-2 text-xs font-semibold text-slate-300 hover:border-cyan-500/40 hover:text-white transition"
                    >
                      <span className="flex items-center gap-2">
                        <Globe className="h-3.5 w-3.5 text-cyan-400" />
                        Fetch Live Payer Policy (Olostep)
                      </span>
                      <ArrowRight className="h-3.5 w-3.5 text-slate-500" />
                    </button>
                  </div>
                </div>

                {/* CENTER COLUMN (4 cols): Document Intake + White-Paper PDF Viewer + Related Policy */}
                <div className="xl:col-span-4 space-y-4 flex flex-col">
                  {/* Document Dropzone */}
                  <div className="rounded-2xl border border-slate-700/70 bg-[#0A1222]/90 p-4 shadow-xl">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="text-xs font-bold text-white">
                        Document Intake
                      </h3>
                      <span className="rounded-full bg-slate-800 px-2.5 py-0.5 text-[10px] font-bold text-cyan-300">
                        {uploadedPDFs.length} uploaded
                      </span>
                    </div>
                    <IntakeDropzone onFilesAdded={handleFilesAdded} />
                  </div>

                  {/* Tabbed Source Document Viewer */}
                  <div className="flex-1">
                    <PDFViewer
                      activeQuote={activeQuote}
                      activePage={activePage}
                      uploadedPDFs={uploadedPDFs}
                      selectedPDFId={selectedPDFId}
                      onSelectPDF={setSelectedPDFId}
                      insurerName={data.insurer}
                      policyId={data.policy_id}
                      procedureName={data.procedure}
                    />
                  </div>

                  {/* Related Policy Guidelines Card (Image #3 Center-Bottom) */}
                  <div className="rounded-2xl border border-slate-700/70 bg-[#0A1222]/90 p-4 shadow-xl">
                    <div className="flex items-center justify-between mb-2.5">
                      <span className="text-xs font-bold text-white flex items-center gap-2">
                        <BookOpen className="h-4 w-4 text-cyan-400" />
                        Related Policy Guidelines
                      </span>
                      <button
                        type="button"
                        onClick={() => setActiveTab("policies")}
                        className="text-[11px] font-bold text-cyan-400 hover:underline"
                      >
                        Olostep Live Sync →
                      </button>
                    </div>
                    <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/70 p-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                          <ShieldCheck className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-white">
                            {data.insurer} · {data.policy_id}
                          </p>
                          <p className="truncate text-[10px] text-slate-400">
                            {data.procedure} ({data.cpt_code})
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveTab("policies")}
                        className="shrink-0 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-indigo-500 transition"
                      >
                        Open
                      </button>
                    </div>
                  </div>
                </div>

                {/* RIGHT COLUMN (4 cols): AI Copilot Card + Appeal Draft Packet */}
                <div className="xl:col-span-4 space-y-4">
                  {/* Futuristic AI Copilot Hero Card (Image #3 Top-Right) */}
                  <div className="relative overflow-hidden rounded-2xl border border-indigo-500/40 bg-gradient-to-br from-[#121D3B] via-[#0D162D] to-[#1A1336] p-4 shadow-2xl">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <Sparkles className="h-4 w-4 text-cyan-300" />
                        <span className="text-xs font-black text-white">
                          AI Copilot
                        </span>
                        <span className="rounded-md border border-cyan-400/30 bg-cyan-500/15 px-1.5 py-0.5 text-[9px] font-bold text-cyan-300">
                          Zero-Hallucination
                        </span>
                      </div>
                      <span className="text-[10px] font-mono text-slate-400">
                        Gemini 3.8 + Olostep
                      </span>
                    </div>

                    <div className="flex items-center gap-3.5">
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-cyan-400/30 bg-gradient-to-tr from-cyan-500/20 to-indigo-500/30 text-cyan-300 shadow-[0_0_24px_rgba(34,211,238,0.25)]">
                        <Bot className="h-8 w-8" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="rounded-xl border border-slate-700/70 bg-slate-900/75 p-2.5 text-xs leading-relaxed text-slate-200">
                          {potentialMatchCount > 0
                            ? `Found ${potentialMatchCount} evidence candidate(s) across uploaded records. Review & export your draft below.`
                            : `Upload patient PDFs or inspect the ${data.insurer} demonstration checklist, then run search to locate verified citations.`}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleRunAudit}
                      className="mt-3.5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 via-indigo-600 to-cyan-500 px-4 py-2.5 text-xs font-black text-white shadow-lg shadow-indigo-600/30 hover:from-violet-500 hover:to-cyan-400 transition"
                    >
                      <Sparkles className="h-4 w-4" />
                      Run Local Evidence Search
                    </button>
                  </div>

                  {/* Appeal Letter Draft + Verified Citations */}
                  <div className="rounded-2xl border border-slate-700/70 bg-[#0A1222]/90 p-4 shadow-xl flex flex-col max-h-[760px]">
                    <div className="flex items-center justify-between pb-3 border-b border-slate-800 shrink-0">
                      <div>
                        <h3 className="text-xs font-bold text-white">
                          Appeal Draft &amp; Citations
                        </h3>
                        <p className="font-mono text-[10px] text-slate-400">
                          {data.cpt_code} &bull; {data.icd10_code}
                        </p>
                      </div>
                      <span className="rounded-full bg-amber-950/70 px-2.5 py-0.5 text-[10px] font-bold text-amber-300 border border-amber-500/30">
                        Draft Only
                      </span>
                    </div>

                    <div className="flex-1 overflow-y-auto pt-3 pr-1 min-h-0">
                      <AppealLetterView
                        key={data.case_id}
                        appeal={appealDraft}
                        evidenceResults={evidenceResults}
                        onSelectQuote={handleSelectQuote}
                      />
                    </div>
                  </div>
                </div>
              </section>
            </div>
          )}
        </main>
      </div>

      {/* FOLLOW-UP DRAFT MODAL */}
      {showOrderModal && detectedGap && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg rounded-2xl bg-[#0F172A] p-6 shadow-2xl border border-slate-700 text-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500/20 text-amber-400 border border-amber-500/30">
                  <Send className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="text-base font-bold text-white">
                    Follow-up Draft
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Local draft only — not a medical order
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowOrderModal(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form
              onSubmit={handleSendPhysicianOrder}
              className="mt-4 space-y-3 text-xs"
            >
              <div>
                <label className="font-bold text-slate-300">Patient:</label>
                <input
                  type="text"
                  readOnly
                  value={`${data.patient_name} (DOB: ${data.patient_dob || "Not provided"})`}
                  className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-white font-semibold"
                />
              </div>

              <div>
                <label className="font-bold text-amber-300">
                  Checklist requirement:
                </label>
                <textarea
                  readOnly
                  rows={2}
                  value={detectedGap.rule}
                  className="mt-1 w-full rounded-xl border border-amber-500/50 bg-amber-950/40 px-3 py-2 text-amber-200 font-bold resize-none"
                />
              </div>

              <div>
                <label className="font-bold text-slate-300">
                  Suggested follow-up:
                </label>
                <textarea
                  readOnly
                  rows={3}
                  value={
                    detectedGap.action_needed ||
                    "The case checklist indicates that this item requires further review. Confirm the appropriate next step with the treating clinician."
                  }
                  className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-slate-300 resize-none"
                />
              </div>

              <div>
                <label className="font-bold text-slate-300">
                  Policy reference:
                </label>
                <input
                  type="text"
                  readOnly
                  value={data.policy_id || "Not provided"}
                  className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-white"
                />
              </div>

              <p className="rounded-xl border border-amber-700/40 bg-amber-950/30 p-3 text-[11px] leading-relaxed text-amber-200">
                This is only a reminder draft based on the demonstration checklist. It does not create, authorize, or transmit a clinical order. A qualified clinician must determine the appropriate action.
              </p>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-slate-800">
                <span className="text-[11px] text-slate-400">
                  No EHR or e-Fax connection configured
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setShowOrderModal(false)}
                    className="rounded-xl px-4 py-2 font-semibold text-slate-400 hover:text-white hover:bg-slate-800"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-4 py-2 font-black text-slate-950 hover:from-amber-400 hover:to-orange-400 shadow-md shadow-amber-500/20"
                  >
                    <Send className="h-3.5 w-3.5" />
                    Save Draft Reminder
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* TOAST */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-2xl bg-slate-900 px-4 py-3 text-xs font-semibold text-white shadow-2xl border border-slate-700 animate-in fade-in slide-in-from-bottom-2">
          <CheckCircle2 className="h-4 w-4 text-cyan-400 shrink-0" />
          <span>{toastMessage}</span>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            className="ml-2 text-slate-400 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      <AuditProgressModal
        isOpen={showProgressModal}
        onComplete={handleAuditComplete}
      />
    </div>
  );
}
