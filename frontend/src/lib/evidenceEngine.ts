
import type { UploadedPDF } from "../components/IntakeDropzone";

export interface EvidenceMatch {
  documentId: string;
  filename: string;
  category: UploadedPDF["category"];
  page: number;
  quote: string;
  relevanceScore: number;
  qualitySignals: string[];
  reviewFlags: string[];
}

export interface EvidenceSearchResult {
  criterionId: string;
  criterion: string;
  reviewStatus: "POTENTIAL_MATCH_FOUND" | "NO_MATCH_FOUND";
  matches: EvidenceMatch[];
  disclaimer: string;
}

const STOP_WORDS = new Set([
  "the", "and", "for", "with", "that", "this", "from",
  "were", "was", "are", "has", "have", "had", "been",
  "into", "within", "after", "before", "during", "their",
  "there", "which", "when", "where", "what", "will",
  "would", "should", "could", "must", "shall", "may",
  "can", "not", "but", "all", "any", "each", "per",
  "patient", "clinical", "documentation", "evidence",
  "requirement", "required", "criteria", "criterion",
]);

const NEGATION_TERMS = [
  "not",
  "no evidence",
  "denies",
  "denied",
  "without",
  "negative for",
  "failed to",
  "does not",
  "did not",
  "unable to",
  "never",
  "absent",
];

const LIMITATION_TERMS = [
  "incomplete",
  "pending",
  "unavailable",
  "not available",
  "missing",
  "insufficient",
  "unable to assess",
  "limited",
  "could not",
  "cannot determine",
  "awaiting",
  "not performed",
];

const UNCERTAINTY_TERMS = [
  "possible",
  "possibly",
  "suspected",
  "suspect",
  "may represent",
  "cannot exclude",
  "questionable",
  "indeterminate",
  "unclear",
  "appears to",
  "suggestive of",
];

function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\s+/g, " ")
    .trim();
}

function getKeywords(text: string): string[] {
  const normalized = normalizeText(text);

  const words = normalized.match(/[a-z0-9]+(?:\.[a-z0-9]+)?/g) || [];

  return [...new Set(
    words.filter(
      (word) =>
        word.length > 2 &&
        !STOP_WORDS.has(word) &&
        !/^\d+$/.test(word)
    )
  )];
}

function findTerms(text: string, terms: string[]): string[] {
  const normalized = normalizeText(text);

  return terms.filter((term) =>
    normalized.includes(normalizeText(term))
  );
}

function createExcerpt(
  originalText: string,
  matchedKeywords: string[]
): string {
  if (!originalText.trim()) return "";

  const lowerText = originalText.toLowerCase();

  let firstMatch = -1;

  for (const keyword of matchedKeywords) {
    const index = lowerText.indexOf(keyword.toLowerCase());

    if (index !== -1 && (firstMatch === -1 || index < firstMatch)) {
      firstMatch = index;
    }
  }

  if (firstMatch === -1) {
    return originalText.trim().slice(0, 350);
  }

  const start = Math.max(0, firstMatch - 140);
  const end = Math.min(originalText.length, firstMatch + 240);

  return [
    start > 0 ? "…" : "",
    originalText.slice(start, end).trim(),
    end < originalText.length ? "…" : "",
  ].join("");
}

function analyzeContext(pageText: string): {
  flags: string[];
  signals: string[];
} {
  const negations = findTerms(pageText, NEGATION_TERMS);
  const limitations = findTerms(pageText, LIMITATION_TERMS);
  const uncertainty = findTerms(pageText, UNCERTAINTY_TERMS);

  const flags: string[] = [];

  if (negations.length > 0) {
    flags.push(
      `Possible negation or contradictory wording: ${negations.join(", ")}`
    );
  }

  if (limitations.length > 0) {
    flags.push(
      `Possible documentation limitation: ${limitations.join(", ")}`
    );
  }

  if (uncertainty.length > 0) {
    flags.push(
      `Uncertain clinical wording requires review: ${uncertainty.join(", ")}`
    );
  }

  const signals = [
    "Keyword overlap detected.",
    "This is a retrieval candidate, not a clinical finding.",
    "A qualified reviewer must inspect the original document and surrounding context.",
  ];

  return { flags, signals };
}

export function searchEvidence(
  criterionId: string,
  criterion: string,
  documents: UploadedPDF[]
): EvidenceSearchResult {
  const keywords = getKeywords(criterion);

  if (keywords.length === 0) {
    return {
      criterionId,
      criterion,
      reviewStatus: "NO_MATCH_FOUND",
      matches: [],
      disclaimer:
        "No searchable terms could be extracted from this criterion. No conclusion about clinical evidence can be made.",
    };
  }

  const matches: EvidenceMatch[] = [];

  for (const document of documents) {
    // Only successfully text-extracted documents are searchable.
    if (document.extractionStatus !== "COMPLETED") continue;

    for (const page of document.extractedPages) {
      const originalText = page.text || "";
      const normalizedPage = normalizeText(originalText);

      if (!normalizedPage) continue;

      const matchedKeywords = keywords.filter((keyword) =>
        normalizedPage.includes(keyword)
      );

      if (matchedKeywords.length === 0) continue;

      const relevanceScore =
        matchedKeywords.length / keywords.length;

      // This threshold only controls retrieval, not evidence validity.
      if (relevanceScore < 0.25) continue;

      const context = analyzeContext(originalText);

      matches.push({
        documentId: document.id,
        filename: document.filename,
        category: document.category,
        page: page.pageNumber,
        quote: createExcerpt(originalText, matchedKeywords),
        relevanceScore: Math.round(relevanceScore * 100) / 100,
        qualitySignals: context.signals,
        reviewFlags: context.flags,
      });
    }
  }

  matches.sort((a, b) => b.relevanceScore - a.relevanceScore);

  const topMatches = matches.slice(0, 5);

  return {
    criterionId,
    criterion,
    reviewStatus:
      topMatches.length > 0
        ? "POTENTIAL_MATCH_FOUND"
        : "NO_MATCH_FOUND",
    matches: topMatches,
    disclaimer:
      "Keyword retrieval only. A match does not establish that the payer requirement is satisfied. No match does not establish that the clinical evidence is absent. Review the original source document, page, context, date, and applicable policy before making a determination.",
  };
}
