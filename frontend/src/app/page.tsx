
"use client";

import React, { useState } from "react";
import { Header, ActiveTab } from "@/components/Header";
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
      caseData[caseKey] ||
      SAMPLE_CASES[caseKey] ||
      SAMPLE_CASES.case_01;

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

  // Navigate to the exact document and page when documentId is available.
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

    // Exact source navigation for uploaded-document evidence matches.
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

    // Fallback for older sample citations without document IDs.
    const matchingDocument = uploadedPDFs.find((document) => {
      if (document.extractionStatus !== "COMPLETED") {
        return false;
      }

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

  // Clinician review remains separate from automated evidence retrieval.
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

  // This launches a local evidence-search simulation, not an AI audit.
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

      showToast(
        "Local keyword search failed. Please review the uploaded documents."
      );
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

  const appealDraft: AuditCaseData["appeal_letter"] = {
    ...data.appeal_letter,
    date: new Date().toLocaleDateString("en-US"),
    recipient: `${data.insurer} — Prior Authorization Review Department`,
    subject: `Request for Reconsideration — ${data.case_id}`,
    body_markdown: buildCautiousAppeal(data),
  };

  return (
    <main className="min-h-screen subtle-mesh-bg flex flex-col bg-[#070D19] font-sans text-slate-100 antialiased selection:bg-indigo-500/30">
      <Header
        data={data}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
      />

      <div className="flex-1 w-full max-w-[2000px] mx-auto px-3 py-5 sm:px-5 lg:px-7 2xl:px-9">
        {activeTab === "queue" && (
          <PatientQueueView onSelectPatient={handleQueueSelect} />
        )}

        {activeTab === "analytics" && <AnalyticsView />}

        {activeTab === "policies" && <PayerGuidelinesView />}

        {activeTab === "workstation" && (
          <div className="space-y-5">
            {/* ACTIVE CASE SELECTOR */}
            <section className="rounded-2xl border border-slate-700/70 bg-slate-900/75 backdrop-blur-xl p-4 sm:p-5 shadow-[0_18px_55px_-28px_rgba(0,0,0,0.8)]">
              <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
                <div className="min-w-0">
                  <div className="mb-3 flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-cyan-400" />
                    <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-slate-400">
                      Demonstration Clinical Cases
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {[
                      {
                        key: "case_01",
                        name: "Sarah Jenkins",
                        procedure: "Spine Fusion",
                        color: "bg-amber-400",
                      },
                      {
                        key: "case_02",
                        name: "Marcus Vance",
                        procedure: "Humira Biologic",
                        color: "bg-emerald-400",
                      },
                      {
                        key: "case_03",
                        name: "David Chen",
                        procedure: "Heart Cath",
                        color: "bg-amber-400",
                      },
                    ].map((item) => (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => handleSelectCase(item.key)}
                        className={`flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-bold transition-all duration-200 ${
                          selectedCaseKey === item.key
                            ? "bg-indigo-500/15 text-white border border-indigo-400/70 ring-2 ring-indigo-500/15 shadow-lg shadow-indigo-950/30"
                            : "bg-slate-900/80 text-slate-400 hover:text-white hover:bg-slate-800 border border-slate-800 hover:border-slate-700"
                        }`}
                      >
                        <span className={`h-2 w-2 rounded-full ${item.color}`} />
                        {item.name}
                        <span className="text-[10px] font-medium text-slate-500">
                          {item.procedure}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleRunAudit}
                  className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-500 px-5 py-3 text-xs font-bold text-white shadow-lg shadow-indigo-500/20 hover:from-indigo-500 hover:to-blue-400 transition-all duration-200"
                >
                  <Sparkles className="h-4 w-4" />
                  Run Local Evidence Search
                </button>
              </div>
            </section>

            {/* HONEST SYSTEM STATUS */}
            <section className="grid grid-cols-1 min-[520px]:grid-cols-2 2xl:grid-cols-4 gap-3">
              {[
                {
                  title: "Document Processing",
                  value: `${usableDocumentCount} text-ready`,
                  detail: `${uploadedPDFs.length} document(s) uploaded`,
                  icon: FileText,
                },
                {
                  title: "Evidence Retrieval",
                  value: `${potentialMatchCount} potential match(es)`,
                  detail: "Keyword candidates only",
                  icon: Sparkles,
                },
                {
                  title: "Payer Integration",
                  value: "Not connected",
                  detail: "No live payer policy lookup",
                  icon: ShieldCheck,
                },
                {
                  title: "Clinical Approval",
                  value: "Required",
                  detail: "Clinician review before submission",
                  icon: AlertTriangle,
                },
              ].map((item) => {
                const Icon = item.icon;

                return (
                  <div
                    key={item.title}
                    className="flex items-center gap-3 rounded-2xl border border-slate-700/70 bg-[#0F172A]/90 p-4 shadow-lg"
                  >
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-800 text-cyan-300 shrink-0 border border-slate-700">
                      <Icon className="h-5 w-5" />
                    </div>

                    <div className="min-w-0">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                        {item.title}
                      </p>
                      <p className="mt-1 text-base font-black text-white">
                        {item.value}
                      </p>
                      <p className="text-[10px] text-slate-500">
                        {item.detail}
                      </p>
                    </div>
                  </div>
                );
              })}
            </section>

            {/* DOCUMENTATION GAP */}
            {detectedGap && (
              <section className="rounded-2xl border border-amber-600/40 bg-gradient-to-r from-amber-950/35 via-orange-950/25 to-amber-950/35 p-4 sm:p-5 shadow-lg shadow-amber-950/10">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="flex items-start gap-3 min-w-0">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/25 shrink-0">
                      <AlertTriangle className="h-5 w-5" />
                    </span>

                    <div className="min-w-0">
                      <h4 className="text-xs font-black text-amber-300 uppercase tracking-wider">
                        Checklist Item Requires Review
                      </h4>

                      <p className="mt-1.5 text-xs leading-relaxed text-amber-100">
                        <strong>Requirement:</strong> {detectedGap.rule}
                      </p>

                      {detectedGap.action_needed && (
                        <p className="mt-1 text-xs leading-relaxed text-amber-300/90 font-medium">
                          Suggested follow-up: {detectedGap.action_needed}
                        </p>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowOrderModal(true)}
                    className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-4 py-3 text-xs font-black text-slate-950 hover:from-amber-400 hover:to-orange-400 shadow-md shadow-amber-500/15 transition-all"
                  >
                    <Send className="h-3.5 w-3.5" />
                    {orderDrafted
                      ? "Draft Reminder Created"
                      : "Prepare Follow-up Draft"}
                  </button>
                </div>
              </section>
            )}

            {/* THREE-PANE WORKSPACE */}
            <section className="grid grid-cols-1 xl:grid-cols-[minmax(300px,1.04fr)_minmax(320px,1fr)_minmax(320px,1fr)] 2xl:grid-cols-[minmax(340px,1.04fr)_minmax(360px,1fr)_minmax(360px,1fr)] gap-4 2xl:gap-5 items-stretch min-h-[720px]">
              {/* DOCUMENT INTAKE AND VIEWER */}
              <div className="flex flex-col gap-4 min-w-0 min-h-[720px]">
                <div className="rounded-2xl border border-slate-700/70 bg-slate-900/80 backdrop-blur-xl p-4 sm:p-5 shadow-[0_18px_55px_-28px_rgba(0,0,0,0.8)] shrink-0">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                        <FileText className="h-4 w-4" />
                      </span>

                      <div>
                        <h3 className="text-sm font-bold text-white">
                          Document Intake
                        </h3>
                        <p className="text-[11px] text-slate-500">
                          Upload clinical and policy documents
                        </p>
                      </div>
                    </div>

                    <span className="rounded-full bg-slate-800 px-3 py-1 text-[10px] font-bold text-slate-300">
                      {uploadedPDFs.length} uploaded
                    </span>
                  </div>

                  <IntakeDropzone onFilesAdded={handleFilesAdded} />
                </div>

                <div className="flex-1 min-h-[500px] rounded-2xl border border-slate-700/70 bg-slate-900/80 backdrop-blur-xl p-4 sm:p-5 shadow-[0_18px_55px_-28px_rgba(0,0,0,0.8)] overflow-hidden flex flex-col">
                  <div className="flex items-center justify-between mb-3 shrink-0 gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-white">
                        Source Document Viewer
                      </h3>
                      <p className="text-[11px] text-slate-500">
                        Review uploaded source documents and page references
                      </p>
                    </div>

                    {activePage && (
                      <span className="shrink-0 rounded-lg bg-indigo-950/80 px-2.5 py-1 text-[10px] font-bold text-cyan-300 border border-indigo-700/60 font-mono">
                        Page {activePage}
                      </span>
                    )}
                  </div>

                  <div className="flex-1 min-h-0 overflow-hidden">
                    <PDFViewer
                      activeQuote={activeQuote}
                      activePage={activePage}
                      uploadedPDFs={uploadedPDFs}
                      selectedPDFId={selectedPDFId}
                      onSelectPDF={setSelectedPDFId}
                    />
                  </div>
                </div>
              </div>

              {/* CRITERIA CHECKLIST */}
              <div className="rounded-2xl border border-slate-700/70 bg-slate-900/80 backdrop-blur-xl p-4 sm:p-5 shadow-[0_18px_55px_-28px_rgba(0,0,0,0.8)] flex flex-col min-w-0 min-h-[720px] overflow-hidden">
                <div className="flex items-center justify-between pb-4 border-b border-slate-700/70 shrink-0 gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 shrink-0">
                        <ShieldCheck className="h-4 w-4" />
                      </span>

                      <div className="min-w-0">
                        <h3 className="text-sm font-bold text-white">
                          Criteria Review
                        </h3>
                        <p className="text-[11px] text-slate-500">
                          Demonstration checklist — verify against source records
                        </p>
                      </div>
                    </div>

                    <p className="mt-2 text-[10px] text-slate-500 font-mono truncate">
                      Policy reference: {data.policy_id}
                    </p>
                  </div>

                  <span className="shrink-0 rounded-full bg-slate-800 px-3 py-1.5 text-[10px] font-bold text-cyan-300 border border-slate-700">
                    {data.criteria_checklist.filter(
                      (criterion) => criterion.status === "SATISFIED"
                    ).length}{" "}
                    / {data.criteria_checklist.length} demo-marked
                  </span>
                </div>

                <div className="flex-1 overflow-y-auto overscroll-contain pt-4 pr-1 min-h-0">
                  <CriteriaChecklist
                    criteria={data.criteria_checklist}
                    onSelectQuote={handleSelectQuote}
                    onToggleVerify={handleToggleVerify}
                    evidenceResults={evidenceResults}
                  />
                </div>
              </div>

              {/* APPEAL DRAFT */}
              <div className="rounded-2xl border border-slate-700/70 bg-slate-900/80 backdrop-blur-xl p-4 sm:p-5 shadow-[0_18px_55px_-28px_rgba(0,0,0,0.8)] flex flex-col min-w-0 min-h-[720px] overflow-hidden">
                <div className="flex items-center justify-between pb-4 border-b border-slate-700/70 shrink-0 gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shrink-0">
                        <FileText className="h-4 w-4" />
                      </span>

                      <div className="min-w-0">
                        <h3 className="text-sm font-bold text-white">
                          Appeal Draft
                        </h3>
                        <p className="text-[11px] text-slate-500">
                          Generated from case metadata — review required
                        </p>
                      </div>
                    </div>

                    <p className="mt-2 text-[10px] text-slate-500 font-mono truncate">
                      {data.cpt_code} &bull; {data.icd10_code}
                    </p>
                  </div>

                  <span className="shrink-0 rounded-full bg-amber-950/70 px-3 py-1.5 text-[10px] font-bold text-amber-300 border border-amber-500/30">
                    Draft Only
                  </span>
                </div>

                <div className="flex-1 overflow-y-auto overscroll-contain pt-4 pr-1 min-h-0">
                  <AppealLetterView
  key={data.case_id}
  appeal={appealDraft}
  evidenceResults={evidenceResults}
  onSelectQuote={handleSelectQuote}
/>
                </div>
              </div>
            </section>
          </div>
        )}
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
                <label className="font-bold text-slate-300">
                  Patient:
                </label>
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
                This is only a reminder draft based on the demonstration
                checklist. It does not create, authorize, or transmit a
                clinical order. A qualified clinician must determine the
                appropriate action.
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
    </main>
  );
}
