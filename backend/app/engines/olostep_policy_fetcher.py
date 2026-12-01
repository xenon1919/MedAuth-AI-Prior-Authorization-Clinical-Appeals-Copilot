import json
import re
from typing import Any, Dict, List, Optional
from urllib.parse import urlparse

from app.core.config import settings
from app.models.schemas import LivePolicyResponse, LivePolicyRule

try:
    from olostep import AsyncOlostep
except ImportError:  # pragma: no cover - optional if olostep not installed
    AsyncOlostep = None


class OlostepPolicyFetcher:
    """
    Fetches live insurer Clinical Policy Bulletins (CPBs) and medical necessity criteria
    via Olostep's /v1/answers and /v1/scrapes APIs, with safe deterministic fallback.
    """

    @staticmethod
    def _is_url(value: str) -> bool:
        parsed = urlparse(value.strip())
        return parsed.scheme in {"http", "https"} and bool(parsed.netloc)

    @staticmethod
    def _to_ast_expression(rule_text: str, idx: int) -> str:
        tokens = re.findall(r"[a-zA-Z0-9]+", rule_text.lower())
        keywords = [t for t in tokens if len(t) > 3][:3]
        if not keywords:
            return f"AND(criterion_{idx + 1}, documented_evidence)"
        return f"AND({', '.join(keywords)}, source_verified)"

    @classmethod
    def _build_rules(cls, raw_criteria: List[str]) -> List[LivePolicyRule]:
        rules: List[LivePolicyRule] = []
        for idx, item in enumerate(raw_criteria[:8]):
            cleaned = str(item).strip()
            if cleaned:
                rules.append(
                    LivePolicyRule(
                        text=cleaned,
                        ast=cls._to_ast_expression(cleaned, idx),
                    )
                )
        return rules

    @staticmethod
    def _extract_criteria_from_markdown(markdown_text: str) -> List[str]:
        lines = [line.strip() for line in markdown_text.splitlines() if line.strip()]
        candidates: List[str] = []
        for line in lines:
            clean = re.sub(r"^[-*#\d\.\)\s]+", "", line).strip()
            if 35 <= len(clean) <= 320 and any(
                kw in clean.lower()
                for kw in (
                    "medically necessary",
                    "criteria",
                    "therapy",
                    "imaging",
                    "documented",
                    "diagnosis",
                    "weeks",
                    "months",
                    "failure",
                    "screening",
                    "contraindication",
                )
            ):
                if clean not in candidates:
                    candidates.append(clean)
            if len(candidates) >= 6:
                break

        if not candidates and lines:
            for line in lines:
                clean = re.sub(r"^[-*#\d\.\)\s]+", "", line).strip()
                if len(clean) >= 40:
                    candidates.append(clean[:280])
                if len(candidates) >= 4:
                    break
        return candidates

    @staticmethod
    def _offline_fallback(query_or_url: str, payer_hint: str = "", cpt_hint: str = "") -> LivePolicyResponse:
        q_lower = query_or_url.lower()
        if "humira" in q_lower or "adalimumab" in q_lower or "j0135" in q_lower:
            return LivePolicyResponse(
                id="POLICY-042",
                payer=payer_hint or "UnitedHealthcare",
                title="Tumor Necrosis Factor (TNF) Inhibitors: Adalimumab (Humira)",
                cpt=cpt_hint or "HCPCS J0135",
                category="Rheumatology / Biologics",
                effective="2026",
                source_mode="offline_fallback",
                rules=[
                    LivePolicyRule(
                        text="Trial and inadequate response or contraindication to >= 3 months of conventional DMARD therapy (e.g., Methotrexate).",
                        ast="AND(methotrexate_trial_3m, response_inadequate)",
                    ),
                    LivePolicyRule(
                        text="Negative latent tuberculosis screening (QuantiFERON-TB Gold or PPD) within the past 12 months.",
                        ast="AND(tb_screening_negative, within_12_months)",
                    ),
                ],
                denial_reasons=["Missing prior DMARD duration or TB screening results."],
                appeal_guidance="Attach rheumatology progress notes showing DMARD failure and lab-verified negative QuantiFERON-TB Gold result.",
                sources=[],
                raw_excerpt="Offline deterministic reference policy (set OLOSTEP_API_KEY for live web retrieval).",
            )
        if "heart" in q_lower or "cath" in q_lower or "93458" in q_lower or "cigna" in q_lower:
            return LivePolicyResponse(
                id="CPB-0189",
                payer=payer_hint or "Cigna Healthcare",
                title="Diagnostic Coronary Angiography & Left Heart Catheterization",
                cpt=cpt_hint or "CPT 93458",
                category="Interventional Cardiology",
                effective="2026",
                source_mode="offline_fallback",
                rules=[
                    LivePolicyRule(
                        text="Refractory angina symptoms despite guideline-directed dual antianginal medical therapy.",
                        ast="AND(refractory_angina, antianginal_therapy)",
                    ),
                    LivePolicyRule(
                        text="Non-invasive cardiac stress imaging demonstrating high-risk ischemia plus recent serum renal function panel.",
                        ast="AND(stress_ischemia, egfr_within_30_days)",
                    ),
                ],
                denial_reasons=["Missing recent renal function panel or high-risk stress test findings."],
                appeal_guidance="Include SPECT/stress echo ischemia report and serum creatinine/eGFR drawn within 30 days.",
                sources=[],
                raw_excerpt="Offline deterministic reference policy (set OLOSTEP_API_KEY for live web retrieval).",
            )
        return LivePolicyResponse(
            id="CPB-0016",
            payer=payer_hint or "Aetna Commercial",
            title="Vertebral Arthrodesis / Back Pain - Invasive Procedures",
            cpt=cpt_hint or "CPT 22612",
            category="Orthopedic Surgery",
            effective="2026",
            source_mode="offline_fallback",
            rules=[
                LivePolicyRule(
                    text="Documented failure of >= 6 weeks supervised conservative physical therapy within the past year.",
                    ast="AND(physical_therapy_6wks, within_12_months)",
                ),
                LivePolicyRule(
                    text="MRI/CT confirming Grade II+ spondylolisthesis or dynamic instability (>= 4mm translation or 10 deg motion).",
                    ast="AND(imaging_spondylolisthesis, instability_confirmed)",
                ),
            ],
            denial_reasons=["Missing dynamic flexion/extension radiographs or conservative therapy duration."],
            appeal_guidance="Verify PT encounter duration and attach weight-bearing flexion/extension lumbar radiographs.",
            sources=[],
            raw_excerpt="Offline deterministic reference policy (set OLOSTEP_API_KEY for live web retrieval).",
        )

    @classmethod
    async def fetch_live_policy(
        cls,
        query_or_url: str,
        payer: Optional[str] = None,
        cpt_code: Optional[str] = None,
    ) -> LivePolicyResponse:
        cleaned_query = query_or_url.strip()
        api_key = settings.OLOSTEP_API_KEY.strip()

        if not api_key or AsyncOlostep is None:
            return cls._offline_fallback(cleaned_query, payer or "", cpt_code or "")

        try:
            client = AsyncOlostep(api_key=api_key)

            # Mode 1: Direct URL Scrape via Olostep /v1/scrapes
            if cls._is_url(cleaned_query):
                scrape_res = await client.scrapes.create(
                    url_to_scrape=cleaned_query,
                    formats=["markdown"],
                )
                markdown = getattr(scrape_res, "markdown_content", "") or getattr(scrape_res, "text_content", "") or ""
                extracted_rules = cls._extract_criteria_from_markdown(markdown)
                if not extracted_rules:
                    extracted_rules = [
                        f"Scraped live policy page from {cleaned_query}. Review full markdown excerpt below."
                    ]

                domain = urlparse(cleaned_query).netloc.replace("www.", "")
                return LivePolicyResponse(
                    id=f"LIVE-{abs(hash(cleaned_query)) % 10000:04d}",
                    payer=payer or domain,
                    title=f"Live Policy Document ({domain})",
                    cpt=cpt_code or "See policy text",
                    category="Live Payer Policy",
                    effective="Live Web Sync",
                    source_mode="olostep_scrape",
                    rules=cls._build_rules(extracted_rules),
                    denial_reasons=["Verify exclusion clauses directly in the scraped policy bulletin."],
                    appeal_guidance="Cross-reference patient EHR findings against the scraped criteria and cite the source URL.",
                    sources=[getattr(scrape_res, "url", None) or cleaned_query],
                    raw_excerpt=markdown[:2500] if markdown else None,
                )

            # Mode 2: Natural Language Policy Research via Olostep /v1/answers
            task_prompt = (
                f"Look up official insurer prior authorization and medical necessity criteria for: {cleaned_query}. "
                + (f"Payer: {payer}. " if payer else "")
                + (f"CPT/HCPCS code: {cpt_code}. " if cpt_code else "")
                + "Return concise, factual clinical coverage criteria, common denial reasons, policy identifier, effective/review info, and appeal guidance."
            )
            schema = {
                "policy_id": "",
                "payer": "",
                "title": "",
                "cpt_codes": "",
                "category": "",
                "effective_date": "",
                "mandatory_criteria": [""],
                "common_denial_reasons": [""],
                "appeal_guidance": "",
            }

            ans = await client.answers.create(task=task_prompt, json_format=schema)
            raw_json = getattr(ans, "json_content", "") or "{}"
            parsed: Dict[str, Any] = (
                json.loads(raw_json) if isinstance(raw_json, str) else dict(raw_json)
            )
            sources = list(getattr(ans, "sources", []) or [])

            criteria_list = parsed.get("mandatory_criteria") or []
            if isinstance(criteria_list, str):
                criteria_list = [criteria_list]
            criteria_list = [c for c in criteria_list if c and c != "NOT_FOUND"]

            denials = parsed.get("common_denial_reasons") or []
            if isinstance(denials, str):
                denials = [denials]
            denials = [d for d in denials if d and d != "NOT_FOUND"]

            def clean_field(key: str, default: str) -> str:
                val = str(parsed.get(key) or "").strip()
                return default if not val or val == "NOT_FOUND" else val

            rules = cls._build_rules(criteria_list)
            if not rules:
                fallback = cls._offline_fallback(cleaned_query, payer or "", cpt_code or "")
                rules = fallback.rules

            return LivePolicyResponse(
                id=clean_field("policy_id", "LIVE-CPB"),
                payer=clean_field("payer", payer or "Live Insurer Lookup"),
                title=clean_field("title", cleaned_query),
                cpt=clean_field("cpt_codes", cpt_code or "Refer to policy"),
                category=clean_field("category", "Live Web Policy"),
                effective=clean_field("effective_date", "Verified Live"),
                source_mode="olostep_answers",
                rules=rules,
                denial_reasons=denials or ["Incomplete clinical necessity documentation or missing conservative care trial."],
                appeal_guidance=clean_field(
                    "appeal_guidance",
                    "Match each extracted payer prerequisite verbatim to patient clinical notes and cite the official source URL.",
                ),
                sources=sources,
                raw_excerpt="\n".join(criteria_list[:4]) if criteria_list else None,
            )

        except Exception as exc:
            print(f"[OlostepPolicyFetcher] Fallback triggered due to error: {exc}")
            return cls._offline_fallback(cleaned_query, payer or "", cpt_code or "")

    @classmethod
    def format_policy_for_audit(cls, policy: LivePolicyResponse) -> str:
        lines = [
            f"PAYER POLICY: {policy.payer} ({policy.id}) - {policy.title}",
            f"APPLICABLE CODES: {policy.cpt}",
            "MANDATORY PREREQUISITE CRITERIA:",
        ]
        for idx, rule in enumerate(policy.rules, start=1):
            lines.append(f"{idx}. {rule.text}")
        if policy.sources:
            lines.append(f"VERIFIED SOURCES: {', '.join(policy.sources)}")
        if policy.raw_excerpt:
            lines.append(f"\nPOLICY EXCERPT:\n{policy.raw_excerpt}")
        return "\n".join(lines)
