const OWNER = "SHalimoosavi";
const REPO = "SAYANJALI-BLOCKCHAIN";
const API = "https://api.github.com";
const REPO_API = `${API}/repos/${OWNER}/${REPO}`;
const cache = new Map();
const DEFAULT_TIMEOUT = 12000;
const MAX_RETRIES = 2;
let rateLimit = { remaining: null, limit: null, reset: null };

export class GitHubApiError extends Error {
  constructor(message, { status = 0, retryAfter = null, rateLimit = false } = {}) {
    super(message); this.name = "GitHubApiError"; this.status = status; this.retryAfter = retryAfter; this.rateLimit = rateLimit;
  }
}

function safeMessage(status, payload) {
  if (status === 401 || status === 403) return "GitHub denied this public API request or the rate limit was reached.";
  if (status === 404) return "The requested public GitHub resource was not found or is not publicly accessible.";
  if (status >= 500) return "GitHub is temporarily unavailable.";
  const detail = typeof payload?.message === "string" ? payload.message.slice(0, 160) : "Request failed.";
  return `GitHub API returned HTTP ${status}: ${detail}`;
}

function retryDelay(response, attempt) {
  const retryAfter = Number(response?.headers?.get("Retry-After"));
  if (Number.isFinite(retryAfter) && retryAfter > 0) return Math.min(retryAfter * 1000, 15000);
  const reset = Number(response?.headers?.get("X-RateLimit-Reset"));
  if (response?.status === 403 && Number.isFinite(reset) && reset * 1000 > Date.now()) return Math.min(reset * 1000 - Date.now(), 15000);
  return Math.min(500 * (2 ** attempt), 4000);
}

function updateRateLimit(headers) {
  const remaining = headers.get("X-RateLimit-Remaining");
  const limit = headers.get("X-RateLimit-Limit");
  const reset = headers.get("X-RateLimit-Reset");
  if (remaining !== null) rateLimit.remaining = Number(remaining);
  if (limit !== null) rateLimit.limit = Number(limit);
  if (reset !== null) rateLimit.reset = Number(reset) * 1000;
}

export function getRateLimit() { return { ...rateLimit }; }

export async function requestJson(url, { timeoutMs = DEFAULT_TIMEOUT, retries = MAX_RETRIES } = {}) {
  const parsed = new URL(url);
  const allowedPath = `/repos/${OWNER}/${REPO}`;
  if (parsed.origin !== API || (parsed.pathname !== allowedPath && !parsed.pathname.startsWith(`${allowedPath}/`))) throw new GitHubApiError("Request blocked: URL is outside the configured repository API.");
  const cached = cache.get(url);
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const headers = { Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" };
      if (cached?.etag) headers["If-None-Match"] = cached.etag;
      const response = await fetch(url, { method: "GET", headers, signal: controller.signal, credentials: "omit", redirect: "error", cache: "no-store" });
      updateRateLimit(response.headers);
      if (response.status === 304 && cached) return { data: cached.data, fromCache: true, fetchedAt: cached.fetchedAt };
      if (!response.ok) {
        let payload = null; try { payload = await response.json(); } catch { /* response body is intentionally not surfaced */ }
        const limited = response.status === 429 || (response.status === 403 && response.headers.get("X-RateLimit-Remaining") === "0");
        if ((limited || [502, 503, 504].includes(response.status)) && attempt < retries) {
          await new Promise(resolve => setTimeout(resolve, retryDelay(response, attempt)));
          continue;
        }
        throw new GitHubApiError(safeMessage(response.status, payload), { status: response.status, retryAfter: response.headers.get("Retry-After"), rateLimit: limited });
      }
      const data = await response.json();
      const entry = { data, etag: response.headers.get("ETag"), fetchedAt: new Date().toISOString() };
      cache.set(url, entry);
      return { data, fromCache: false, fetchedAt: entry.fetchedAt };
    } catch (error) {
      if (error instanceof GitHubApiError) throw error;
      if (attempt < retries && error?.name !== "AbortError") { await new Promise(resolve => setTimeout(resolve, 500 * (2 ** attempt))); continue; }
      throw new GitHubApiError(error?.name === "AbortError" ? "GitHub API request timed out." : "GitHub API could not be reached.");
    } finally { clearTimeout(timeout); }
  }
  throw new GitHubApiError("GitHub API retry limit reached.");
}

export async function getAllPages(url, maxPages = 5) {
  const all = []; let next = url; let pages = 0; let lastFetchedAt = null; let usedCache = true;
  while (next && pages < maxPages) {
    const result = await requestJson(next);
    if (!Array.isArray(result.data)) throw new GitHubApiError("GitHub returned an unexpected collection response.");
    all.push(...result.data); pages += 1; lastFetchedAt = result.fetchedAt; usedCache = usedCache && result.fromCache;
    next = null;
    // GitHub's Link header is not available here; use page-length as a safe bounded pagination signal.
    const parsed = new URL(url); const perPage = Number(parsed.searchParams.get("per_page") || 30);
    if (result.data.length === perPage) { parsed.searchParams.set("page", String(pages + 1)); next = parsed.toString(); }
  }
  return { data: all, fetchedAt: lastFetchedAt, fromCache: usedCache, pages, capped: pages === maxPages && all.length > 0 };
}

export const endpoints = Object.freeze({
  repository: `${REPO_API}`,
  mainCommit: `${REPO_API}/commits/main`,
  branches: `${REPO_API}/branches?per_page=100&page=1`,
  pulls: `${REPO_API}/pulls?state=all&per_page=100&page=1`,
  issues: `${REPO_API}/issues?state=open&per_page=100&page=1`,
  runs: `${REPO_API}/actions/runs?per_page=30&page=1`,
  commits: `${REPO_API}/commits?sha=main&per_page=12&page=1`,
  workflows: `${REPO_API}/actions/workflows?per_page=100&page=1`,
  codeScanning: `${REPO_API}/code-scanning/alerts?per_page=50&page=1`,
  dependabot: `${REPO_API}/dependabot/alerts?per_page=50&page=1`
});

export async function loadDashboardData() {
  const keys = Object.entries(endpoints);
  const paged = new Set(["branches", "pulls", "issues", "commits"]);
  const settled = await Promise.allSettled(keys.map(([key, url]) => paged.has(key) ? getAllPages(url, 5) : requestJson(url)));
  const data = {}; const errors = {}; const fetched = [];
  settled.forEach((result, index) => {
    const key = keys[index][0];
    if (result.status === "fulfilled") { data[key] = result.value.data; fetched.push(result.value.fetchedAt); }
    else errors[key] = result.reason instanceof Error ? result.reason.message : "Unknown API error.";
  });
  if (data.mainCommit?.sha) {
    const mainSha = encodeURIComponent(data.mainCommit.sha);
    const [checksResult, statusResult] = await Promise.allSettled([
      requestJson(`${REPO_API}/commits/${mainSha}/check-runs?per_page=100`),
      requestJson(`${REPO_API}/commits/${mainSha}/status`)
    ]);
    if (checksResult.status === "fulfilled") { data.mainChecks = checksResult.value.data?.check_runs ?? []; fetched.push(checksResult.value.fetchedAt); }
    else errors.mainChecks = checksResult.reason?.message || "Main check runs unavailable.";
    if (statusResult.status === "fulfilled") { data.mainStatus = statusResult.value.data; fetched.push(statusResult.value.fetchedAt); }
    else errors.mainStatus = statusResult.reason?.message || "Combined main status unavailable.";
  }
  const prs = Array.isArray(data.pulls) ? data.pulls : [];
  const openPrs = prs.filter(pr => pr.state === "open");
  const checkResults = await Promise.allSettled(openPrs.slice(0, 30).map(async pr => {
    const url = `${REPO_API}/commits/${encodeURIComponent(pr.head?.sha || "")}/check-runs?per_page=100`;
    const result = await requestJson(url);
    return { number: pr.number, checks: result.data?.check_runs ?? [], fetchedAt: result.fetchedAt };
  }));
  data.pullChecks = {}; checkResults.forEach((r, i) => { const number = openPrs[i]?.number; if (r.status === "fulfilled") { data.pullChecks[number] = r.value.checks; fetched.push(r.value.fetchedAt); } else errors[`pullChecks.${number}`] = r.reason?.message || "Check data unavailable."; });
  const reviewResults = await Promise.allSettled(openPrs.slice(0, 20).map(async pr => {
    const result = await requestJson(`${REPO_API}/pulls/${pr.number}/reviews?per_page=100`);
    return { number: pr.number, reviews: result.data, fetchedAt: result.fetchedAt };
  }));
  data.pullReviews = {}; reviewResults.forEach((r, i) => { const number = openPrs[i]?.number; if (r.status === "fulfilled") { data.pullReviews[number] = r.value.reviews; fetched.push(r.value.fetchedAt); } else errors[`pullReviews.${number}`] = r.reason?.message || "Review data unavailable."; });
  const comparisons = await Promise.allSettled(openPrs.slice(0, 20).map(async pr => {
    const base = encodeURIComponent(pr.base?.ref || "main"); const head = encodeURIComponent(pr.head?.sha || "");
    const result = await requestJson(`${REPO_API}/compare/${base}...${head}`);
    return { number: pr.number, behindBy: result.data?.behind_by ?? null, fetchedAt: result.fetchedAt };
  }));
  data.pullFreshness = {}; comparisons.forEach((r, i) => { const number = openPrs[i]?.number; if (r.status === "fulfilled") { data.pullFreshness[number] = r.value.behindBy; fetched.push(r.value.fetchedAt); } else errors[`pullFreshness.${number}`] = r.reason?.message || "Base freshness unavailable."; });
  const inspectedRuns = (data.runs?.workflow_runs ?? []).slice(0, 8);
  const jobResults = await Promise.allSettled(inspectedRuns.map(async run => {
    const result = await requestJson(`${REPO_API}/actions/runs/${run.id}/jobs?per_page=100`);
    return { runId: run.id, jobs: result.data?.jobs ?? [], fetchedAt: result.fetchedAt };
  }));
  data.workflowJobs = {}; data.failedJobs = {};
  jobResults.forEach((r, i) => { if (r.status === "fulfilled") { data.workflowJobs[r.value.runId] = r.value.jobs; data.failedJobs[r.value.runId] = r.value.jobs.filter(job => job.conclusion === "failure").map(job => job.name); fetched.push(r.value.fetchedAt); } else errors[`workflowJobs.${inspectedRuns[i]?.id}`] = "Workflow job details unavailable."; });
  return { data, errors, fetchedAt: fetched.sort().at(-1) ?? null, rateLimit: getRateLimit() };
}
