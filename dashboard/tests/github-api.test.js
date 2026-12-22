import test from "node:test";
import assert from "node:assert/strict";
import {
  requestJson, loadDashboardData, loadPullRequestDetails, loadWorkflowJobs,
  loadSecurityAlerts, GitHubApiError, getRequestCount, readSnapshot,
  writeSnapshot, snapshotIsFresh
} from "../github-api.js";

const root = "https://api.github.com/repos/SHalimoosavi/SAYANJALI-BLOCKCHAIN";
const response = (status, body, headers = {}) => new Response(body === null ? null : JSON.stringify(body), { status, headers });
const originalFetch = globalThis.fetch;
const store = new Map();
globalThis.localStorage = {
  getItem: key => store.get(key) ?? null,
  setItem: (key, value) => store.set(key, value),
  removeItem: key => store.delete(key)
};

test("rejects hosts and repository paths outside the fixed public repository", async () => {
  await assert.rejects(() => requestJson("https://example.com/repos/SHalimoosavi/SAYANJALI-BLOCKCHAIN"), GitHubApiError);
  await assert.rejects(() => requestJson("https://api.github.com/repos/other/repo/issues"), GitHubApiError);
});

test("uses persisted ETags and reuses a 304 response without replacing cached data", async () => {
  let calls = 0;
  globalThis.fetch = async (_url, options) => {
    calls += 1;
    if (calls === 1) return response(200, { value: 42 }, { ETag: '"etag-v1"' });
    assert.equal(options.headers["If-None-Match"], '"etag-v1"');
    return response(304, null);
  };
  const url = root + "/issues?test=persisted-etag";
  try {
    const first = await requestJson(url);
    const secondModule = await import("../github-api.js?etag-persistence-test");
    const second = await secondModule.requestJson(url);
    assert.deepEqual(first.data, { value: 42 });
    assert.deepEqual(second.data, { value: 42 });
    assert.equal(second.fromCache, true);
    assert.equal(calls, 2);
  } finally { globalThis.fetch = originalFetch; }
});

test("a 403 or 429 rate limit is surfaced without retrying inside the request budget", async () => {
  let calls = 0;
  globalThis.fetch = async () => { calls += 1; return response(429, { message: "API rate limit exceeded" }, { "Retry-After": "60" }); };
  try {
    await assert.rejects(() => requestJson(root + "/issues?test=limited"), error =>
      error instanceof GitHubApiError && error.rateLimited === true && error.retryAt > Date.now());
    assert.equal(calls, 1);
  } finally { globalThis.fetch = originalFetch; }
});

test("one dashboard refresh makes no more than eight HTTP calls and does not load detail endpoints", async () => {
  const seen = [];
  globalThis.fetch = async urlValue => {
    const url = new URL(urlValue); seen.push(url.pathname);
    let body = {};
    if (url.pathname === root.replace("https://api.github.com", "")) body = { default_branch: "main", visibility: "public" };
    else if (url.pathname.endsWith("/commits/main")) body = { sha: "abc123", commit: { author: { date: "2026-12-17T00:00:00Z" } } };
    else if (url.pathname.endsWith("/branches")) body = [{ name: "main", protected: false }];
    else if (url.pathname.endsWith("/pulls")) body = [{ number: 5, state: "open" }];
    else if (url.pathname.endsWith("/issues")) body = [];
    else if (url.pathname.endsWith("/actions/runs")) body = { workflow_runs: [] };
    else if (url.pathname.endsWith("/commits") && url.searchParams.get("sha") === "main") body = [];
    else if (url.pathname.endsWith("/check-runs")) body = { check_runs: [] };
    else throw new Error("Unexpected eager endpoint: " + url.pathname);
    return response(200, body, { ETag: '"etag"', "X-RateLimit-Remaining": "52", "X-RateLimit-Limit": "60" });
  };
  try {
    const result = await loadDashboardData();
    assert.equal(result.requestCount, 8);
    assert.equal(getRequestCount(), 8);
    assert.equal(seen.length, 8);
    assert.equal(seen.some(path => path.endsWith("/reviews") || path.includes("/compare/") || path.endsWith("/jobs") || path.includes("/security/")), false);
    assert.equal(result.data.pulls[0].number, 5);
  } finally { globalThis.fetch = originalFetch; }
});

test("PR checks, reviews and comparison are requested only through the detail loader", async () => {
  const seen = [];
  globalThis.fetch = async urlValue => {
    const url = new URL(urlValue); seen.push(url.pathname);
    if (url.pathname.endsWith("/check-runs")) return response(200, { check_runs: [{ name: "unit", status: "completed", conclusion: "success" }] });
    if (url.pathname.endsWith("/reviews")) return response(200, []);
    if (url.pathname.includes("/compare/")) return response(200, { behind_by: 0 });
    throw new Error("Unexpected detail endpoint: " + url.pathname);
  };
  try {
    const detail = await loadPullRequestDetails({ number: 8, head: { sha: "headsha" }, base: { ref: "main" } });
    assert.equal(detail.checks.length, 1);
    assert.equal(detail.behindBy, 0);
    assert.equal(seen.length, 3);
  } finally { globalThis.fetch = originalFetch; }
});

test("workflow and security endpoints are exposed as explicit on-demand loaders", async () => {
  const seen = [];
  globalThis.fetch = async urlValue => {
    const url = new URL(urlValue); seen.push(url.pathname);
    if (url.pathname.endsWith("/jobs")) return response(200, { jobs: [{ id: 1, name: "test" }] });
    if (url.pathname.endsWith("/code-scanning/alerts")) return response(200, []);
    if (url.pathname.endsWith("/dependabot/alerts")) return response(200, []);
    throw new Error("Unexpected endpoint: " + url.pathname);
  };
  try {
    assert.equal((await loadWorkflowJobs(123)).length, 1);
    assert.deepEqual(await loadSecurityAlerts("code-scanning"), []);
    assert.deepEqual(await loadSecurityAlerts("dependabot"), []);
    assert.equal(seen.length, 3);
  } finally { globalThis.fetch = originalFetch; }
});

test("snapshot persistence and freshness gate are deterministic", () => {
  const snapshot = { fetchedAt: new Date().toISOString(), data: { repository: { default_branch: "main" } } };
  writeSnapshot(snapshot);
  assert.deepEqual(readSnapshot(), snapshot);
  assert.equal(snapshotIsFresh(snapshot), true);
  assert.equal(snapshotIsFresh({ ...snapshot, fetchedAt: "2020-01-01T00:00:00Z" }), false);
});

test.after(() => { globalThis.fetch = originalFetch; delete globalThis.localStorage; });

test("published data.json loads one static file and performs no GitHub API calls", async () => {
  const { loadPublishedSnapshot } = await import("../github-api.js?published-data-test");
  let calls = 0;
  const generatedAt = "2026-12-17T00:00:00.000Z";
  const result = await loadPublishedSnapshot(async (url, options) => {
    calls += 1;
    assert.ok(String(url).endsWith("/dashboard/data.json"));
    assert.equal(options.credentials, "omit");
    assert.equal(options.cache, "no-store");
    return new Response(JSON.stringify({ schemaVersion:1, generatedAt, data:{repository:{default_branch:"main"}} }), {status:200});
  });
  assert.equal(calls, 1);
  assert.equal(result.published, true);
  assert.equal(result.requestCount, 0);
  assert.equal(result.generatedAt, generatedAt);
  assert.equal(result.data.repository.default_branch, "main");
});
test("invalid published data is rejected rather than accepted as empty values", async () => {
  const { loadPublishedSnapshot } = await import("../github-api.js?published-invalid-test");
  await assert.rejects(() => loadPublishedSnapshot(async () => new Response(JSON.stringify({schemaVersion:1,data:{}}),{status:200})), /unsupported or incomplete schema/);
});
