
"use client";

import React, { useMemo, useState } from "react";
import {
  Users,
  AlertTriangle,
  CheckCircle2,
  Clock,
  PlusCircle,
  FileText,
  Search,
  ShieldCheck,
  ChevronRight,
  X,
  Info,
} from "lucide-react";

interface PatientQueueProps {
  onSelectPatient: (caseKey: string) => void;
}

type QueueStatus = "ACTION_REQUIRED" | "READY_FOR_APPEAL" | "IN_REVIEW";

interface QueueItem {
  key: string;
  id: string;
  name: string;
  initials: string;
  specialty: string;
  procedure: string;
  insurer: string;
  status: QueueStatus;
  reviewNote: string;
  date: string;
}

const QUEUE_ITEMS: QueueItem[] = [
  {
    key: "case_01",
    id: "AUTH-2026-9921",
    name: "Sarah Jenkins",
    initials: "SJ",
    specialty: "Orthopedic Spine",
    procedure: "Lumbar Spinal Fusion",
    insurer: "Aetna Commercial",
    status: "ACTION_REQUIRED",
    reviewNote: "Review supporting clinical documentation and policy requirements",
    date: "2026-11-28",
  },
  {
    key: "case_02",
    id: "AUTH-2026-4491",
    name: "Marcus Vance",
    initials: "MV",
    specialty: "Rheumatology",
    procedure: "Humira (Adalimumab)",
    insurer: "UnitedHealthcare",
    status: "READY_FOR_APPEAL",
    reviewNote: "Candidate for clinician review before appeal submission",
    date: "2026-11-27",
  },
  {
    key: "case_03",
    id: "AUTH-2026-6102",
    name: "David Chen",
    initials: "DC",
    specialty: "Interventional Cardiology",
    procedure: "Left Heart Catheterization",
    insurer: "Cigna Healthcare",
    status: "ACTION_REQUIRED",
    reviewNote: "Additional documentation may be needed; verify against the source policy",
    date: "2026-11-26",
  },
  {
    key: "case_04",
    id: "AUTH-2026-8812",
    name: "Elena Rostova",
    initials: "ER",
    specialty: "Neurology",
    procedure: "Cranial MRI with Contrast",
    insurer: "BlueCross BlueShield",
    status: "IN_REVIEW",
    reviewNote: "Documentation review is pending",
    date: "2026-11-28",
  },
];

const STATUS_CONFIG: Record<
  QueueStatus,
  { label: string; className: string; icon: React.ElementType }
> = {
  ACTION_REQUIRED: {
    label: "Action Required",
    className: "border-amber-500/30 bg-amber-500/10 text-amber-300",
    icon: AlertTriangle,
  },
  READY_FOR_APPEAL: {
    label: "Ready for Review",
    className: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
    icon: CheckCircle2,
  },
  IN_REVIEW: {
    label: "In Review",
    className: "border-slate-600 bg-slate-800/70 text-slate-300",
    icon: Clock,
  },
};

export const PatientQueueView: React.FC<PatientQueueProps> = ({
  onSelectPatient,
}) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [showNewIntakeModal, setShowNewIntakeModal] = useState(false);
  const [newPatientName, setNewPatientName] = useState("");
  const [newProcedure, setNewProcedure] = useState("Lumbar Spinal Fusion");

  const counts = useMemo(
    () => ({
      all: QUEUE_ITEMS.length,
      action: QUEUE_ITEMS.filter((item) => item.status === "ACTION_REQUIRED").length,
      ready: QUEUE_ITEMS.filter((item) => item.status === "READY_FOR_APPEAL").length,
      review: QUEUE_ITEMS.filter((item) => item.status === "IN_REVIEW").length,
    }),
    []
  );

  const filteredItems = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();

    return QUEUE_ITEMS.filter((item) => {
      const matchesSearch =
        !query ||
        item.name.toLowerCase().includes(query) ||
        item.procedure.toLowerCase().includes(query) ||
        item.insurer.toLowerCase().includes(query) ||
        item.id.toLowerCase().includes(query) ||
        item.specialty.toLowerCase().includes(query);

      const matchesStatus =
        statusFilter === "ALL" || item.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [searchTerm, statusFilter]);

  const handleCreateIntake = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    // This demo intake does not create a patient record.
    // It opens the existing sample workspace for demonstration.
    setShowNewIntakeModal(false);
    setNewPatientName("");
    setNewProcedure("Lumbar Spinal Fusion");
    onSelectPatient("case_01");
  };

  return (
    <div className="space-y-6 text-slate-100">
      {/* Header */}
      <section className="rounded-2xl border border-slate-800 bg-[#0F172A]/90 p-5 shadow-xl sm:p-6">
        <div className="flex flex-col justify-between gap-5 xl:flex-row xl:items-center">
          <div>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-indigo-500/30 bg-indigo-500/10 text-cyan-400">
                <Users className="h-5 w-5" />
              </div>

              <div>
                <h2 className="text-xl font-black tracking-tight text-white">
                  Prior Authorization Queue
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  Review sample cases and open them in the MedAuth workspace.
                </p>
              </div>
            </div>

            <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-amber-500/20 bg-amber-500/5 px-3 py-1.5 text-[11px] text-amber-300">
              <Info className="h-3.5 w-3.5" />
              Illustrative demo data · No live EHR or payer connection
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative min-w-0 sm:w-64">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Search patients or claims..."
                aria-label="Search patients or claims"
                className="w-full rounded-xl border border-slate-700 bg-slate-900 py-2.5 pl-9 pr-3 text-xs text-white outline-none transition placeholder:text-slate-500 focus:border-cyan-500"
              />
            </div>

            <button
              type="button"
              onClick={() => setShowNewIntakeModal(true)}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-600 px-4 py-2.5 text-xs font-bold text-white shadow-lg shadow-indigo-950/30 transition hover:brightness-110"
            >
              <PlusCircle className="h-4 w-4" />
              New Patient Intake
            </button>
          </div>
        </div>
      </section>

      {/* Summary Cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-slate-800 bg-[#0F172A]/90 p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400">
              Total Demo Cases
            </span>
            <Users className="h-4 w-4 text-indigo-400" />
          </div>
          <p className="mt-3 text-3xl font-black text-white tabular-nums">
            {counts.all}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Cases in the sample queue
          </p>
        </div>

        <div className="rounded-2xl border border-amber-500/20 bg-amber-500/[0.04] p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-amber-300">
              Action Required
            </span>
            <AlertTriangle className="h-4 w-4 text-amber-400" />
          </div>
          <p className="mt-3 text-3xl font-black text-white tabular-nums">
            {counts.action}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Cases requiring further review
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/[0.04] p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-emerald-300">
              Ready for Review
            </span>
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="mt-3 text-3xl font-black text-white tabular-nums">
            {counts.ready}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Candidate cases awaiting human review
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-[#0F172A]/90 p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400">
              In Review
            </span>
            <Clock className="h-4 w-4 text-cyan-400" />
          </div>
          <p className="mt-3 text-3xl font-black text-white tabular-nums">
            {counts.review}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Cases with review pending
          </p>
        </div>
      </section>

      {/* Filters */}
      <section className="flex flex-wrap items-center gap-2">
        {[
          { value: "ALL", label: `All Cases (${counts.all})` },
          { value: "ACTION_REQUIRED", label: `Action Required (${counts.action})` },
          { value: "READY_FOR_APPEAL", label: `Ready for Review (${counts.ready})` },
          { value: "IN_REVIEW", label: `In Review (${counts.review})` },
        ].map((filter) => {
          const active = statusFilter === filter.value;

          return (
            <button
              key={filter.value}
              type="button"
              onClick={() => setStatusFilter(filter.value)}
              className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                active
                  ? "border-indigo-500/40 bg-indigo-500/15 text-indigo-200"
                  : "border-slate-800 bg-slate-900/70 text-slate-400 hover:border-slate-600 hover:text-white"
              }`}
            >
              {filter.label}
            </button>
          );
        })}
      </section>

      {/* Queue */}
      <section className="overflow-hidden rounded-2xl border border-slate-800 bg-[#0F172A]/90 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 px-5 py-4">
          <div>
            <h3 className="text-sm font-bold text-white">Case Overview</h3>
            <p className="mt-1 text-xs text-slate-500">
              Select a case to open its review workspace.
            </p>
          </div>

          <span className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] text-slate-400">
            {filteredItems.length} of {counts.all} cases
          </span>
        </div>

        {filteredItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-5 py-14 text-center">
            <Search className="h-8 w-8 text-slate-600" />
            <h4 className="mt-3 text-sm font-semibold text-slate-300">
              No matching cases
            </h4>
            <p className="mt-1 text-xs text-slate-500">
              Try another search term or change the status filter.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchTerm("");
                setStatusFilter("ALL");
              }}
              className="mt-4 rounded-lg border border-slate-700 px-3 py-2 text-xs font-semibold text-slate-300 transition hover:bg-slate-800"
            >
              Clear filters
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left">
              <thead className="bg-slate-950/60 text-[10px] uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-4 font-semibold">Patient / Claim</th>
                  <th className="px-5 py-4 font-semibold">Procedure</th>
                  <th className="px-5 py-4 font-semibold">Payer</th>
                  <th className="px-5 py-4 font-semibold">Review Status</th>
                  <th className="px-5 py-4 font-semibold">Received</th>
                  <th className="px-5 py-4 text-right font-semibold">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-800/80">
                {filteredItems.map((item) => {
                  const status = STATUS_CONFIG[item.status];
                  const StatusIcon = status.icon;

                  return (
                    <tr
                      key={item.key}
                      className="transition hover:bg-slate-800/30"
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-indigo-500/20 bg-indigo-500/10 text-xs font-black text-indigo-300">
                            {item.initials}
                          </div>

                          <div>
                            <p className="text-sm font-semibold text-white">
                              {item.name}
                            </p>
                            <p className="mt-1 font-mono text-[10px] text-slate-500">
                              {item.id}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-4">
                        <p className="max-w-[220px] text-xs font-semibold text-slate-200">
                          {item.procedure}
                        </p>
                        <p className="mt-1 text-[11px] text-slate-500">
                          {item.specialty}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <p className="text-xs text-slate-300">
                          {item.insurer}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <div className="space-y-2">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-semibold ${status.className}`}
                          >
                            <StatusIcon className="h-3 w-3" />
                            {status.label}
                          </span>
                          <p className="max-w-[230px] text-[10px] leading-relaxed text-slate-500">
                            {item.reviewNote}
                          </p>
                        </div>
                      </td>

                      <td className="px-5 py-4">
                        <span className="text-xs text-slate-400">
                          {item.date}
                        </span>
                      </td>

                      <td className="px-5 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => onSelectPatient(item.key)}
                          className="inline-flex items-center gap-2 rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-3 py-2 text-[11px] font-bold text-indigo-200 transition hover:border-indigo-400/50 hover:bg-indigo-500/20"
                        >
                          Open Case
                          <ChevronRight className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex items-start gap-2 border-t border-slate-800 bg-slate-950/30 px-5 py-3">
          <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan-500" />
          <p className="text-[10px] leading-relaxed text-slate-500">
            Demo queue only. Case statuses are illustrative and do not represent
            live insurance decisions, verified clinical findings, or submitted
            appeals. A qualified reviewer must validate source documents and
            policy requirements.
          </p>
        </div>
      </section>

      {/* New Intake Modal */}
      {showNewIntakeModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setShowNewIntakeModal(false);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="new-intake-title"
            className="w-full max-w-md rounded-2xl border border-slate-700 bg-[#0F172A] p-6 text-slate-200 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div>
                <h3
                  id="new-intake-title"
                  className="text-base font-bold text-white"
                >
                  New Patient Intake
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  Demonstration intake preview
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowNewIntakeModal(false)}
                aria-label="Close intake dialog"
                className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-800 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateIntake} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="new-patient-name"
                  className="block text-xs font-semibold text-slate-300"
                >
                  Patient Name
                </label>
                <input
                  id="new-patient-name"
                  type="text"
                  required
                  value={newPatientName}
                  onChange={(event) => setNewPatientName(event.target.value)}
                  placeholder="Enter patient name"
                  className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2.5 text-xs text-white outline-none transition placeholder:text-slate-500 focus:border-cyan-500"
                />
              </div>

              <div>
                <label
                  htmlFor="new-patient-procedure"
                  className="block text-xs font-semibold text-slate-300"
                >
                  Procedure or Treatment
                </label>
                <select
                  id="new-patient-procedure"
                  value={newProcedure}
                  onChange={(event) => setNewProcedure(event.target.value)}
                  className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2.5 text-xs text-white outline-none transition focus:border-cyan-500"
                >
                  <option value="Lumbar Spinal Fusion">
                    Lumbar Spinal Fusion
                  </option>
                  <option value="Humira Adalimumab">
                    Humira (Adalimumab)
                  </option>
                  <option value="Heart Catheterization">
                    Heart Catheterization
                  </option>
                </select>
              </div>

              <div className="rounded-xl border border-dashed border-slate-700 bg-slate-900/60 p-4">
                <FileText className="mx-auto h-7 w-7 text-cyan-400" />
                <p className="mt-2 text-center text-xs font-semibold text-white">
                  Document upload
                </p>
                <p className="mt-1 text-center text-[11px] leading-relaxed text-slate-500">
                  Upload clinical records and denial PDFs from the workstation
                  after opening a case. This preview does not upload or save files.
                </p>
              </div>

              <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-3">
                <p className="text-[11px] leading-relaxed text-amber-200/90">
                  This is a demo shortcut, not a live patient-record creation
                  workflow. Continuing opens the existing sample workspace.
                </p>
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowNewIntakeModal(false)}
                  className="rounded-xl px-4 py-2.5 text-xs font-semibold text-slate-400 transition hover:bg-slate-800 hover:text-white"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-600 px-4 py-2.5 text-xs font-bold text-white shadow-lg shadow-indigo-950/30 transition hover:brightness-110"
                >
                  Open Demo Workspace
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
