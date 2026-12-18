import {
  loadPublishedSnapshot, loadPullRequestDetails, loadWorkflowJobs,
  readSnapshot, writeSnapshot, snapshotIsFresh, getRateLimit
} from "./github-api.js";
import { STATUS, normalizeCheck, aggregateChecks, freshness } from "./status.js";
import { capabilities } from "./protocol-status.js";

const $ = id => document.getElementById(id);
let snapshot = null;
const PUBLISHED_STALE_AFTER_MS = 45 * 60 * 1000;
let refreshing = false;
let refreshTimer = null;
const esc = value => String(value ?? "").replace(/[&<>"']/g, ch => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" })[ch]);
const formatDate = value => value && Number.isFinite(Date.parse(value)) ? new Date(value).toLocaleString() : "Unknown";
const shortSha = value => value ? String(value).slice(0, 12) : "Unknown";
const githubLink = (url, label) => {
  try { const parsed = new URL(url); if (parsed.protocol !== "https:" || parsed.hostname !== "github.com") return esc(label); return '<a class="text-link" href="' + esc(parsed.href) + '" target="_blank" rel="noopener noreferrer">' + esc(label) + ' ↗</a>'; }
  catch { return esc(label); }
};
const pill = value => {
  const key = String(value ?? "UNKNOWN").toLowerCase().replaceAll("_", "-").replaceAll(" ", "-");
  return '<span class="status-pill status-' + esc(key) + '">' + esc(value ?? "UNKNOWN") + '</span>';
};
function setText(id, value) { const element = $(id); if (element) element.textContent = value === null || value === undefined || value === "" ? "Unknown" : String(value); }
function setStatus(id, value) { const element = $(id); if (!element) return; element.textContent = value; element.className = "status-pill status-" + String(value).toLowerCase().replaceAll("_", "-").replaceAll(" ", "-"); }
function setAlert(message, hidden = false) { const alert = $("alert"); if (!alert) return; alert.textContent = message; alert.hidden = hidden; }
function getData() { return snapshot?.data ?? {}; }
const MAINNET_READINESS_CACHE_KEY = "syj-mainnet-readiness-v1";
const MAINNET_STATUSES = ["Not started", "In progress", "Done", "Unknown"];
const MAINNET_CATEGORIES = ["Protocol and consensus", "Node, networking and security", "Operations and release"];
let mainnetRegister = null;
let mainnetCategoryFilter = "all";
export function validateMainnetRegister(value) {
  if (!value || value.schemaVersion !== 1 || !/^[a-f0-9]{40}$/.test(value.generatedFromCommit || "") || !Array.isArray(value.items) || value.items.length !== 27) throw new Error("Readiness register has an invalid schema or item count.");
  const ids = new Set();
  for (let index = 0; index < value.items.length; index += 1) {
    const item = value.items[index], expectedId = "MR-" + String(index + 1).padStart(2, "0");
    if (item.id !== expectedId || ids.has(item.id)) throw new Error("Readiness item IDs must be unique and ordered MR-01 to MR-27.");
    ids.add(item.id);
    if (!MAINNET_CATEGORIES.includes(item.category) || !MAINNET_STATUSES.includes(item.status)) throw new Error("Readiness item " + item.id + " has an invalid category or status.");
    let evidence;
    try { evidence = new URL(item.evidenceUrl); } catch { throw new Error("Readiness item " + item.id + " has an invalid evidence URL."); }
    if (evidence.protocol !== "https:" || evidence.hostname !== "github.com" || !evidence.pathname.startsWith("/SHalimoosavi/SAYANJALI-BLOCKCHAIN/blob/") || !/\/blob\/[a-f0-9]{40}\//.test(evidence.pathname)) throw new Error("Readiness item " + item.id + " evidence must be a commit-pinned repository permalink.");
    const updateDate = new Date((item.lastUpdated || "") + "T00:00:00Z");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(item.lastUpdated || "") || !Number.isFinite(updateDate.getTime()) || updateDate.toISOString().slice(0, 10) !== item.lastUpdated) throw new Error("Readiness item " + item.id + " has an invalid update date.");
    if (item.status === "Done" && (item.ownerSignoff !== "Owner sign-off: SHalimoosavi" || !/^https:\/\/github\.com\/SHalimoosavi\/SAYANJALI-BLOCKCHAIN\/pull\/\d+$/.test(item.prReference || ""))) throw new Error("Done readiness item " + item.id + " requires owner sign-off and a pull-request reference.");
    if (item.status === "In progress") {
      let progressEvidence;
      try { progressEvidence = new URL(item.progressEvidenceUrl); } catch { throw new Error("In-progress readiness item " + item.id + " requires progress evidence."); }
      const validPull = progressEvidence.protocol === "https:" && progressEvidence.hostname === "github.com" && /^\\/SHalimoosavi\\/SAYANJALI-BLOCKCHAIN\\/pull\\/\\d+$/.test(progressEvidence.pathname);
      const validCommit = progressEvidence.protocol === "https:" && progressEvidence.hostname === "github.com" && /^\\/SHalimoosavi\\/SAYANJALI-BLOCKCHAIN\\/blob\\/[a-f0-9]{40}\\/.+/.test(progressEvidence.pathname);
      if ((!validPull && !validCommit) || typeof item.progressEvidenceLabel !== "string" || !item.progressEvidenceLabel.trim()) throw new Error("In-progress readiness item " + item.id + " has invalid progress evidence.");
    }
  }
  return value;
}

export function summarizeMainnetReadiness(items) {
  const counts = Object.fromEntries(MAINNET_STATUSES.map(status => [status, items.filter(item => item.status === status).length]));
  return { counts, done: counts.Done, total: items.length, latestUpdate: items.map(item => item.lastUpdated).sort().at(-1) || "Unknown" };
}
export function filterMainnetItems(items, category = "all", status = "all") {
  return items.filter(item => (category === "all" || item.category === category) && (status === "all" || item.status === status));
}
export function mainnetBadgeRequired(items) { return items.some(item => item.status !== "Done"); }
function updateMainnetReadinessBadge(items) {
  const showBadge = mainnetBadgeRequired(items);
  for (const badge of document.querySelectorAll?.(".mainnet-badge") ?? []) badge.hidden = !showBadge;
}
function readinessStatusClass(status) { return String(status).toLowerCase().replaceAll(" ", "-"); }
function renderMainnetReadiness() {
  const content = $("mainnet-readiness-content"), list = $("mainnet-readiness-list");
  if (!mainnetRegister || !content || !list) return;
  content.hidden = false;
  const items = mainnetRegister.items;
  const summary = summarizeMainnetReadiness(items), counts = summary.counts;
  updateMainnetReadinessBadge(items);
  setText("mainnet-done-count", summary.done + " of " + summary.total + " items done");
  setText("mainnet-latest-update", "Latest update: " + summary.latestUpdate);
  const progress = $("mainnet-progress");
  if (progress) {
    progress.setAttribute("aria-label", MAINNET_STATUSES.map(status => status + ": " + counts[status]).join(", "));
    for (const status of MAINNET_STATUSES) {
      const segment = progress.querySelector?.('[data-progress-segment="' + status + '"]');
      if (segment) segment.style.flexBasis = (counts[status] / items.length * 100) + "%";
    }
  }
  for (const status of MAINNET_STATUSES) {
    const count = $("mainnet-progress-legend")?.querySelector?.('[data-progress-count="' + status + '"]');
    if (count) count.textContent = String(counts[status]);
  }
  const statusFilter = $("mainnet-status-filter")?.value ?? "all";
  const filtered = filterMainnetItems(items, mainnetCategoryFilter, statusFilter);
  setText("mainnet-filter-summary", "Showing " + filtered.length + " of " + items.length + " readiness items.");
  if (!filtered.length) { list.innerHTML = '<li class="mainnet-empty">No readiness items match these filters.</li>'; return; }
  const now = Date.now();
  list.innerHTML = filtered.map(item => {
    const updated = Date.parse(item.lastUpdated + "T00:00:00Z");
    const stale = Number.isFinite(updated) && now - updated > 90 * 24 * 60 * 60 * 1000;
    return '<li class="mainnet-readiness-item"><details><summary aria-expanded="false"><span class="mainnet-item-heading"><span class="mainnet-item-id">' + esc(item.id) + ' · ' + esc(item.category) + '</span><span class="mainnet-item-title">' + esc(item.title) + '</span></span><span class="mainnet-item-status status-' + esc(readinessStatusClass(item.status)) + '">' + esc(item.status) + '</span></summary><div class="mainnet-item-body"><p>' + esc(item.description) + '</p><div class="mainnet-item-meta"><span>Last updated: ' + esc(item.lastUpdated) + '</span>' + (stale ? '<span class="mainnet-stale">Stale · over 90 days</span>' : '') + '<a href="' + esc(item.evidenceUrl) + '" target="_blank" rel="noopener noreferrer">' + esc(item.evidenceLabel || "View evidence") + ' ↗</a>' + (item.progressEvidenceUrl ? '<a class="mainnet-progress-evidence" href="' + esc(item.progressEvidenceUrl) + '" target="_blank" rel="noopener noreferrer">' + esc(item.progressEvidenceLabel || "View progress evidence") + ' ↗</a>' : (item.progressEvidenceLabel ? '<span class="mainnet-progress-note">' + esc(item.progressEvidenceLabel) + '</span>' : '')) + '</div></div></details></li>';
  }).join("");
  for (const details of list.querySelectorAll?.("details") ?? []) {
    const summary = details.querySelector("summary");
    if (summary) {
      summary.setAttribute("aria-expanded", String(details.open));
      details.addEventListener("toggle", () => summary.setAttribute("aria-expanded", String(details.open)));
    }
  }
}
export async function loadMainnetReadiness() {
  const content = $("mainnet-readiness-content"), error = $("mainnet-readiness-error");
  if (!content || !error) return;
  try {
    const response = await fetch("./data/mainnet-readiness.json", { cache: "no-store" });
    if (!response.ok) throw new Error("HTTP " + response.status);
    mainnetRegister = validateMainnetRegister(await response.json());
    try { globalThis.localStorage?.setItem(MAINNET_READINESS_CACHE_KEY, JSON.stringify(mainnetRegister)); } catch {}
    error.hidden = true; error.textContent = "";
    renderMainnetReadiness();
  } catch (loadError) {
    let cached = null;
    try {
      const raw = globalThis.localStorage?.getItem(MAINNET_READINESS_CACHE_KEY);
      if (raw) cached = validateMainnetRegister(JSON.parse(raw));
    } catch {}
    if (cached) {
      mainnetRegister = cached; renderMainnetReadiness();
      error.textContent = "The published readiness file could not be loaded (" + (loadError?.message || "request failed") + "). Showing the last successfully loaded browser-cached register.";
      error.hidden = false;
    } else {
      mainnetRegister = null; content.hidden = true;
      error.textContent = "Mainnet readiness data could not be loaded (" + (loadError?.message || "request failed") + "). No cached register is available. Progress is unavailable; no completion count is displayed.";
      error.hidden = false;
    }
  }
}

function getErrors() { return snapshot?.errors ?? {}; }
function dateOfCommit(commit) { return commit?.commit?.author?.date || commit?.commit?.committer?.date || null; }
function overallState() {
  const errors = Object.keys(getErrors());
  if (!snapshot) return { label: "Awaiting first response", kind: "unknown", detail: "No repository snapshot is available yet." };
  if (snapshot.rateLimited) return { label:"Rate limited",kind:"failing",detail:snapshot.hasData ? "GitHub has paused the fallback API. Previously loaded dashboard data remains visible." : "GitHub has paused requests and no published or locally saved snapshot is available yet." };
  if (snapshot.published) {
    const age = freshness(snapshot.generatedAt || snapshot.fetchedAt, Date.now(), PUBLISHED_STALE_AFTER_MS);
    if (age.state === "STALE") return {label:"Published snapshot · stale",kind:"pending",detail:"Showing the last successfully generated public repository snapshot. A newer scheduled refresh has not been published."};
    const ci = aggregateChecks(snapshot.data?.mainChecks);
    if (ci === STATUS.FAILING) return {label:"Main CI failing",kind:"failing",detail:"At least one non-publisher check on the current main commit has failed."};
    if (ci === STATUS.PENDING) return {label:"Main CI pending",kind:"pending",detail:"One or more non-publisher checks on the current main commit are still running."};
    if (ci === STATUS.PASSING) return {label:"Main CI passing",kind:"passing",detail:"All observed non-publisher checks on the current main commit passed."};
    return {label:"Published snapshot · CI unknown",kind:"unknown",detail:"The public snapshot is available, but current main CI evidence is incomplete or unavailable."};
  }
  if (errors.length) return { label:"Partial evidence",kind:"pending",detail:errors.length + " source(s) unavailable. " + (snapshot.hasData ? "Previously available values remain visible." : "No previous snapshot is available.") };
  if (snapshot.cached) return { label: "Cached snapshot", kind: "unknown", detail: "Showing locally saved evidence; refresh is not needed yet." };
  return { label: "Connected", kind: "passing", detail: "Repository data retrieved from the public GitHub REST API." };
}
function renderOverview() {
  const data = getData(), errors = getErrors(), rate = snapshot?.published ? null : snapshot?.rateLimit ?? getRateLimit();
  const state = overallState();
  setText("overall-status", state.label);
  setText("status-description", state.detail + " No live blockchain node connection is implied.");
  const dot = $("hero-connection-dot");
  if (dot) dot.className = "api-dot " + (state.kind === "passing" ? "api-dot-connected" : state.kind === "failing" ? "api-dot-failed" : state.kind === "pending" ? "api-dot-partial" : "");
  setStatus("connection", state.label.toUpperCase());
  const stamp = snapshot?.generatedAt || snapshot?.fetchedAt;
  setText("last-updated", formatDate(stamp));
  const age = freshness(stamp, Date.now(), snapshot?.published ? PUBLISHED_STALE_AFTER_MS : 5 * 60 * 1000);
  setText("freshness-note", age.state === "FRESH" ? "Fresh" : age.state === "STALE" ? "Stale" : "Unknown");
  setText("rate-limit", snapshot?.published ? "GitHub Actions" : rate?.remaining === null || rate?.remaining === undefined ? "Unknown" : String(rate.remaining) + " / " + String(rate.limit ?? "Unknown"));
  const resetNote = $("rate-reset");
  const resetTime = rate?.reset;
  if (resetNote) {
    const hasResetTime = typeof resetTime === "string" && Number.isFinite(Date.parse(resetTime));
    resetNote.hidden = !hasResetTime;
    resetNote.textContent = hasResetTime ? "Reset " + formatDate(resetTime) : "";
  }
  const repo = data.repository ?? {};
  const commit = data.mainCommit ?? {};
  const pulls = data.pulls;
  const issues = data.issues;
  setText("default-branch", repo.default_branch);
  setText("health-default-branch", repo.default_branch);
  setText("visibility", repo.visibility ? repo.visibility + " repository" : "Visibility unknown");
  setText("health-visibility", repo.visibility);
  setText("open-pr-count", errors.pulls && !Array.isArray(pulls) ? "Unknown" : Array.isArray(pulls) ? pulls.length : "Unknown");
  setText("open-issue-count", errors.issues && !Array.isArray(issues) ? "Unknown" : Array.isArray(issues) ? issues.filter(item => !item.pull_request).length : "Unknown");
  setText("hero-main-sha", shortSha(commit.sha));
  setText("main-sha", shortSha(commit.sha));
  setText("main-date", formatDate(dateOfCommit(commit)));
  const branches = data.branches;
  setText("branch-count", Array.isArray(branches) ? String(branches.length) + (branches.length === 100 ? "+" : "") : "Unknown");
  const protection = data.mainProtection;
  const protectionLabel = protection?.status === "protected"
    ? "Protected · " + (Number.isInteger(protection.rulesetCount) ? protection.rulesetCount + (protection.rulesetCount === 1 ? " active rule" : " active rules") : "active rules")
    : protection?.status === "not_protected" ? "Not protected" : "Unknown";
  setText("branch-protection", protectionLabel);
  setText("security-posture", "Unknown · alert evidence not loaded");
  renderMainChecks();
}
function renderMainChecks() {
  const target = $("main-checks"), checks = getData().mainChecks;
  if (!target) return;
  if (!Array.isArray(checks)) {
    target.innerHTML = '<p class="muted">' + esc(getErrors().mainChecks || "Check evidence unavailable.") + '</p>';
    setText("main-check-status", "Unknown");
    setText("main-check-count", "Evidence unavailable");
    return;
  }
  const state = aggregateChecks(checks);
  target.innerHTML = checks.length ? checks.slice(0, 12).map(item =>
    '<div class="evidence-row"><span>' + esc(item.name || "Unnamed check") + '</span>' + pill(normalizeCheck(item)) + '</div>'
  ).join("") : '<p class="muted">No check runs returned. This is not proof that required checks are configured.</p>';
  setText("main-check-status", checks.length ? state : "Unknown");
  setText("main-check-count", checks.length + " observed check run(s)");
}
function runState(run) {
  if (run?.status && run.status !== "completed") return ["queued","in_progress","requested","waiting","pending"].includes(run.status) ? STATUS.PENDING : STATUS.UNKNOWN;
  switch (run?.conclusion) {
    case "success": return STATUS.PASSING;
    case "failure": case "timed_out": case "action_required": case "startup_failure": return STATUS.FAILING;
    case "cancelled": return STATUS.CANCELLED;
    case "skipped": case "neutral": return STATUS.SKIPPED;
    default: return STATUS.UNKNOWN;
  }
}
function renderPullRequests() {
  const target = $("pr-list"); if (!target) return;
  const pulls = getData().pulls;
  if (!Array.isArray(pulls)) { target.innerHTML = '<p class="muted">' + esc(getErrors().pulls || "Pull-request data unavailable. No empty-state conclusion can be made.") + '</p>'; setText("pr-summary", "Unknown"); return; }
  const authorFilter = $("pr-author")?.value ?? "all";
  const draftFilter = $("pr-draft")?.value ?? "all";
  const filtered = pulls.filter(pr => (authorFilter === "all" || pr.user?.login === authorFilter) && (draftFilter === "all" || (draftFilter === "draft" ? pr.draft : !pr.draft)));
  const authors = [...new Set(pulls.map(pr => pr.user?.login).filter(Boolean))].sort();
  const author = $("pr-author");
  if (author) { const old = author.value; author.innerHTML = '<option value="all">All authors</option>' + authors.map(name => '<option value="' + esc(name) + '">' + esc(name) + '</option>').join(""); author.value = authors.includes(old) ? old : "all"; }
  setText("pr-summary", filtered.length + " shown");
  if (!filtered.length) { target.innerHTML = '<div class="empty-state">No pull requests match these filters.</div>'; return; }
  target.innerHTML = filtered.map(pr => {
    const detail = snapshot.details?.prs?.[pr.number];
    const publishedCheck = pr.checkStatus?.status ?? "not_loaded";
    const checkState = ({success:"PASSING",failure:"FAILING",pending:"PENDING",unknown:"UNKNOWN",unavailable:"Unavailable",not_loaded:"Not loaded"})[publishedCheck] ?? "Unknown";
    const review = detail?.reviews ? reviewState(detail.reviews) : "Not loaded";
    const behind = detail?.behindBy === null || detail?.behindBy === undefined ? "Not checked" : detail.behindBy + " commit(s) behind";
    return '<article class="activity-item"><div class="activity-top"><div><h4>' + githubLink(pr.html_url, "PR #" + pr.number + " · " + (pr.title || "Untitled pull request")) + '</h4><p>' + esc(pr.head?.ref || "Unknown") + ' → ' + esc(pr.base?.ref || "Unknown") + ' · ' + esc(pr.user?.login || "Unknown author") + ' · ' + (pr.draft ? "Draft" : "Ready for review") + '</p></div>' + pill(checkState) + '</div><p>Mergeability: ' + esc(pr.mergeable === true ? "Mergeable" : pr.mergeable === false ? "Not mergeable" : "Unknown") + ' · Review: ' + esc(review) + ' · Base freshness: ' + esc(behind) + '</p><div class="activity-actions"><button class="small-button" type="button" data-action="pr-details" data-pr="' + esc(pr.number) + '">' + (detail ? "Refresh review evidence" : "Load checks & review evidence") + '</button></div>' + (detail?.errors?.some(Boolean) ? '<div class="details-output">' + esc(detail.errors.filter(Boolean).join(" · ")) + '</div>' : "") + (detail ? '<div class="details-output">Observed checks: ' + esc(detail.checks?.length ?? "Unknown") + ' · Base freshness: ' + esc(behind) + '. Required-check policy remains Unknown.</div>' : "") + '</article>';
  }).join("");
}
function reviewState(reviews) {
  const latest = new Map();
  for (const review of reviews ?? []) if (review.user?.login && review.state) latest.set(review.user.login, review.state);
  const values = [...latest.values()];
  if (values.includes("CHANGES_REQUESTED")) return "Changes requested";
  if (values.includes("APPROVED")) return "Approved";
  return values.length ? "Commented / pending" : "No approval recorded";
}
function renderWorkflows() {
  const target = $("workflow-list"); if (!target) return;
  const runs = getData().runs?.workflow_runs;
  if (!Array.isArray(runs)) { target.innerHTML = '<p class="muted">' + esc(getErrors().runs || "Workflow data unavailable. No empty-state conclusion can be made.") + '</p>'; setText("run-summary", "Unknown"); return; }
  const filter = $("run-filter")?.value ?? "all";
  const filtered = runs.filter(run => filter === "all" || (filter === "unknown" ? runState(run) === STATUS.UNKNOWN : filter === "in_progress" ? run.status === "in_progress" : run.conclusion === filter));
  setText("run-summary", filtered.length + " shown · " + runs.length + " retrieved");
  if (!filtered.length) { target.innerHTML = '<div class="empty-state">No workflow runs match this filter.</div>'; return; }
  target.innerHTML = filtered.map(run => {
    const jobs = snapshot.details?.runs?.[run.id];
    const conclusion = runState(run);
    return '<article class="activity-item"><div class="activity-top"><div><h4>' + githubLink(run.html_url, run.name || "Workflow run") + (run.publisher ? ' <span class="status-pill status-unknown">Publisher</span>' : '') + '</h4><p>Run ' + esc(run.id) + ' · ' + esc(run.head_branch || "Unknown branch") + ' · ' + esc(shortSha(run.head_sha)) + '</p></div>' + pill(conclusion) + '</div><p>' + esc(run.event || "Unknown event") + ' · Updated ' + esc(formatDate(run.updated_at || run.created_at)) + '</p><div class="activity-actions"><button class="small-button" type="button" data-action="run-jobs" data-run="' + esc(run.id) + '">' + (jobs ? "Refresh job evidence" : "Load job details") + '</button></div>' + (jobs ? '<div class="details-output">' + jobs.map(job => esc(job.name || "Unnamed job") + ": " + esc(job.conclusion || job.status || "Unknown")).join(" · ") + '</div>' : "") + '</article>';
  }).join("");
}
function renderCommitChart() {
  const target = $("commit-chart"), commits = getData().commits;
  if (!target) return;
  if (!Array.isArray(commits) || commits.length === 0) { target.innerHTML = '<p class="muted">' + esc(getErrors().commits || "No dated commit records were returned.") + '</p>'; return; }
  const now = new Date();
  const days = Array.from({length:7}, (_, index) => {
    const day = new Date(now); day.setHours(0,0,0,0); day.setDate(day.getDate() - (6 - index));
    return { date:day, count:0, label:day.toLocaleDateString(undefined,{weekday:"short"}) };
  });
  for (const commit of commits) {
    const stamp = dateOfCommit(commit);
    if (!stamp) continue;
    const day = new Date(stamp); day.setHours(0,0,0,0);
    const bucket = days.find(item => item.date.getTime() === day.getTime());
    if (bucket) bucket.count += 1;
  }
  const max = Math.max(1, ...days.map(day => day.count));
  target.innerHTML = days.map(day => '<div class="chart-day"><strong>' + day.count + '</strong><div class="chart-bar-track"><div class="chart-bar" style="height:' + Math.max(day.count ? 5 : 2, Math.round(day.count / max * 62)) + 'px"></div></div><small>' + esc(day.label) + '</small></div>').join("");
}
function renderCommits() {
  const commits = getData().commits;
  setText("commit-total", Array.isArray(commits) ? commits.length + " records · first page" : "Unknown");
  renderCommitChart();
  const target = $("commit-list"); if (!target) return;
  if (!Array.isArray(commits)) { target.innerHTML = '<p class="muted">' + esc(getErrors().commits || "Commit data unavailable.") + '</p>'; return; }
  target.innerHTML = commits.slice(0,8).map(commit => '<div class="commit-item"><div><strong>' + githubLink(commit.html_url, shortSha(commit.sha)) + '</strong><small>' + esc((commit.commit?.message || "Commit message unavailable").split("\n")[0]) + '</small></div><small>' + esc(formatDate(dateOfCommit(commit))) + '</small></div>').join("") || '<p class="muted">No commit records returned.</p>';
}
function renderSecurity() {
  const security = getData().security ?? {};
  const items = [
    ["codeScanning", "code-alert-state", "code-alert-list"],
    ["dependabot", "dependabot-state", "dependabot-list"]
  ];
  for (const [key, stateId, listId] of items) {
    const record = security[key];
    const target = $(listId);
    if (!record || record.status !== "available" || !record.openBySeverity) {
      setStatus(stateId, "UNAVAILABLE");
      if (target) target.innerHTML = '<p class="muted">Not publicly available · ' + githubLink(record?.link || (key === "codeScanning" ? "https://github.com/SHalimoosavi/SAYANJALI-BLOCKCHAIN/security/code-scanning" : "https://github.com/SHalimoosavi/SAYANJALI-BLOCKCHAIN/security/dependabot"), "view Security tab") + '</p>';
      continue;
    }
    setStatus(stateId, "AVAILABLE");
    const counts = record.openBySeverity;
    if (target) target.innerHTML = '<p><strong>' + esc(record.totalOpen) + ' open alert(s)</strong></p><p class="muted">Critical: ' + esc(counts.critical) + ' · High: ' + esc(counts.high) + ' · Medium: ' + esc(counts.medium) + ' · Low: ' + esc(counts.low) + (counts.unknown ? ' · Unknown severity: ' + esc(counts.unknown) : '') + '</p>' + githubLink(record.link, "view Security tab");
  }
  const code = security.codeScanning, dependabot = security.dependabot;
  setText("security-posture", [code?.status === "available" ? "Code scanning counts available" : "Code scanning not publicly available", dependabot?.status === "available" ? "Dependabot counts available" : "Dependabot not publicly available"].join(" · "));
}
function renderCapabilities() {
  const target = $("protocol-list"); if (!target) return;
  const counts = {};
  for (const item of capabilities) counts[item.state] = (counts[item.state] ?? 0) + 1;
  const summary = $("protocol-summary");
  if (summary) summary.innerHTML = Object.entries(counts).map(([state,count]) => '<span>' + esc(state) + ' · ' + count + '</span>').join("");
  target.innerHTML = capabilities.map(item => {
    const stateClass = String(item.state).toLowerCase().replaceAll("_","-").replaceAll(" ","-");
    return '<article class="capability-card"><div class="capability-top"><h3>' + esc(item.name) + '</h3>' + pill(item.state) + '</div><p>' + esc(item.scope) + '</p>' + githubLink(item.evidence, "View source evidence") + '</article>';
  }).join("");
}
function renderAll() {
  renderOverview(); renderPullRequests(); renderWorkflows(); renderCommits(); renderSecurity();
}
export async function refresh() {
  if (refreshing) return;
  refreshing = true;
  const button = $("refresh");
  if (button) { button.disabled = true; button.innerHTML = '<span aria-hidden="true">↻</span> Refreshing'; }
  setStatus("connection", "REFRESHING");
  const state = $("overall-status"); if (state) state.textContent = "Refreshing published repository data";
  const main = $("main"); if (main) main.setAttribute("aria-busy", "true");
  try {
    const result = await loadPublishedSnapshot();
    const previous = snapshot;
    snapshot = {
      ...result,
      hasData: Object.keys(result.data ?? {}).length > 0,
      details: previous?.details ?? {}
    };
    writeSnapshot(snapshot);
    renderAll();
    setAlert("", true);
    const age = freshness(snapshot.generatedAt, Date.now(), PUBLISHED_STALE_AFTER_MS);
    setStatus("connection", age.state === "STALE" ? "STALE SNAPSHOT" : "PUBLISHED SNAPSHOT");
    setText("data-source-state", "Generated by GitHub Actions · " + formatDate(snapshot.generatedAt) + " · public snapshot · no browser GitHub API calls for summary values.");
  } catch (error) {
    if (snapshot) {
      snapshot.rateLimited = false;
      snapshot.errors = { ...(snapshot.errors ?? {}), refresh: error?.message ?? "Published data refresh failed." };
      writeSnapshot(snapshot);
      renderAll();
    }
    setStatus("connection", "ERROR");
    setAlert((error?.message ?? "Unable to load published dashboard data.") + (snapshot?.hasData ? " Previously loaded values remain visible." : " No published snapshot is available yet."), false);
    setText("overall-status", snapshot?.hasData ? overallState().label : "Refresh failed");
    const age = freshness(snapshot?.generatedAt || snapshot?.fetchedAt, Date.now(), PUBLISHED_STALE_AFTER_MS);
    setText("freshness-note", snapshot?.hasData ? (age.state === "STALE" ? "Stale · update pending" : "Previously loaded data") : "No published snapshot available");
  } finally {
    refreshing = false;
    if (button) { button.disabled = false; button.innerHTML = '<span aria-hidden="true">↻</span> Refresh'; }
    if (main) main.setAttribute("aria-busy", "false");
  }
}
async function loadPrDetails(number) {
  const pr = (getData().pulls ?? []).find(item => item.number === Number(number));
  if (!pr) return;
  const button = document.querySelector?.('[data-action="pr-details"][data-pr="' + number + '"]');
  if (button) { button.disabled = true; button.textContent = "Loading evidence…"; }
  try {
    const detail = await loadPullRequestDetails(pr);
    snapshot.details ??= {}; snapshot.details.prs ??= {}; snapshot.details.prs[number] = detail;
    writeSnapshot(snapshot); renderPullRequests();
  } catch (error) {
    snapshot.details ??= {}; snapshot.details.prs ??= {}; snapshot.details.prs[number] = { errors:[error?.message ?? "Unavailable"] };
    renderPullRequests();
  }
}
async function loadRunJobs(runId) {
  const button = document.querySelector?.('[data-action="run-jobs"][data-run="' + runId + '"]');
  if (button) { button.disabled = true; button.textContent = "Loading jobs…"; }
  try {
    const jobs = await loadWorkflowJobs(runId);
    snapshot.details ??= {}; snapshot.details.runs ??= {}; snapshot.details.runs[runId] = jobs;
    writeSnapshot(snapshot); renderWorkflows();
  } catch (error) {
    snapshot.details ??= {}; snapshot.details.runs ??= {}; snapshot.details.runs[runId] = [{name:error?.message ?? "Job details unavailable",status:"unknown"}];
    renderWorkflows();
  }
}

function setupNavigation() {
  const toggle = $("mobile-nav-toggle"), menu = $("mobile-nav");
  if (toggle && menu) {
    toggle.addEventListener("click", () => {
      menu.hidden = !menu.hidden;
      toggle.setAttribute("aria-expanded", String(!menu.hidden));
      toggle.setAttribute("aria-label", menu.hidden ? "Open section navigation" : "Close section navigation");
    });
    menu.addEventListener("click", event => {
      if (event.target?.closest?.("a")) {
        menu.hidden = true; toggle.setAttribute("aria-expanded", "false");
      }
    });
  }
  const links = [...(document.querySelectorAll?.("[data-section-link]") ?? [])];
  const sections = [...(document.querySelectorAll?.(".section[id],.overview-section[id]") ?? [])];
  const activate = id => links.forEach(link => {
    const active = link.getAttribute("href") === "#" + id;
    link.classList.toggle("is-active", active);
    if (active) link.setAttribute("aria-current", "location"); else link.removeAttribute("aria-current");
  });
  links.forEach(link => link.addEventListener("click", () => activate(link.getAttribute("href")?.slice(1) ?? "")));
  activate("overview");
  if (typeof globalThis.IntersectionObserver === "function" && sections.length) {
    const observer = new globalThis.IntersectionObserver(entries => {
      for (const entry of entries) if (entry.isIntersecting) activate(entry.target.id);
    }, { rootMargin:"-12% 0px -65% 0px", threshold:[0,.2] });
    sections.forEach(section => observer.observe(section));
  }
}
function setupHowItWorks() {
  const pauseButtons = [...(document.querySelectorAll?.("[data-how-pause]") ?? [])];
  pauseButtons.forEach(button => button.addEventListener("click", () => {
    const card = button.closest?.("[data-how-card]");
    if (!card) return;
    const paused = card.classList.toggle("is-paused");
    button.setAttribute("aria-pressed", String(paused));
    button.textContent = paused ? "Resume motion" : "Pause motion";
  }));

  const dialog = $("diagram-dialog");
  const dialogImage = $("diagram-dialog-image");
  const dialogTitle = $("diagram-dialog-title");
  [...(document.querySelectorAll?.("[data-how-zoom]") ?? [])].forEach(button => {
    button.addEventListener("click", () => {
      if (!dialog || typeof dialog.showModal !== "function" || !dialogImage) return;
      dialogImage.src = button.dataset.zoomSrc || "";
      dialogImage.alt = button.dataset.zoomAlt || "Enlarged diagram";
      if (dialogTitle) dialogTitle.textContent = button.getAttribute("aria-label")?.replace(/^Enlarge /, "") || "Diagram detail";
      dialog.showModal();
    });
  });
  $("diagram-dialog-close")?.addEventListener("click", () => dialog?.close?.());
  dialog?.addEventListener?.("click", event => {
    if (event.target === dialog) dialog.close();
  });
}
function setupActions() {
  $("refresh")?.addEventListener("click", refresh);
  $("refresh-interval")?.addEventListener("change", configureAutoRefresh);
  $("pr-author")?.addEventListener("change", renderPullRequests);
  $("pr-draft")?.addEventListener("change", renderPullRequests);
  $("run-filter")?.addEventListener("change", renderWorkflows);
  $("mainnet-status-filter")?.addEventListener("change", renderMainnetReadiness);
  $("mainnet-category-filters")?.addEventListener("click", event => {
    const button = event.target?.closest?.("[data-category-filter]");
    if (!button) return;
    mainnetCategoryFilter = button.dataset.categoryFilter || "all";
    for (const chip of $("mainnet-category-filters")?.querySelectorAll?.("[data-category-filter]") ?? []) {
      const active = chip.dataset.categoryFilter === mainnetCategoryFilter;
      chip.classList.toggle("is-active", active);
      chip.setAttribute("aria-pressed", String(active));
    }
    renderMainnetReadiness();
  });
  $("pr-list")?.addEventListener("click", event => { const button = event.target?.closest?.("[data-action=pr-details]"); if (button) loadPrDetails(button.dataset.pr); });
  $("workflow-list")?.addEventListener("click", event => { const button = event.target?.closest?.("[data-action=run-jobs]"); if (button) loadRunJobs(button.dataset.run); });
}
function configureAutoRefresh() {
  if (refreshTimer) clearInterval(refreshTimer);
  const interval = Number($("refresh-interval")?.value ?? 900000);
  if (interval > 0) refreshTimer = setInterval(() => {
    if (document.visibilityState === "visible" && !snapshot?.rateLimited) refresh();
  }, interval);
}
renderCapabilities();
setupNavigation();
setupHowItWorks();
setupActions();
configureAutoRefresh();
loadMainnetReadiness();
async function initializeDashboard() {
  try {
    snapshot = await loadPublishedSnapshot();
    snapshot.hasData = Object.keys(snapshot.data ?? {}).length > 0;
    renderAll();
    setStatus("connection", freshness(snapshot.generatedAt, Date.now(), PUBLISHED_STALE_AFTER_MS).state === "STALE" ? "STALE SNAPSHOT" : "PUBLISHED SNAPSHOT");
    setText("data-source-state", "Generated by GitHub Actions · " + formatDate(snapshot.generatedAt) + " · no browser GitHub API calls for summary values.");
    if (freshness(snapshot.generatedAt, Date.now(), PUBLISHED_STALE_AFTER_MS).state === "STALE") setText("freshness-note", "Stale · update pending");
    return;
  } catch { snapshot = readSnapshot(); }
  if (snapshot) {
    snapshot.hasData = Object.keys(snapshot.data ?? {}).length > 0;
    snapshot.cached = snapshotIsFresh(snapshot);
    renderAll();
    if (snapshot.cached) {
      setStatus("connection", "CACHED");
      setText("overall-status", "Cached snapshot");
      setText("status-description", "A recent successful snapshot was restored from this browser. No refresh request was needed.");
      setText("data-source-state", "Restored from local browser storage · last verified " + formatDate(snapshot.fetchedAt));
    } else refresh();
  } else refresh();
}
initializeDashboard();
