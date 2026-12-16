export const STATUS = Object.freeze({ PASSING: "PASSING", FAILING: "FAILING", PENDING: "PENDING", UNKNOWN: "UNKNOWN", NOT_APPLICABLE: "NOT_APPLICABLE", CANCELLED: "CANCELLED", SKIPPED: "SKIPPED" });

export function normalizeCheck(check) {
  if (!check || typeof check !== "object") return STATUS.UNKNOWN;
  const status = String(check.status ?? "").toLowerCase();
  const conclusion = String(check.conclusion ?? "").toLowerCase();
  if (!status) return STATUS.UNKNOWN;
  if (status === "queued" || status === "in_progress" || status === "requested" || status === "waiting" || status === "pending") return STATUS.PENDING;
  if (status !== "completed") return STATUS.UNKNOWN;
  if (conclusion === "success") return STATUS.PASSING;
  if (["failure", "timed_out", "action_required", "startup_failure"].includes(conclusion)) return STATUS.FAILING;
  if (conclusion === "cancelled") return STATUS.CANCELLED;
  if (conclusion === "skipped") return STATUS.SKIPPED;
  if (conclusion === "neutral") return STATUS.NOT_APPLICABLE;
  if (conclusion === "" && status === "completed") return STATUS.UNKNOWN;
  return STATUS.UNKNOWN;
}

export function normalizeCombinedStatus(state) {
  switch (String(state ?? "").toLowerCase()) {
    case "success": return STATUS.PASSING;
    case "failure": case "error": return STATUS.FAILING;
    case "pending": return STATUS.PENDING;
    default: return STATUS.UNKNOWN;
  }
}

export function aggregateChecks(checks) {
  if (!Array.isArray(checks) || checks.length === 0) return STATUS.UNKNOWN;
  const states = checks.map(normalizeCheck);
  if (states.includes(STATUS.FAILING)) return STATUS.FAILING;
  if (states.includes(STATUS.PENDING)) return STATUS.PENDING;
  if (states.every(s => s === STATUS.PASSING || s === STATUS.SKIPPED)) {
    return states.includes(STATUS.SKIPPED) ? STATUS.UNKNOWN : STATUS.PASSING;
  }
  return STATUS.UNKNOWN;
}

export function classifyReadiness({ checks = [], mergeable = null, behindBy = null, hasBlockingSecurityFinding = false, evidenceFresh = true, requiredChecksKnown = false, isDraft = false }) {
  const checkStatus = aggregateChecks(checks);
  const blockers = [];
  const reviewReasons = [];
  if (hasBlockingSecurityFinding) blockers.push("A blocking security finding is reported.");
  if (mergeable === false) blockers.push("GitHub reports this pull request is not mergeable.");
  if (checkStatus === STATUS.FAILING) blockers.push("At least one retrieved check failed.");
  if (blockers.length) return { classification: "BLOCKED", checkStatus, reasons: blockers };
  if (isDraft) reviewReasons.push("The pull request is still a draft and has not been marked ready for review.");
  if (!evidenceFresh) reviewReasons.push("Retrieved evidence is stale.");
  if (mergeable !== true) reviewReasons.push("Mergeability is unknown or unavailable.");
  if (!requiredChecksKnown) reviewReasons.push("Required-check policy is unavailable or not configured; observed checks cannot establish the full merge gate.");
  if (behindBy === null || behindBy === undefined) reviewReasons.push("Base-branch freshness could not be verified.");
  else if (behindBy > 0) reviewReasons.push(`The pull request is behind its base by ${behindBy} commit(s).`);
  if (checkStatus !== STATUS.PASSING) reviewReasons.push(`Check evidence is ${checkStatus.toLowerCase()}, not fully passing.`);
  if (reviewReasons.length) return { classification: "REVIEW REQUIRED", checkStatus, reasons: reviewReasons };
  return { classification: "READY FOR HUMAN REVIEW", checkStatus, reasons: ["Retrieved checks passed and GitHub reports a clean mergeable state; human approval is still required."] };
}

export function calculateCounts(items, selector) {
  const counts = { PASSING: 0, FAILING: 0, PENDING: 0, UNKNOWN: 0, CANCELLED: 0, SKIPPED: 0, NOT_APPLICABLE: 0 };
  for (const item of items ?? []) {
    const key = selector(item);
    if (Object.hasOwn(counts, key)) counts[key] += 1;
    else counts.UNKNOWN += 1;
  }
  return { counts, total: (items ?? []).length };
}

export function freshness(timestamp, now = Date.now(), staleAfterMs = 5 * 60 * 1000) {
  if (!timestamp) return { state: "UNKNOWN", ageMs: null };
  const parsed = Date.parse(timestamp);
  if (!Number.isFinite(parsed)) return { state: "UNKNOWN", ageMs: null };
  const ageMs = Math.max(0, now - parsed);
  return { state: ageMs > staleAfterMs ? "STALE" : "FRESH", ageMs };
}
