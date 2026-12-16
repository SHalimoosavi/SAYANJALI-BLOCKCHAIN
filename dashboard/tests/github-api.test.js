import test from "node:test";
import assert from "node:assert/strict";
import { requestJson, getAllPages, GitHubApiError } from "../github-api.js";

const response = (status, body, headers = {}) => new Response(body === null ? null : JSON.stringify(body), { status, headers });

test("blocks API hosts and repository paths outside the fixed public repository", async () => {
  await assert.rejects(() => requestJson("https://example.com/repos/SHalimoosavi/SAYANJALI-BLOCKCHAIN"), GitHubApiError);
  await assert.rejects(() => requestJson("https://api.github.com/repos/other/repo/issues"), GitHubApiError);
});

test("allows the fixed repository root endpoint", async () => {
  const original = globalThis.fetch;
  globalThis.fetch = async () => response(200, { default_branch: "main" });
  try { const result = await requestJson("https://api.github.com/repos/SHalimoosavi/SAYANJALI-BLOCKCHAIN"); assert.equal(result.data.default_branch, "main"); }
  finally { globalThis.fetch = original; }
});

test("uses ETag conditional requests and cached data for 304", async () => {
  const original = globalThis.fetch; let calls = 0;
  globalThis.fetch = async (_url, options) => { calls += 1; if (calls === 1) return response(200, [{ id: 1 }], { ETag: '"v1"' }); assert.equal(options.headers["If-None-Match"], '"v1"'); return response(304, null); };
  try {
    const url = "https://api.github.com/repos/SHalimoosavi/SAYANJALI-BLOCKCHAIN/issues?test=etag";
    const first = await requestJson(url); const second = await requestJson(url);
    assert.deepEqual(first.data, [{ id: 1 }]); assert.equal(second.fromCache, true); assert.equal(calls, 2);
  } finally { globalThis.fetch = original; }
});

test("retries transient gateway failures within the configured limit", async () => {
  const original = globalThis.fetch; let calls = 0;
  globalThis.fetch = async () => { calls += 1; return calls === 1 ? response(503, { message: "temporary" }) : response(200, { ok: true }); };
  try { const result = await requestJson("https://api.github.com/repos/SHalimoosavi/SAYANJALI-BLOCKCHAIN/issues?test=retry", { retries: 1 }); assert.deepEqual(result.data, { ok: true }); assert.equal(calls, 2); }
  finally { globalThis.fetch = original; }
});

test("paginates full pages with a hard maximum", async () => {
  const original = globalThis.fetch; const seen = [];
  globalThis.fetch = async url => { const parsed = new URL(url); seen.push(parsed.searchParams.get("page")); return response(200, parsed.searchParams.get("page") === "1" ? [{ id: 1 }, { id: 2 }] : [{ id: 3 }]); };
  try { const result = await getAllPages("https://api.github.com/repos/SHalimoosavi/SAYANJALI-BLOCKCHAIN/issues?per_page=2&page=1", 3); assert.deepEqual(result.data.map(x => x.id), [1, 2, 3]); assert.deepEqual(seen, ["1", "2"]); assert.equal(result.capped, false); }
  finally { globalThis.fetch = original; }
});

test("normalizes HTTP errors without exposing response payload details", async () => {
  const original = globalThis.fetch; globalThis.fetch = async () => response(404, { message: "private detail that must not leak" });
  try { await assert.rejects(() => requestJson("https://api.github.com/repos/SHalimoosavi/SAYANJALI-BLOCKCHAIN/issues?test=404"), error => error instanceof GitHubApiError && !error.message.includes("private detail")); }
  finally { globalThis.fetch = original; }
});

test("honors Retry-After for rate-limited responses", async () => {
  const original = globalThis.fetch; let calls = 0;
  globalThis.fetch = async () => { calls += 1; return calls === 1 ? response(429, { message: "rate limited" }, { "Retry-After": "0.01" }) : response(200, { ok: true }); };
  try { const result = await requestJson("https://api.github.com/repos/SHalimoosavi/SAYANJALI-BLOCKCHAIN/issues?test=rate-limit", { retries: 1 }); assert.deepEqual(result.data, { ok: true }); assert.equal(calls, 2); }
  finally { globalThis.fetch = original; }
});
