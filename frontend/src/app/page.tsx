
"use client";

import React, { useState } from "react";
import {
  Header,
  ActiveTab,
} from "@/components/Header";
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
  Clock,
  DollarSign,
  ShieldCheck,
  UserCheck,
  Send,
  X,
  CheckCircle2,
  FileText,
} from "lucide-react";

type EvidenceResults = ReturnType<typeof searchEvidence>[];

export default function Home() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("workstation");
  const [selectedCaseKey, setSelectedCaseKey] = useState<string>("case_01");

  // Preserve case-specific state, including clinician verification.
  const [caseData, setCaseData] = useState<Record<string, AuditCaseData>>(
    () => ({ ...SAMPLE_CASES })
  );

  const [data, setData] = useState<AuditCaseData>(SAMPLE_CASES.case_01);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [showProgressModal, setShowProgressModal] = useState(false);

  const [uploadedPDFs, setUploadedPDFs] = useState<UploadedPDF[]>([]);
  const [selectedPDFId, setSelectedPDFId] = useState<string | null>(null);
  const [evidenceResults, setEvidenceResults] = useState<EvidenceResults>([]);
  const [activeQuote, setActiveQuote] = useState<string | null>(
    "Patient completed 8 weeks of formal physical therapy (twice weekly) focusing on core stabilization without sustained functional improvement."
  );
  const [activePage, setActivePage] = useState<number | null>(1);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [showOrderModal, setShowOrderModal] = useState(false);
  const [orderDrafted, setOrderDrafted] = useState(false);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((current) => (current === msg ? null : current));
    }, 4000);
  };

  // Switch patient case while preserving case-specific review state.
  const handleSelectCase = (caseKey: string) => {
    setSelectedCaseKey(caseKey);

    const selected =
      caseData[caseKey] ||
      SAMPLE_CASES[caseKey] ||
      SAMPLE_CASES.case_01;

    setData(selected);
    setOrderDrafted(false);

    const firstSatisfied = selected.criteria_checklist.find(
      (c) => c.status === "SATISFIED" && c.quote
    );

    if (firstSatisfied?.quote) {
      setActiveQuote(firstSatisfied.quote);
      setActivePage(firstSatisfied.page || 1);
    } else {
      setActiveQuote(null);
      setActivePage(null);
    }

    showToast(
      `Loaded ${selected.patient_name} (${selected.specialty || selected.procedure.slice(0, 20)})`
    );
  };

  // Switch to workstation with a specific case from queue.
  const handleQueueSelect = (caseKey: string) => {
    handleSelectCase(caseKey);
    setActiveTab("workstation");
  };

  // Upload files handler.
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
    }

    showToast(`${documents.length} document(s) uploaded. Ready for AI audit.`);
  };

  // Quote selector.
 const handleSelectQuote = (quote: string, page: number) => {
  const normalizeText = (text: string) =>
    text
      .toLowerCase()
      .replace(/\s+/g, " ")
      .replace(/[^\w\s]/g, "")
      .trim();

  const normalizedQuote = normalizeText(quote);

  if (!normalizedQuote) {
    showToast("Evidence quote is empty. Unable to navigate.");
    return;
  }

  // Search all uploaded PDFs for the evidence quote
  const matchingDocument = uploadedPDFs.find((document) =>
    document.extractedPages.some((extractedPage) => {
      const normalizedPageText = normalizeText(
        extractedPage.text || ""
      );

      return normalizedPageText.includes(normalizedQuote);
    })
  );

  if (matchingDocument) {
    const matchingPage = matchingDocument.extractedPages.find(
      (extractedPage) =>
        normalizeText(extractedPage.text || "").includes(
          normalizedQuote
        )
    );

    // Switch to the PDF containing the evidence
    setSelectedPDFId(matchingDocument.id);

    setActiveQuote(quote);

    setActivePage(
      matchingPage?.pageNumber ?? page
    );

    showToast(
      `Evidence found in ${matchingDocument.filename}, Page ${
        matchingPage?.pageNumber ?? page
      }`
    );

    return;
  }

  // Fallback when evidence cannot be found in uploaded documents
  setActiveQuote(quote);
  setActivePage(page);

  showToast(
    uploadedPDFs.length > 0
      ? "Exact evidence match not found in uploaded PDFs. Showing the cited page in the current viewer."
      : `Showing demonstration citation on Page ${page}`
  );
};

  // Clinician verification: preserve original toggle logic and store per case.
  const handleToggleVerify = (id: string) => {
    const criterionExists = data.criteria_checklist.some(
      (criterion) => criterion.id === id
    );

    if (!criterionExists) return;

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

  // Trigger audit simulation with modal.
  const handleRunAudit = () => {
    setShowProgressModal(true);
  };

  const handleAuditComplete = () => {
    setShowProgressModal(false);

    // This demo only performs local keyword retrieval on uploaded documents.
    if (uploadedPDFs.length > 0) {
      try {
        const results = data.criteria_checklist.map((criterion) =>
          searchEvidence(criterion.id, criterion.rule, uploadedPDFs)
        );

        setEvidenceResults(results);
      } catch (err) {
        console.error(err);
      }
    }

    showToast(
      uploadedPDFs.length > 0
        ? "Local keyword review complete. Potential matches need manual review; no AI audit or policy determination was performed."
        : "Audit simulation complete. No AI audit, policy determination, or external service was performed."
    );
  };

  const handleSendPhysicianOrder = (e: React.FormEvent) => {
    e.preventDefault();
    setShowOrderModal(false);
    setOrderDrafted(true);

    showToast(
      "Order marked as a draft in this demo. Nothing was sent to a physician, EHR, or fax service."
    );
  };

  // Check for any detected gaps in current case.
  const detectedGap = data.criteria_checklist.find(
    (c) => c.status === "GAP_DETECTED"
  );

  return (
    <main className="min-h-screen subtle-mesh-bg flex flex-col font-sans text-slate-100 antialiased">
      {/* Top Application Header */}
      <Header
        data={data}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
      />

      {/* Main Content Area */}
      <div className="flex-1 max-w-[1780px] w-full mx-auto px-3 py-3 sm:px-5">
        {/* VIEW 1: PATIENT QUEUE */}
        {activeTab === "queue" && (
          <PatientQueueView onSelectPatient={handleQueueSelect} />
        )}

        {/* VIEW 2: EXECUTIVE ANALYTICS */}
        {activeTab === "analytics" && <AnalyticsView />}

        {/* VIEW 3: PAYER GUIDELINES */}
        {activeTab === "policies" && <PayerGuidelinesView />}

        {/* VIEW 4: CLINICAL WORKSTATION */}
        {activeTab === "workstation" && (
          <div className="space-y-3">
            {/* 1. CLINICAL CASE SELECTOR */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800/90 bg-[#0F172A]/85 backdrop-blur-xl p-3 shadow-xl">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider pl-1 font-mono">
                  Patient Cases:
                </span>

                <button
                  type="button"
                  onClick={() => handleSelectCase("case_01")}
                  className={`flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition shadow-md ${
                    selectedCaseKey === "case_01"
                      ? "bg-gradient-to-r from-indigo-950 via-slate-900 to-slate-900 text-white border-2 border-indigo-500 ring-2 ring-indigo-500/20"
                      : "bg-slate-900/80 text-slate-300 hover:bg-slate-800/80 border border-slate-800"
                  }`}
                >
                  <span className="h-2 w-2 rounded-full bg-amber-400 animate-pulse" />
                  Sarah Jenkins (Spine Fusion)
                  <span className="text-[10px] text-indigo-300 font-mono">
                    Aetna CPB #0016
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSelectCase("case_02")}
                  className={`flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition shadow-md ${
                    selectedCaseKey === "case_02"
                      ? "bg-gradient-to-r from-indigo-950 via-slate-900 to-slate-900 text-white border-2 border-indigo-500 ring-2 ring-indigo-500/20"
                      : "bg-slate-900/80 text-slate-300 hover:bg-slate-800/80 border border-slate-800"
                  }`}
                >
                  <span className="h-2 w-2 rounded-full bg-emerald-400" />
                  Marcus Vance (Humira Biologic)
                  <span className="text-[10px] text-cyan-300 font-mono">
                    UHC Policy #042
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSelectCase("case_03")}
                  className={`flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition shadow-md ${
                    selectedCaseKey === "case_03"
                      ? "bg-gradient-to-r from-indigo-950 via-slate-900 to-slate-900 text-white border-2 border-indigo-500 ring-2 ring-indigo-500/20"
                      : "bg-slate-900/80 text-slate-300 hover:bg-slate-800/80 border border-slate-800"
                  }`}
                >
                  <span className="h-2 w-2 rounded-full bg-amber-400" />
                  David Chen (Heart Cath)
                  <span className="text-[10px] text-indigo-300 font-mono">
                    Cigna CPB #0189
                  </span>
                </button>
              </div>

              {/* Quick Action Button */}
              <button
                type="button"
                onClick={handleRunAudit}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 via-indigo-500 to-cyan-500 px-4 py-2 text-xs font-bold text-white shadow-lg shadow-indigo-500/30 hover:from-indigo-700 hover:to-cyan-600 transition"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Run AI Criteria Audit
              </button>
            </div>

            {/* 2. CLINICAL ROI & DESKILLING IMPACT RIBBON */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {/* Card 1: Speed */}
              <div className="flex items-center gap-3 rounded-2xl border border-cyan-800/40 bg-gradient-to-br from-cyan-950/30 to-slate-900/80 p-3 shadow-lg">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/20 text-cyan-400 shrink-0 border border-cyan-500/30">
                  <Clock className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] font-bold text-cyan-400 uppercase tracking-wider leading-none">
                    Turnaround Speed
                  </p>
                  <p className="mt-1 text-sm font-black text-white">
                    42s{" "}
                    <span className="text-[10px] text-emerald-400 font-bold">
                      (-98.4%)
                    </span>
                  </p>
                </div>
              </div>

              {/* Card 2: Cost */}
              <div className="flex items-center gap-3 rounded-2xl border border-emerald-800/40 bg-gradient-to-br from-emerald-950/30 to-slate-900/80 p-3 shadow-lg">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-400 shrink-0 border border-emerald-500/30">
                  <DollarSign className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider leading-none">
                    Cost per Claim
                  </p>
                  <p className="mt-1 text-sm font-black text-white">
                    $0.35{" "}
                    <span className="text-[10px] text-emerald-300 font-bold">
                      (was $65.00)
                    </span>
                  </p>
                </div>
              </div>

              {/* Card 3: Zero Hallucination */}
              <div className="flex items-center gap-3 rounded-2xl border border-purple-800/40 bg-gradient-to-br from-purple-950/30 to-slate-900/80 p-3 shadow-lg">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-500/20 text-purple-400 shrink-0 border border-purple-500/30">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] font-bold text-purple-400 uppercase tracking-wider leading-none">
                    Zero Hallucination
                  </p>
                  <p className="mt-1 text-sm font-black text-white">
                    100% Grounded
                  </p>
                </div>
              </div>

              {/* Card 4: C1 Deskilling */}
              <div className="flex items-center gap-3 rounded-2xl border border-indigo-700/50 bg-gradient-to-br from-indigo-950/40 to-slate-900/80 p-3 shadow-lg">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white shrink-0 shadow-md shadow-indigo-600/30">
                  <UserCheck className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] font-bold text-indigo-300 uppercase tracking-wider leading-none">
                    C1 Deskilling Factor
                  </p>
                  <p className="mt-1 text-sm font-black text-white">
                    $85/hr &rarr; $15/hr
                  </p>
                </div>
              </div>
            </div>

            {/* 3. PROACTIVE GAP REMEDIATION BANNER */}
            {detectedGap && detectedGap.action_needed && (
              <div className="rounded-2xl border border-amber-600/50 bg-gradient-to-r from-amber-950/40 via-orange-950/30 to-amber-950/40 p-4 shadow-xl flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-tr from-amber-500 to-orange-500 text-slate-950 font-black shrink-0 mt-0.5 shadow-md shadow-amber-500/20">
                    <AlertTriangle className="h-5 w-5" />
                  </span>

                  <div>
                    <h4 className="text-xs font-black text-amber-300 uppercase tracking-wider">
                      Proactive Remediation Alert: Documentation Gap Flagged
                    </h4>
                    <p className="mt-0.5 text-xs text-amber-100">
                      <strong>Requirement:</strong> {detectedGap.rule}
                    </p>
                    <p className="mt-0.5 text-xs text-amber-300/90 font-medium">
                      &bull; {detectedGap.action_needed}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowOrderModal(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-4 py-2 text-xs font-black text-slate-950 hover:from-amber-400 hover:to-orange-400 shadow-md shadow-amber-500/20 transition"
                  >
                    <Send className="h-3.5 w-3.5" />
                    {orderDrafted
                      ? "Order Drafted in Demo"
                      : "Draft Order for Physician Review"}
                  </button>
                </div>
              </div>
            )}

            {/* 4. THREE-PANE CLINICAL WORKSPACE */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 h-[calc(100vh-270px)] min-h-[640px]">
              {/* PANE 1: LEFT - Document Intake & Source PDF Viewer */}
              <div className="lg:col-span-4 flex flex-col gap-3 h-full">
                {/* Upload & Dropzone */}
                <div className="rounded-2xl border border-slate-800/90 bg-[#0F172A]/85 backdrop-blur-xl p-3 shadow-xl shrink-0">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                      <FileText className="h-3.5 w-3.5 text-cyan-400" />
                      Document Intake
                    </h3>
                    <span className="text-[11px] text-slate-400 font-mono">
                      {uploadedPDFs.length} uploaded
                    </span>
                  </div>

                  <IntakeDropzone onFilesAdded={handleFilesAdded} />
                </div>

                {/* Interactive PDF Canvas Viewer */}
                <div className="flex-1 rounded-2xl border border-slate-800/90 bg-[#0F172A]/85 backdrop-blur-xl p-3 shadow-xl overflow-hidden flex flex-col min-h-0">
                  <div className="flex items-center justify-between mb-2 shrink-0">
                    <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                      Source Document Viewer
                    </h3>

                    {activePage && (
                      <span className="rounded-md bg-indigo-950/80 px-2 py-0.5 text-[11px] font-bold text-cyan-300 border border-indigo-700/60 font-mono">
                        Page {activePage} highlighted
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

              {/* PANE 2: CENTER - Policy Criteria Logic Tree */}
              <div className="lg:col-span-4 rounded-2xl border border-slate-800/90 bg-[#0F172A]/85 backdrop-blur-xl p-4 shadow-xl flex flex-col h-full overflow-hidden">
                <div className="flex items-center justify-between pb-3 border-b border-slate-800 shrink-0">
                  <div>
                    <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                      Policy Criteria Logic Tree
                    </h3>
                    <p className="text-[11px] text-slate-400 font-mono">
                      {data.policy_id}
                    </p>
                  </div>

                  <span className="rounded-full bg-slate-800 px-2.5 py-0.5 text-[11px] font-bold text-cyan-300 border border-slate-700">
                    {
                      data.criteria_checklist.filter(
                        (c) => c.status === "SATISFIED"
                      ).length
                    }{" "}
                    / {data.criteria_checklist.length} Met
                  </span>
                </div>

                <div className="flex-1 overflow-y-auto pt-3 pr-1">
                  <CriteriaChecklist
                    criteria={data.criteria_checklist}
                    onSelectQuote={handleSelectQuote}
                    onToggleVerify={handleToggleVerify}
                  />
                </div>
              </div>

              {/* PANE 3: RIGHT - CMS Appeal Packet */}
              <div className="lg:col-span-4 rounded-2xl border border-slate-800/90 bg-[#0F172A]/85 backdrop-blur-xl p-4 shadow-xl flex flex-col h-full overflow-hidden">
                <div className="flex items-center justify-between pb-3 border-b border-slate-800 shrink-0">
                  <div>
                    <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                      CMS Appeal Packet
                    </h3>
                    <p className="text-[11px] text-slate-400 font-mono">
                      {data.cpt_code} &bull; {data.icd10_code}
                    </p>
                  </div>

                  <span className="rounded-full bg-emerald-950/80 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300 border border-emerald-500/40">
                    Ready to Export
                  </span>
                </div>

                <div className="flex-1 overflow-y-auto pt-3 pr-1">
                  <AppealLetterView appeal={data.appeal_letter} />
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Interactive Physician Order Remediation Modal */}
      {showOrderModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg rounded-2xl bg-[#0F172A] p-6 shadow-2xl border border-slate-700 text-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500/20 text-amber-400 border border-amber-500/30">
                  <Send className="h-4 w-4" />
                </span>

                <div>
                  <h3 className="text-base font-bold text-white">
                    Physician Order Draft
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Demo only — review and send through your approved workflow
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
                  Attending Physician:
                </label>
                <input
                  type="text"
                  readOnly
                  value="Dr. Robert Vance, M.D. (Orthopedic Spine Surgery) - NPI: 1982736412"
                  className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-white font-semibold"
                />
              </div>

              <div>
                <label className="font-bold text-slate-300">Patient:</label>
                <input
                  type="text"
                  readOnly
                  value={`${data.patient_name} (DOB: 1978-04-12)`}
                  className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-white font-semibold"
                />
              </div>

              <div>
                <label className="font-bold text-amber-300">
                  Diagnostic Order Requested:
                </label>
                <input
                  type="text"
                  readOnly
                  value="CPT 72040: Dynamic Weight-Bearing Flexion/Extension Plain Radiographs (Lumbar Spine)"
                  className="mt-1 w-full rounded-xl border border-amber-500/50 bg-amber-950/40 px-3 py-2 text-amber-200 font-bold"
                />
              </div>

              <div>
                <label className="font-bold text-slate-300">
                  Clinical Justification for Payer CPB #0016:
                </label>
                <textarea
                  readOnly
                  rows={3}
                  value="Aetna Commercial Policy Bulletin #0016 requires dynamic plain radiographs demonstrating >= 4mm translatory slip or angular motion within 90 days prior to surgical fusion approval."
                  className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-slate-300 resize-none font-mono"
                />
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-slate-800">
                <span className="text-[11px] text-slate-400 font-mono">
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
                    Mark as Draft
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Floating Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-2xl bg-slate-900 px-4 py-3 text-xs font-semibold text-white shadow-2xl border border-slate-700 animate-in fade-in slide-in-from-bottom-2">
          <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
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

      {/* AI Audit Progress Modal */}
      <AuditProgressModal
        isOpen={showProgressModal}
        onComplete={handleAuditComplete}
      />
    </main>
  );
}
