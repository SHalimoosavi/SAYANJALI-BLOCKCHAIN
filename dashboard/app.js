import { loadDashboardData } from "./github-api.js";
import { STATUS, normalizeCheck, normalizeCombinedStatus, classifyReadiness, freshness } from "./status.js";
import { capabilities } from "./protocol-status.js";

const $ = id => document.getElementById(id);
let snapshot = null;
let refreshing = false;
let lastSuccess = null;
const esc = value => String(value ?? "").replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]);
const date = value => value && Number.isFinite(Date.parse(value)) ? new Date(value).toLocaleString() : "Unavailable";
const shortSha = value => value ? String(value).slice(0, 12) : "Unavailable";
const pill = state => `<span class="status-pill status-${String(state).toLowerCase().replaceAll("_", "-")}">${esc(state)}</span>`;
const link = (url, label) => { try { const parsed = new URL(url); if (parsed.protocol !== "https:" || parsed.hostname !== "github.com") return esc(label); return `<a class="text-link" href="${esc(parsed.href)}" target="_blank" rel="noopener noreferrer">${esc(label)} ↗</a>`; } catch { return esc(label); } };

function renderMainChecks(data, errors) {
  const checks = data.mainChecks;
  const items = Array.isArray(checks) ? checks : [];
  const combined = data.mainStatus?.state;
  const statusMarkup = combined ? `<div class="stack-row"><span>Combined commit status</span>${pill(normalizeCombinedStatus(combined))}</div>` : `<div class="stack-row"><span>Combined commit status</span>${pill("UNKNOWN")}</div>`;
  const list = items.length ? items.map(item => `<div class="stack-row"><span>${esc(item.name)}</span>${pill(normalizeCheck(item))}</div>`).join("") : `<p class="muted">No check runs returned for the latest main commit.</p>`;
  $("main-checks").innerHTML = statusMarkup + list + ([errors.mainCommit, errors.mainChecks, errors.mainStatus].filter(Boolean).length ? `<p class="error-text">${esc([errors.mainCommit, errors.mainChecks, errors.mainStatus].filter(Boolean).join(" "))}</p>` : "");
}

function reviewState(reviews = []) {
  const latest = new Map();
  for (const review of reviews) if (review.user?.login && review.state) latest.set(review.user.login, review.state);
  const values = [...latest.values()];
  if (values.includes("CHANGES_REQUESTED")) return "CHANGES REQUESTED";
  if (values.includes("APPROVED")) return "APPROVED";
  if (values.length) return "COMMENTED / PENDING";
  return "NO APPROVAL RECORDED";
}

function getPrModel(pr, data, errors) {
  const checks = data.pullChecks?.[pr.number] ?? [];
  const behindBy = Object.hasOwn(data.pullFreshness ?? {}, pr.number) ? data.pullFreshness[pr.number] : null;
  const evidenceFresh = Boolean(snapshot?.fetchedAt && freshness(snapshot.fetchedAt).state === "FRESH");
  const readiness = classifyReadiness({ checks, mergeable: typeof pr.mergeable === "boolean" ? pr.mergeable : null, behindBy, evidenceFresh, requiredChecksKnown: false, isDraft: Boolean(pr.draft) });
  const checkStatus = checks.length ? readiness.checkStatus : STATUS.UNKNOWN;
  return { pr, checks, behindBy, readiness, checkStatus, review: reviewState(data.pullReviews?.[pr.number] ?? []), detailError: [errors[`pullChecks.${pr.number}`], errors[`pullReviews.${pr.number}`], errors[`pullFreshness.${pr.number}`]].filter(Boolean) };
}

function renderPullRequests() {
  if (!snapshot) return;
  const { data, errors } = snapshot;
  const all = Array.isArray(data.pulls) ? data.pulls : [];
  const filterState = $("pr-state").value;
  const readinessFilter = $("pr-readiness").value;
  const checkFilter = $("pr-checks").value;
  const authorFilter = $("pr-author").value;
  const draftFilter = $("pr-draft").value;
  const labelFilter = $("pr-label").value;
  const models = all.filter(pr => filterState === "all" || pr.state === filterState).map(pr => getPrModel(pr, data, errors));
  const authors = [...new Set(models.map(m => m.pr.user?.login).filter(Boolean))].sort();
  const labels = [...new Set(models.flatMap(m => (m.pr.labels || []).map(label => label.name)).filter(Boolean))].sort();
  const select = $("pr-author"); const current = select.value;
  select.innerHTML = `<option value="all">All authors</option>` + authors.map(a => `<option value="${esc(a)}">${esc(a)}</option>`).join("");
  if (authors.includes(current)) select.value = current;
  const labelSelect = $("pr-label"); const selectedLabel = labelSelect.value;
  labelSelect.innerHTML = `<option value="all">All labels</option>` + labels.map(label => `<option value="${esc(label)}">${esc(label)}</option>`).join("");
  if (labels.includes(selectedLabel)) labelSelect.value = selectedLabel;
  const filtered = models.filter(m => (readinessFilter === "all" || m.readiness.classification === readinessFilter) && (checkFilter === "all" || m.checkStatus === checkFilter) && (authorFilter === "all" || m.pr.user?.login === authorFilter) && (draftFilter === "all" || (draftFilter === "draft" ? m.pr.draft : !m.pr.draft)) && (labelFilter === "all" || (m.pr.labels || []).some(label => label.name === labelFilter)));
  $("pr-summary").textContent = `${filtered.length} shown · ${models.length} retrieved`;
  if (!filtered.length) { $("pr-list").innerHTML = `<div class="empty-state">No pull requests match these filters.</div>`; return; }
  $("pr-list").innerHTML = filtered.map(m => {
    const pr = m.pr;
    const checkRows = m.checks.slice(0, 8).map(c => `<span class="check-chip">${esc(c.name)} · ${esc(normalizeCheck(c))}</span>`).join("");
    const labelRows = (pr.labels || []).map(label => `<span class="check-chip">${esc(label.name)}</span>`).join("");
    const mergeState = pr.mergeable === false ? (pr.mergeable_state === "dirty" ? "MERGE CONFLICT" : "NOT MERGEABLE (reason unknown)") : pr.mergeable === true ? "MERGEABLE" : "UNKNOWN";
    const behind = m.behindBy === null ? "Base freshness unknown" : m.behindBy > 0 ? `${m.behindBy} commit(s) behind base` : "Not behind base";
    return `<article class="pr-card"><div class="pr-top"><div><div class="pr-kicker">PR #${esc(pr.number)} · ${esc(pr.state)}${pr.draft ? " · DRAFT" : ""}</div><h3>${link(pr.html_url, pr.title || `Pull request ${pr.number}`)}</h3></div>${pill(m.readiness.classification)}</div><div class="pr-meta"><span>By ${esc(pr.user?.login || "Unknown")}</span><span>${esc(pr.base?.ref || "?")} ← ${esc(pr.head?.ref || "?")}</span><span>Created ${esc(date(pr.created_at))}</span><span>Updated ${esc(date(pr.updated_at))}</span><span>Mergeability: ${esc(mergeState)}</span></div><div class="pr-status-row">${pill(m.checkStatus)}<span>Review: ${esc(m.review)}</span><span>${esc(behind)}</span></div><div class="check-chips">${labelRows}${checkRows || `<span class="muted">No check-run evidence retrieved.</span>`}</div><details><summary>Readiness evidence</summary><ul>${m.readiness.reasons.map(r => `<li>${esc(r)}</li>`).join("")}${m.detailError.map(e => `<li>${esc(e)}</li>`).join("")}</ul><p>Checks retrieved: ${m.checks.length}. Approval is not inferred from CI. Human owner verification remains required.</p></details></article>`;
  }).join("");
}

function runState(run) {
  if (run.status && run.status !== "completed") return ["in_progress", "queued", "requested", "waiting", "pending"].includes(run.status) ? STATUS.PENDING : STATUS.UNKNOWN;
  switch (run.conclusion) { case "success": return STATUS.PASSING; case "failure": case "timed_out": case "action_required": return STATUS.FAILING; case "cancelled": return STATUS.CANCELLED; case "skipped": case "neutral": return STATUS.SKIPPED; default: return STATUS.UNKNOWN; }
}
function renderWorkflows() {
  const runs = snapshot?.data?.runs?.workflow_runs ?? [];
  const filter = $("run-filter").value;
  const filtered = runs.filter(run => filter === "all" || (filter === "unknown" ? runState(run) === STATUS.UNKNOWN : filter === "in_progress" ? run.status === "in_progress" : run.conclusion === filter));
  if (!filtered.length) { $("workflow-list").innerHTML = `<div class="empty-state">No workflow runs match this filter.</div>`; return; }
  $("workflow-list").innerHTML = `<table><thead><tr><th>Workflow</th><th>Branch / SHA</th><th>Event</th><th>Status</th><th>Started</th><th>Completed</th><th>Duration</th></tr></thead><tbody>${filtered.map(run => { const end = Date.parse(run.updated_at || ""); const start = Date.parse(run.run_started_at || run.created_at || ""); const duration = Number.isFinite(end) && Number.isFinite(start) && end >= start ? `${Math.round((end-start)/1000)}s` : "—"; const jobs = snapshot.data.failedJobs?.[run.id] ?? []; const runJobs = snapshot.data.workflowJobs?.[run.id] ?? []; const jobSummary = runJobs.map(job => `${job.name}: ${job.conclusion || job.status || "unknown"}`).join("; "); return `<tr><td data-label="Workflow">${link(run.html_url, run.name || `Run ${run.id}`)}<small>Run ${esc(run.id)}${jobs.length ? `<br>Failed jobs: ${esc(jobs.join(", "))}` : jobSummary ? `<br>${esc(jobSummary)}` : ""}</small></td><td data-label="Branch / SHA">${esc(run.head_branch || "?")}<small class="mono">${esc(shortSha(run.head_sha))}</small></td><td data-label="Event">${esc(run.event || "Unknown")}</td><td data-label="Status">${run.status && run.status !== "completed" ? `<span class="status-pill status-pending is-running">${esc(runState(run))}</span>` : pill(runState(run))}<small>${esc(run.status || "unknown")} / ${esc(run.conclusion || "no conclusion")}</small></td><td data-label="Started">${esc(date(run.run_started_at || run.created_at))}</td><td data-label="Completed">${esc(date(run.updated_at && run.status === "completed" ? run.updated_at : null))}</td><td data-label="Duration">${esc(duration)}</td></tr>`; }).join("")}</tbody></table>`;
}
function renderCommits() {
  const commits = snapshot?.data?.commits;
  if (!Array.isArray(commits) || !commits.length) { $("commit-list").innerHTML = `<div class="empty-state">No commit history was returned.</div>`; return; }
  $("commit-list").innerHTML = `<table><thead><tr><th>Commit</th><th>Author</th><th>Date</th><th>Branch / PR association</th></tr></thead><tbody>${commits.map(c => `<tr><td data-label="Commit">${link(c.html_url, shortSha(c.sha))}<small>${esc((c.commit?.message || "").split("\n")[0])}</small></td><td data-label="Author">${esc(c.commit?.author?.name || c.author?.login || "Unknown")}</td><td data-label="Date">${esc(date(c.commit?.author?.date))}</td><td data-label="Branch / PR association"><span class="muted">main history · associated PR not retrieved</span></td></tr>`).join("")}</tbody></table>`;
}
function renderSecurity() {
  const { data, errors } = snapshot;
  const runs = data.runs?.workflow_runs ?? [];
  const latest = new Map();
  for (const run of runs) if (/production validation|audit go race|security|vuln|gosec|staticcheck/i.test(run.name || "")) if (!latest.has(run.name)) latest.set(run.name, run);
  const rows = [...latest.values()].map(run => { const jobs = data.workflowJobs?.[run.id] || []; const steps = jobs.flatMap(job => (job.steps || []).map(step => ({ name: step.name, status: step.conclusion || step.status }))).filter(step => /govulncheck|gosec|staticcheck|pip-audit|bandit|pytest|go test|race|vet|build|security/i.test(step.name)); const stepText = steps.map(step => `${step.name}: ${step.status || "unknown"}`).join(" · "); return `<div class="stack-row"><div><strong>${esc(run.name)}</strong><small>${esc(run.head_branch || "?")} · ${esc(shortSha(run.head_sha))} · ${esc(date(run.updated_at))}${stepText ? `<br>${esc(stepText)}` : ""}</small></div>${pill(runState(run))}</div>`; }).join("");
  const codeAlerts = Array.isArray(data.codeScanning) ? data.codeScanning : [];
  const dependencyAlerts = Array.isArray(data.dependabot) ? data.dependabot : [];
  const code = errors.codeScanning ? `Code scanning alerts: UNKNOWN — ${errors.codeScanning}` : `Code scanning alerts retrieved: ${codeAlerts.length}`;
  const dependabot = errors.dependabot ? `Dependency alerts: UNKNOWN — ${errors.dependabot}` : `Dependency alerts retrieved: ${dependencyAlerts.length}`;
  const codeRows = codeAlerts.map(alert => { const instance = alert.most_recent_instance || {}; return `<div class="stack-row"><div><strong>${esc(alert.rule?.id || `Code alert #${alert.number}`)}</strong><small>${esc(instance.location?.path || "Affected path unavailable")} · ${esc(alert.rule?.severity || "Severity unavailable")} · ${esc(alert.state || "Unknown")} · First observed ${esc(date(alert.created_at))} · Human review required</small></div>${link(alert.html_url, `#${alert.number}`)}</div>`; }).join("");
  const dependencyRows = dependencyAlerts.map(alert => `<div class="stack-row"><div><strong>${esc(alert.security_advisory?.ghsa_id || alert.security_advisory?.cve_id || `Dependency alert #${alert.number}`)}</strong><small>${esc(alert.dependency?.package?.name || "Package unavailable")} · ${esc(alert.security_vulnerability?.severity || "Severity unavailable")} · ${esc(alert.state || "Unknown")} · First observed ${esc(date(alert.created_at))} · Human review required</small></div>${link(alert.html_url, `#${alert.number}`)}</div>`).join("");
  $("security-list").innerHTML = `<article class="pr-card"><h3>Workflow evidence</h3>${rows || `<p class="muted">No matching workflow runs in the retrieved history.</p>`}<p class="fine-print">A workflow conclusion describes that run only; it does not prove the repository is vulnerability-free.</p></article><article class="pr-card"><h3>Code scanning alerts</h3><p>${esc(code)}</p>${codeRows || `<p class="muted">No alert detail returned, or the alert endpoint is unavailable.</p>`}</article><article class="pr-card"><h3>Dependency alerts</h3><p>${esc(dependabot)}</p>${dependencyRows || `<p class="muted">No alert detail returned, or the alert endpoint is unavailable.</p>`}<p class="fine-print">An HTTP 403/404 is treated as unavailable, not zero findings. Scanner findings require human triage and are not automatically confirmed vulnerabilities.</p></article><article class="pr-card"><h3>Documented security posture</h3><p>${link("https://github.com/SHalimoosavi/SAYANJALI-BLOCKCHAIN/blob/main/SECURITY_STATUS.md", "SECURITY_STATUS.md")}: repository explicitly states NOT PRODUCTION-READY and records scanner execution limitations.</p></article>`;
}
function renderCapabilities() {
  $("protocol-list").innerHTML = capabilities.map(item => `<article class="capability-card"><div class="capability-top"><h3>${esc(item.name)}</h3>${pill(item.state)}</div><p>${esc(item.scope)}</p>${link(item.evidence, "View source evidence")}</article>`).join("");
}
function renderOverview() {
  const { data, errors, rateLimit } = snapshot;
  const repo = data.repository ?? {};
  const commit = data.mainCommit ?? {};
  $("default-branch").textContent = repo.default_branch || "Unknown";
  $("visibility").textContent = repo.visibility ? `${repo.visibility} repository` : "Visibility unavailable";
  $("main-sha").textContent = shortSha(commit.sha);
  $("hero-main-sha").textContent = commit.sha ? shortSha(commit.sha) : "Unavailable";
  $("main-date").textContent = date(commit.commit?.author?.date || commit.commit?.committer?.date);
  setMetric("open-pr-count", Array.isArray(data.pulls) ? data.pulls.filter(pr => pr.state === "open").length : "Unknown");
  const issues = Array.isArray(data.issues) ? data.issues.filter(i => !i.pull_request) : null;
  setMetric("open-issue-count", issues ? issues.length : "Unknown");
  setMetric("branch-count", Array.isArray(data.branches) ? `${data.branches.length}${data.branches.length >= 100 ? "+" : ""}` : "Unknown");
  $("rate-limit").textContent = rateLimit.remaining === null ? "Unknown" : `${rateLimit.remaining} / ${rateLimit.limit ?? "?"}`;
  $("rate-reset").textContent = rateLimit.reset ? `Resets ${date(rateLimit.reset)}` : "Reset time unavailable";
  const mainBranch = Array.isArray(data.branches) ? data.branches.find(branch => branch.name === "main") : null;
  $("branch-protection").textContent = mainBranch ? (mainBranch.protected ? "Protected (policy details not retrieved)" : "Not protected in branch listing") : "UNKNOWN / unavailable";
  $("security-posture").textContent = errors.codeScanning || errors.dependabot ? "UNKNOWN — alert access incomplete" : "Alert endpoints responded; workflow and source review still required";
  renderMainChecks(data, errors);
}

function setMetric(id, value) {
  const element = $(id);
  if (!element) return;
  const next = String(value ?? "Unknown");
  if (!/^[0-9]+$/.test(next)) { element.textContent = next; return; }
  const target = Number(next);
  const currentText = String(element.textContent ?? "").trim();
  const start = /^[0-9]+$/.test(currentText) ? Number(currentText) : 0;
  const reduced = globalThis.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
  if (reduced || typeof globalThis.requestAnimationFrame !== "function" || start === target) { element.textContent = next; return; }
  const began = globalThis.performance?.now?.() ?? Date.now();
  const tick = now => {
    const progress = Math.min(1, (now - began) / 420);
    const eased = 1 - Math.pow(1 - progress, 3);
    element.textContent = String(Math.round(start + (target - start) * eased));
    if (progress < 1) globalThis.requestAnimationFrame(tick);
  };
  globalThis.requestAnimationFrame(tick);
}

function renderReadiness() {
  const { data, errors } = snapshot;
  const pr = (data.pulls || []).find(item => item.number === 34);
  const statusEl = $("readiness-status");
  const summaryEl = $("readiness-summary");
  const evidenceEl = $("readiness-evidence");
  if (!pr) {
    statusEl.textContent = "UNKNOWN";
    statusEl.className = "status-pill status-unknown";
    summaryEl.textContent = "PR #34 was not present in the retrieved pull-request data. No readiness conclusion is available.";
    evidenceEl.innerHTML = "<li>Pull-request data unavailable or PR #34 was outside the retrieved result set.</li>";
    for (const id of ["readiness-checks", "readiness-mergeability", "readiness-freshness", "readiness-draft"]) $(id).textContent = "UNKNOWN";
    return;
  }
  const model = getPrModel(pr, data, errors);
  statusEl.textContent = model.readiness.classification;
  statusEl.className = "status-pill status-" + model.readiness.classification.toLowerCase().replaceAll(" ", "-");
  summaryEl.textContent = "PR #34 · " + (pr.title || "Untitled pull request") + " · " + (pr.draft ? "Draft" : "Ready for review");
  $("readiness-checks").textContent = model.checkStatus;
  $("readiness-mergeability").textContent = pr.mergeable === true ? "MERGEABLE" : pr.mergeable === false ? "NOT MERGEABLE" : "UNKNOWN";
  $("readiness-freshness").textContent = model.behindBy === null ? "UNKNOWN" : model.behindBy > 0 ? model.behindBy + " commit(s) behind" : "Current with base";
  $("readiness-draft").textContent = pr.draft ? "DRAFT" : "READY FOR REVIEW";
  const reasons = [...model.readiness.reasons, ...model.detailError];
  evidenceEl.innerHTML = reasons.map(reason => "<li>" + esc(reason) + "</li>").join("") || "<li>No additional reasons were returned.</li>";
}

function setupNavigationAndMotion() {
  const toggle = $("mobile-nav-toggle");
  const mobileNav = $("mobile-nav");
  if (toggle && mobileNav) {
    toggle.addEventListener("click", () => {
      mobileNav.hidden = !mobileNav.hidden;
      toggle.setAttribute("aria-expanded", String(!mobileNav.hidden));
      toggle.setAttribute("aria-label", mobileNav.hidden ? "Open section navigation" : "Close section navigation");
    });
    for (const anchor of (mobileNav.querySelectorAll?.("a") ?? [])) {
      anchor.addEventListener("click", () => {
        mobileNav.hidden = true;
        toggle.setAttribute("aria-expanded", "false");
        toggle.setAttribute("aria-label", "Open section navigation");
      });
    }
  }
  const links = [...(document.querySelectorAll?.("[data-section-link]") ?? [])];
  const sections = [...(document.querySelectorAll?.(".reveal-section[id]") ?? [])];
  const reduced = globalThis.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
  const activate = id => {
    for (const linkElement of links) {
      const active = linkElement.getAttribute("href") === "#" + id;
      linkElement.classList.toggle("is-active", active);
      if (active) linkElement.setAttribute("aria-current", "location");
      else linkElement.removeAttribute("aria-current");
    }
  };
  if (links.length) {
    for (const linkElement of links) linkElement.addEventListener("click", () => activate(linkElement.getAttribute("href")?.slice(1) || ""));
    activate("overview");
  }
  if (typeof globalThis.IntersectionObserver === "function" && sections.length) {
    if (!reduced) document.documentElement.classList.add("motion-ready");
    const observer = new globalThis.IntersectionObserver(entries => {
      for (const entry of entries) if (entry.isIntersecting) {
        if (!reduced) entry.target.classList.add("is-visible");
        activate(entry.target.id);
      }
    }, { rootMargin: "-12% 0px -58% 0px", threshold: [0, 0.15, 0.35] });
    for (const section of sections) observer.observe(section);
  } else {
    for (const section of sections) section.classList.add("is-visible");
  }
}

function renderAll() { renderOverview(); renderPullRequests(); renderWorkflows(); renderCommits(); renderSecurity(); renderReadiness(); }

export async function refresh() {
  if (refreshing) return;
  refreshing = true; $("refresh").disabled = true; $("refresh").textContent = "Refreshing…"; $("connection").textContent = "Refreshing"; $("connection").className = "status-pill status-pending";
  try {
    const result = await loadDashboardData();
    const required = ["repository", "mainCommit", "pulls", "runs"];
    const failedRequired = required.filter(key => result.errors[key]);
    if (!snapshot || failedRequired.length < required.length) {
      snapshot = { ...result, data: { ...(snapshot?.data || {}), ...result.data, pullChecks: { ...(snapshot?.data?.pullChecks || {}), ...(result.data.pullChecks || {}) }, pullReviews: { ...(snapshot?.data?.pullReviews || {}), ...(result.data.pullReviews || {}) }, pullFreshness: { ...(snapshot?.data?.pullFreshness || {}), ...(result.data.pullFreshness || {}) }, workflowJobs: { ...(snapshot?.data?.workflowJobs || {}), ...(result.data.workflowJobs || {}) }, failedJobs: { ...(snapshot?.data?.failedJobs || {}), ...(result.data.failedJobs || {}) } } };
      if (Object.keys(result.errors).length === 0) { lastSuccess = result.fetchedAt || new Date().toISOString(); $("alert").hidden = true; }
      else { $("alert").hidden = false; $("alert").textContent = `Partial GitHub API response. Unavailable sources: ${Object.keys(result.errors).join(", ")}. Previously retrieved data is retained where possible.`; }
      renderAll();
    } else {
      $("alert").hidden = false; $("alert").textContent = "GitHub is unavailable. The last successfully retrieved snapshot is retained and marked stale.";
    }
    const stale = lastSuccess ? freshness(lastSuccess) : { state: "UNKNOWN" };
    const partial = Object.keys(result.errors).length > 0;
    $("hero-connection-dot").className = `api-dot ${partial ? "api-dot-partial" : "api-dot-connected"}`;
    $("connection").textContent = partial ? "Partial data" : "Connected";
    $("connection").className = `status-pill ${partial ? "status-unknown" : "status-passing"}`;
    $("last-updated").textContent = lastSuccess ? date(lastSuccess) : "No complete refresh yet";
    $("hero-refresh").textContent = lastSuccess ? date(lastSuccess) : "No successful refresh";
    $("freshness-note").textContent = stale.state === "STALE" ? "Snapshot is stale (>5 minutes)." : partial ? "Some API sources are unavailable." : "Data refresh completed.";
    $("data-source-state").textContent = `API refresh ${date(result.fetchedAt)} · ${Object.keys(result.errors).length} unavailable sub-source(s).`;
  } catch (error) {
    $("connection").textContent = "Unavailable"; $("connection").className = "status-pill status-failing";
    $("hero-connection-dot").className = "api-dot api-dot-failed";
    $("alert").hidden = false; $("alert").textContent = error?.message || "Unable to retrieve GitHub data.";
    if (snapshot) { $("freshness-note").textContent = "Showing the last retrieved snapshot; it may be stale."; }
  } finally { refreshing = false; $("refresh").disabled = false; $("refresh").textContent = "Refresh data"; }
}

$("refresh").addEventListener("click", refresh);
for (const id of ["pr-state", "pr-readiness", "pr-checks", "pr-author", "pr-draft", "pr-label"]) $(id).addEventListener("change", renderPullRequests);
$("run-filter").addEventListener("change", renderWorkflows);
renderCapabilities();
setupNavigationAndMotion();
let refreshTimer = null;
function configureAutoRefresh() { if (refreshTimer) clearInterval(refreshTimer); const interval = Number($("refresh-interval").value); if (interval > 0) refreshTimer = setInterval(() => { if (document.visibilityState === "visible") refresh(); }, interval); }
$("refresh-interval").addEventListener("change", configureAutoRefresh);
configureAutoRefresh();
refresh();
