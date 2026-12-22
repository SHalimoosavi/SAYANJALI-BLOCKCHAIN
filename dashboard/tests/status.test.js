import test from "node:test";
import assert from "node:assert/strict";
import { STATUS, normalizeCheck, normalizeCombinedStatus, aggregateChecks, classifyReadiness, calculateCounts, freshness } from "../status.js";

test("normalizes completed and in-progress checks without treating missing data as passing", () => {
  assert.equal(normalizeCheck({ status: "completed", conclusion: "success" }), STATUS.PASSING);
  assert.equal(normalizeCheck({ status: "completed", conclusion: "failure" }), STATUS.FAILING);
  assert.equal(normalizeCheck({ status: "in_progress", conclusion: null }), STATUS.PENDING);
  assert.equal(normalizeCheck({ status: "completed", conclusion: "skipped" }), STATUS.SKIPPED);
  assert.equal(normalizeCheck({ status: "completed", conclusion: "neutral" }), STATUS.NOT_APPLICABLE);
  assert.equal(normalizeCheck(null), STATUS.UNKNOWN);
  assert.equal(normalizeCheck({ conclusion: "success" }), STATUS.UNKNOWN);
  assert.equal(normalizeCheck({ status: "completed" }), STATUS.UNKNOWN);
  assert.equal(normalizeCheck({ status: "completed", conclusion: null }), STATUS.UNKNOWN);
});

test("normalizes combined status independently", () => {
  assert.equal(normalizeCombinedStatus("success"), STATUS.PASSING);
  assert.equal(normalizeCombinedStatus("failure"), STATUS.FAILING);
  assert.equal(normalizeCombinedStatus("pending"), STATUS.PENDING);
  assert.equal(normalizeCombinedStatus(null), STATUS.UNKNOWN);
});

test("aggregates unknown, skipped, and empty checks conservatively", () => {
  assert.equal(aggregateChecks([]), STATUS.UNKNOWN);
  assert.equal(aggregateChecks([{ status: "completed", conclusion: "success" }, null]), STATUS.UNKNOWN);
  assert.equal(aggregateChecks([{ status: "completed", conclusion: "success" }, { status: "completed", conclusion: "failure" }]), STATUS.FAILING);
  assert.equal(aggregateChecks([{ status: "completed", conclusion: "success" }, { status: "completed", conclusion: "skipped" }]), STATUS.UNKNOWN);
});

test("readiness blocks known failures and conflicts, but keeps incomplete evidence in review", () => {
  assert.equal(classifyReadiness({ checks: [{ status: "completed", conclusion: "failure" }], mergeable: true, behindBy: 0 }).classification, "BLOCKED");
  assert.equal(classifyReadiness({ checks: [{ status: "completed", conclusion: "success" }], mergeable: false, behindBy: 0 }).classification, "BLOCKED");
  assert.equal(classifyReadiness({ checks: [], mergeable: true, behindBy: 0 }).classification, "REVIEW REQUIRED");
  assert.equal(classifyReadiness({ checks: [{ status: "completed", conclusion: "success" }], mergeable: true, behindBy: 2 }).classification, "REVIEW REQUIRED");
  assert.equal(classifyReadiness({ checks: [{ status: "completed", conclusion: "success" }], mergeable: true, behindBy: 0, evidenceFresh: false }).classification, "REVIEW REQUIRED");
  assert.equal(classifyReadiness({ checks: [{ status: "completed", conclusion: "success" }], mergeable: true, behindBy: 0, requiredChecksKnown: true }).classification, "READY FOR HUMAN REVIEW");
  assert.equal(classifyReadiness({ checks: [{ status: "completed", conclusion: "success" }], mergeable: true, behindBy: 0, requiredChecksKnown: true, isDraft: true }).classification, "REVIEW REQUIRED");
});

test("counts preserve numerator, denominator, and unknown values", () => {
  const result = calculateCounts([1, 2, 3], value => value === 1 ? STATUS.PASSING : value === 2 ? STATUS.FAILING : STATUS.UNKNOWN);
  assert.deepEqual(result, { counts: { PASSING: 1, FAILING: 1, PENDING: 0, UNKNOWN: 1, CANCELLED: 0, SKIPPED: 0, NOT_APPLICABLE: 0 }, total: 3 });
});

test("freshness rejects absent and malformed timestamps", () => {
  assert.equal(freshness(null).state, "UNKNOWN");
  assert.equal(freshness("not-a-date").state, "UNKNOWN");
  assert.equal(freshness(new Date(1000).toISOString(), 2000, 1500).state, "FRESH");
  assert.equal(freshness(new Date(1000).toISOString(), 3000, 500).state, "STALE");
});

test("published snapshot freshness uses the scheduled refresh tolerance",()=>{
  const generatedAt="2026-12-17T00:00:00.000Z";
  const now=Date.parse(generatedAt)+46*60*1000;
  assert.equal(freshness(generatedAt,now,45*60*1000).state,"STALE");
  assert.equal(freshness(generatedAt,now-2*60*1000,45*60*1000).state,"FRESH");
});
