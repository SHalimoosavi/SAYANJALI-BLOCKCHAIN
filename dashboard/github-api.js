const OWNER = "SHalimoosavi";
const REPO = "SAYANJALI-BLOCKCHAIN";
const API = "https://api.github.com";
const ROOT = API + "/repos/" + OWNER + "/" + REPO;
const CACHE_KEY = "syj-command-center-api-cache-v2";
const SNAPSHOT_KEY = "syj-command-center-snapshot-v2";
const SNAPSHOT_TTL = 5 * 60 * 1000;
const REQUEST_TIMEOUT = 10000;
const memoryCache = new Map();
let rateLimit = { remaining: null, limit: null, reset: null, retryAfter: null };
let requestCount = 0;
function storage() { try { return globalThis.localStorage ?? null; } catch { return null; } }
function readObject(key) { try { const value = storage()?.getItem(key); return value ? JSON.parse(value) : {}; } catch { return {}; } }
function writeObject(key, value) { try { storage()?.setItem(key, JSON.stringify(value)); } catch { /* Storage can be disabled or full. */ } }
function readCache(url) { if (memoryCache.has(url)) return memoryCache.get(url); const entry = readObject(CACHE_KEY)[url] ?? null; if (entry) memoryCache.set(url, entry); return entry; }
function writeCache(url, entry) {
  memoryCache.set(url, entry);
  const persisted = readObject(CACHE_KEY); persisted[url] = entry;
  const keys = Object.keys(persisted);
  for (const key of keys.slice(0, Math.max(0, keys.length - 40))) delete persisted[key];
  writeObject(CACHE_KEY, persisted);
}
function updateRateLimit(headers) {
  const remaining = headers.get("X-RateLimit-Remaining");
  const limit = headers.get("X-RateLimit-Limit");
  const reset = headers.get("X-RateLimit-Reset");
  const retryAfter = headers.get("Retry-After");
  if (remaining !== null) rateLimit.remaining = Number(remaining);
  if (limit !== null) rateLimit.limit = Number(limit);
  if (reset !== null) rateLimit.reset = Number(reset) * 1000;
  if (retryAfter !== null) rateLimit.retryAfter = Number(retryAfter);
}
export function getRateLimit() { return { ...rateLimit }; }
export function getRequestCount() { return requestCount; }
export function resetRequestCount() { requestCount = 0; }
export function readSnapshot() {
  try { const raw = storage()?.getItem("syj-command-center-snapshot-v2"); if (!raw) return null; const value = JSON.parse(raw); return value && value.data && value.fetchedAt ? value : null; }
  catch { return null; }
}
export function writeSnapshot(snapshot) { try { storage()?.setItem("syj-command-center-snapshot-v2", JSON.stringify(snapshot)); } catch { /* Best effort. */ } }
export function snapshotIsFresh(snapshot, now = Date.now()) {
  const timestamp = Date.parse(snapshot?.fetchedAt ?? "");
  return Number.isFinite(timestamp) && now - timestamp >= 0 && now - timestamp < SNAPSHOT_TTL;
}
export class GitHubApiError extends Error {
  constructor(message, { status = 0, rateLimited = false, retryAt = null } = {}) {
    super(message); this.name = "GitHubApiError"; this.status = status; this.rateLimited = rateLimited; this.retryAt = retryAt;
  }
}
function validateUrl(url) {
  const parsed = new URL(url);
  const prefix = "/repos/" + OWNER + "/" + REPO;
  if (parsed.origin !== API || (parsed.pathname !== prefix && !parsed.pathname.startsWith(prefix + "/"))) {
    throw new GitHubApiError("Request blocked: URL is outside the configured public repository.");
  }
  return parsed;
}
function rateLimitMessage(response, payload) {
  const retryAfter = Number(response.headers.get("Retry-After"));
  const reset = Number(response.headers.get("X-RateLimit-Reset"));
  const retryAt = Number.isFinite(retryAfter) && retryAfter > 0 ? Date.now() + retryAfter * 1000
    : Number.isFinite(reset) && reset > 0 ? reset * 1000 : null;
  const primary = response.headers.get("X-RateLimit-Remaining") === "0";
  const detail = String(payload?.message ?? "").toLowerCase();
  const secondary = response.status === 429 || detail.includes("secondary rate limit") || detail.includes("abuse detection");
  return { retryAt, message: primary ? "GitHub's primary rate limit is exhausted."
    : secondary ? "GitHub temporarily rate-limited this dashboard. Automatic retries are paused."
    : "GitHub denied this public API request." };
}
export async function requestJson(url) {
  const parsed = validateUrl(url);
  const cached = readCache(parsed.href);
  const headers = { Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" };
  if (cached?.etag) headers["If-None-Match"] = cached.etag;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT);
  requestCount += 1;
  try {
    const response = await fetch(parsed.href, { method: "GET", headers, signal: controller.signal, credentials: "omit", redirect: "error", cache: "no-store" });
    updateRateLimit(response.headers);
    if (response.status === 304 && cached) { const checked = { ...cached, fetchedAt: new Date().toISOString() }; writeCache(parsed.href, checked); return { data: cached.data, fetchedAt: checked.fetchedAt, fromCache: true }; }
    if (!response.ok) {
      let payload = null; try { payload = await response.json(); } catch { /* Error response may be empty. */ }
      if (response.status === 403 || response.status === 429) {
        const limited = rateLimitMessage(response, payload);
        const isRateLimited = response.status === 429 || response.headers.get("X-RateLimit-Remaining") === "0" || /rate limit|abuse detection/i.test(String(payload?.message ?? ""));
        if (limited.retryAt) rateLimit.reset = limited.retryAt;
        throw new GitHubApiError(limited.message, { status: response.status, rateLimited: isRateLimited, retryAt: limited.retryAt });
      }
      const message = response.status === 404 ? "Resource unavailable or not publicly accessible."
        : response.status >= 500 ? "GitHub is temporarily unavailable." : "GitHub API returned HTTP " + response.status + ".";
      throw new GitHubApiError(message, { status: response.status });
    }
    const data = await response.json();
    const entry = { data, etag: response.headers.get("ETag"), fetchedAt: new Date().toISOString() };
    writeCache(parsed.href, entry);
    return { data, fetchedAt: entry.fetchedAt, fromCache: false };
  } catch (error) {
    if (error instanceof GitHubApiError) throw error;
    throw new GitHubApiError(error?.name === "AbortError" ? "GitHub API request timed out." : "GitHub API could not be reached.");
  } finally { clearTimeout(timeout); }
}
export const endpoints = Object.freeze({
  repository: ROOT,
  mainCommit: ROOT + "/commits/main",
  branches: ROOT + "/branches?per_page=100&page=1",
  pulls: ROOT + "/pulls?state=open&per_page=30&page=1",
  issues: ROOT + "/issues?state=open&per_page=100&page=1",
  runs: ROOT + "/actions/runs?per_page=12&page=1",
  commits: ROOT + "/commits?sha=main&per_page=14&page=1",
  mainChecks: null
});
export async function loadDashboardData() {
  resetRequestCount();
  const keys = Object.entries(endpoints).filter(([, url]) => url !== null);
  const results = await Promise.allSettled(keys.map(([, url]) => requestJson(url)));
  const data = {}; const errors = {}; const times = [];
  results.forEach((result, index) => {
    const key = keys[index][0];
    if (result.status === "fulfilled") { data[key] = result.value.data; times.push(result.value.fetchedAt); }
    else errors[key] = result.reason?.message ?? "Unknown API error.";
  });
  const sha = data.mainCommit?.sha;
  if (sha) {
    try {
      const result = await requestJson(ROOT + "/commits/" + encodeURIComponent(sha) + "/check-runs?per_page=100");
      data.mainChecks = result.data?.check_runs ?? []; times.push(result.fetchedAt);
    } catch (error) { errors.mainChecks = error?.message ?? "Main check evidence unavailable."; }
  } else errors.mainChecks = "Main commit unavailable; check evidence cannot be requested.";
  return { data, errors, fetchedAt: times.filter(Boolean).sort().at(-1) ?? null, rateLimit: getRateLimit(), requestCount, rateLimited: results.some(result => result.status === "rejected" && result.reason?.rateLimited) };
}
export async function loadPullRequestDetails(pr) {
  const number = Number(pr?.number); const sha = String(pr?.head?.sha ?? ""); const base = String(pr?.base?.ref ?? "main");
  if (!Number.isInteger(number) || number < 1 || !sha) throw new GitHubApiError("Pull-request detail request is missing a valid number or head SHA.");
  const paths = [
    ROOT + "/commits/" + encodeURIComponent(sha) + "/check-runs?per_page=100",
    ROOT + "/pulls/" + number + "/reviews?per_page=100",
    ROOT + "/compare/" + encodeURIComponent(base) + "..." + encodeURIComponent(sha)
  ];
  const results = await Promise.allSettled(paths.map(requestJson));
  return {
    checks: results[0].status === "fulfilled" ? results[0].value.data?.check_runs ?? [] : null,
    reviews: results[1].status === "fulfilled" ? results[1].value.data ?? [] : null,
    behindBy: results[2].status === "fulfilled" ? results[2].value.data?.behind_by ?? null : null,
    errors: results.map(result => result.status === "rejected" ? result.reason?.message ?? "Unavailable" : null)
  };
}
export async function loadWorkflowJobs(runId) {
  const id = Number(runId); if (!Number.isInteger(id) || id < 1) throw new GitHubApiError("Workflow run ID is invalid.");
  const result = await requestJson(ROOT + "/actions/runs/" + id + "/jobs?per_page=100");
  return result.data?.jobs ?? [];
}
export async function loadSecurityAlerts(kind) {
  if (!["code-scanning", "dependabot"].includes(kind)) throw new GitHubApiError("Unsupported security evidence source.");
  const path = kind === "code-scanning" ? "code-scanning/alerts" : "dependabot/alerts";
  const result = await requestJson(ROOT + "/" + path + "?per_page=50&page=1");
  return result.data;
}

const PUBLISHED_DATA_URL = new URL("./data.json", import.meta.url);
export async function loadPublishedSnapshot(fetchImpl = globalThis.fetch) {
  const response = await fetchImpl(PUBLISHED_DATA_URL, { method:"GET", cache:"no-store", credentials:"omit", redirect:"error", headers:{Accept:"application/json"} });
  if (!response.ok) throw new GitHubApiError("Published dashboard data is unavailable (HTTP " + response.status + ").", {status:response.status});
  let payload;
  try { payload = await response.json(); } catch { throw new GitHubApiError("Published dashboard data is not valid JSON."); }
  if (payload?.schemaVersion !== 1 || !payload?.data || !payload?.generatedAt || !Number.isFinite(Date.parse(payload.generatedAt))) throw new GitHubApiError("Published dashboard data has an unsupported or incomplete schema.");
  return {data:payload.data,errors:{},fetchedAt:payload.generatedAt,generatedAt:payload.generatedAt,rateLimit:null,requestCount:0,rateLimited:false,published:true,cached:false,details:{}};
}
