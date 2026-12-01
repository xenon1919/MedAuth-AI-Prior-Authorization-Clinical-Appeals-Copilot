
import { AuditCaseData } from "@/types/audit";

export const SAMPLE_CASES: Record<string, AuditCaseData> = {
  case_01: {
    case_id: "AUTH-2026-9921",
    patient_name: "Sarah Jenkins",
    patient_dob: "1978-04-12",
    procedure: "Lumbar Spinal Fusion",
    cpt_code: "22612",
    icd10_code: "M43.16",
    insurer: "Aetna Commercial",
    policy_id: "CPB #0016",
    overall_status: "ACTION_REQUIRED",

    criteria_checklist: [
      {
        id: "sarah-1",
        rule: "Documented conservative treatment, including physical therapy, before surgery.",
        status: "SATISFIED",
        quote:
          "Patient completed eight weeks of physical therapy with persistent symptoms.",
        page: 1,
        verified: false,
      },
      {
        id: "sarah-2",
        rule: "Imaging evidence supporting the proposed spinal procedure.",
        status: "SATISFIED",
        quote:
          "MRI demonstrates grade II anterolisthesis at the affected level.",
        page: 1,
        verified: false,
      },
      {
        id: "sarah-3",
        rule: "Required dynamic flexion and extension imaging.",
        status: "GAP_DETECTED",
        quote: null,
        page: null,
        action_needed:
          "Confirm whether updated flexion and extension imaging is available and clinically indicated.",
        verified: false,
      },
    ],

    appeal_letter: {
      date: "",
      recipient: "Aetna Commercial — Prior Authorization Review Department",
      subject: "Request for Reconsideration — AUTH-2026-9921",
      body_markdown:
        "Demonstration appeal draft. Verify all clinical information against original records before submission.",
    },
  },

  case_02: {
    case_id: "AUTH-2026-4491",
    patient_name: "Marcus Vance",
    patient_dob: "1982-08-24",
    procedure: "Humira Biologic Therapy",
    cpt_code: "J0135",
    icd10_code: "M06.9",
    insurer: "UnitedHealthcare",
    policy_id: "Policy 042",
    overall_status: "READY_FOR_APPEAL",

    criteria_checklist: [
      {
        id: "marcus-1",
        rule: "Documented inadequate response to conventional disease-modifying therapy.",
        status: "SATISFIED",
        quote:
          "Patient has persistent symptoms despite documented conventional therapy.",
        page: 1,
        verified: false,
      },
      {
        id: "marcus-2",
        rule: "Required tuberculosis screening before biologic therapy.",
        status: "SATISFIED",
        quote:
          "Tuberculosis screening result is documented in the case record.",
        page: 1,
        verified: false,
      },
      {
        id: "marcus-3",
        rule: "Documentation from the treating specialist.",
        status: "SATISFIED",
        quote:
          "Treating specialist documentation is referenced in the case record.",
        page: 1,
        verified: false,
      },
    ],

    appeal_letter: {
      date: "",
      recipient:
        "UnitedHealthcare — Prior Authorization Review Department",
      subject: "Request for Reconsideration — AUTH-2026-4491",
      body_markdown:
        "Demonstration appeal draft. Verify all clinical information against original records before submission.",
    },
  },

  case_03: {
    case_id: "AUTH-2026-6102",
    patient_name: "David Chen",
    patient_dob: "1965-11-03",
    procedure: "Diagnostic Heart Catheterization",
    cpt_code: "93458",
    icd10_code: "I20.9",
    insurer: "Cigna",
    policy_id: "Policy 0189",
    overall_status: "ACTION_REQUIRED",

    criteria_checklist: [
      {
        id: "david-1",
        rule: "Documented angina symptoms despite appropriate medical therapy.",
        status: "SATISFIED",
        quote:
          "Patient reports persistent angina symptoms despite medical therapy.",
        page: 1,
        verified: false,
      },
      {
        id: "david-2",
        rule: "Supporting non-invasive cardiac imaging findings.",
        status: "SATISFIED",
        quote:
          "Stress imaging report documents a reversible perfusion defect.",
        page: 1,
        verified: false,
      },
      {
        id: "david-3",
        rule: "Required renal function documentation before the procedure.",
        status: "GAP_DETECTED",
        quote: null,
        page: null,
        action_needed:
          "Confirm availability of current renal function results and obtain clinician review.",
        verified: false,
      },
    ],

    appeal_letter: {
      date: "",
      recipient: "Cigna — Prior Authorization Review Department",
      subject: "Request for Reconsideration — AUTH-2026-6102",
      body_markdown:
        "Demonstration appeal draft. Verify all clinical information against original records before submission.",
    },
  },
};
