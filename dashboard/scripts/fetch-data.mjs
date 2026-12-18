import { writeFileSync, renameSync, unlinkSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const OWNER = "SHalimoosavi";
const REPO = "SAYANJALI-BLOCKCHAIN";
const API = "https://api.github.com/repos/" + OWNER + "/" + REPO;
const SECURITY_LINKS = {
  codeScanning: "https://github.com/" + OWNER + "/" + REPO + "/security/code-scanning",
  dependabot: "https://github.com/" + OWNER + "/" + REPO + "/security/dependabot"
};
const PR_CHECK_LIMIT = 10;
const ALERT_PAGE_LIMIT = 5;

function requireShape(condition, message) {
  if (!condition) throw new Error("GitHub returned incomplete dashboard data: " + message);
}
function severityKey(value) {
  const severity = String(value ?? "").toLowerCase();
  if (severity === "critical") return "critical";
  if (severity === "high" || severity === "error") return "high";
  if (severity === "moderate" || severity === "medium" || severity === "warning") return "medium";
  if (severity === "low" || severity === "note") return "low";
  return "unknown";
}
function summarizeChecks(checkRuns) {
  if (!Array.isArray(checkRuns) || checkRuns.length === 0) return { status: "unknown", count: Array.isArray(checkRuns) ? 0 : null };
  const states = checkRuns.map(item => {
    const status = String(item.status ?? "").toLowerCase();
    const conclusion = String(item.conclusion ?? "").toLowerCase();
    if (["queued", "in_progress", "requested", "waiting", "pending"].includes(status)) return "pending";
    if (status !== "completed") return "unknown";
    if (["failure", "timed_out", "action_required", "startup_failure"].includes(conclusion)) return "failure";
    if (conclusion === "success" || conclusion === "neutral" || conclusion === "skipped") return "success";
    return "unknown";
  });
  return { status: states.includes("failure") ? "failure" : states.includes("pending") ? "pending" : states.every(state => state === "success") ? "success" : "unknown", count: checkRuns.length };
}

export async function fetchDashboardSnapshot({ token, fetchImpl = globalThis.fetch, now = () => new Date(), runId = process.env.GITHUB_RUN_ID } = {}) {
  if (!token) throw new Error("GITHUB_TOKEN is required to generate the dashboard snapshot.");
  async function request(path) {
    const response = await fetchImpl(API + path, {
      method: "GET",
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: "Bearer " + token,
        "X-GitHub-Api-Version": "2022-11-28"
      },
      redirect: "error"
    });
    if (!response.ok) throw new Error("GitHub API request " + path + " failed with HTTP " + response.status + ".");
    return response.json();
  }
  async function allPublisherRuns(path) {
    let url = API + path;
    const collected = [];
    while (url) {
      const response = await fetchImpl(url, {
        method: "GET",
        headers: {
          Accept: "application/vnd.github+json",
          Authorization: "Bearer " + token,
          "X-GitHub-Api-Version": "2022-11-28"
        },
        redirect: "error"
      });
      if (!response.ok) throw new Error("GitHub API request " + path + " failed with HTTP " + response.status + ".");
      const page = await response.json();
      requireShape(page && Array.isArray(page.workflow_runs), "publisher workflow runs page");
      collected.push(...page.workflow_runs);
      const next = (response.headers.get("Link") ?? "").match(/<([^>]+)>;\\s*rel="next"/i);
      url = next?.[1] ?? null;
    }
    return collected;
  }
  async function securityCounts(path, link, severityOf) {
    const counts = { critical: 0, high: 0, medium: 0, low: 0, unknown: 0 };
    let url = API + path + "?state=open&per_page=100&page=1";
    let pages = 0;
    let totalOpen = 0;
    try {
      while (url && pages < ALERT_PAGE_LIMIT) {
        const response = await fetchImpl(url, {
          method: "GET",
          headers: {
            Accept: "application/vnd.github+json",
            Authorization: "Bearer " + token,
            "X-GitHub-Api-Version": "2022-11-28"
          },
          redirect: "error"
        });
        if (!response.ok) return { status: "unavailable", link };
        const alerts = await response.json();
        if (!Array.isArray(alerts)) return { status: "unavailable", link };
        for (const alert of alerts) {
          if (alert?.state !== "open") continue;
          counts[severityKey(severityOf(alert))] += 1;
          totalOpen += 1;
        }
        pages += 1;
        const linkHeader = response.headers.get("Link") ?? "";
        const next = linkHeader.match(/<([^>]+)>;\s*rel="next"/i);
        url = next?.[1] ?? null;
      }
      if (url) return { status: "unavailable", link };
      return { status: "available", totalOpen, openBySeverity: counts, link };
    } catch {
      return { status: "unavailable", link };
    }
  }

  const repository = await request("");
  requireShape(repository && repository.visibility === "public", "repository must be public; refusing to publish non-public data");
  requireShape(typeof repository.default_branch === "string", "repository metadata");
  const [mainCommit, branches, pulls, issues, runs, commits, publisherWorkflow] = await Promise.all([
    request("/commits/main"),
    request("/branches?per_page=100&page=1"),
    request("/pulls?state=open&per_page=30&page=1"),
    request("/issues?state=open&per_page=100&page=1"),
    request("/actions/runs?per_page=12&page=1"),
    request("/commits?sha=main&per_page=14&page=1"),
    request("/actions/workflows/dashboard-data.yml")
  ]);
  requireShape(mainCommit && typeof mainCommit.sha === "string", "main commit");
  requireShape(Array.isArray(branches), "branches list");
  requireShape(Array.isArray(pulls), "open pull requests");
  requireShape(Array.isArray(issues), "open issues");
  requireShape(runs && Array.isArray(runs.workflow_runs), "workflow runs");
  requireShape(Array.isArray(commits), "recent commits");
  requireShape(Number.isInteger(publisherWorkflow?.id), "publisher workflow identity");

  const checkRunsPath = "/commits/" + encodeURIComponent(mainCommit.sha) + "/check-runs?per_page=100";
  const publisherRunsPath = "/actions/workflows/" + publisherWorkflow.id + "/runs?head_sha=" + encodeURIComponent(mainCommit.sha) + "&per_page=100";
  const [checkRuns, publisherRuns] = await Promise.all([
    request(checkRunsPath),
    allPublisherRuns(publisherRunsPath)
  ]);
  let mainProtection = { status: "unknown", rulesetCount: null };
  try {
    const branchRules = await request("/rules/branches/main");
    if (Array.isArray(branchRules)) {
      mainProtection = { status: branchRules.length > 0 ? "protected" : "not_protected", rulesetCount: branchRules.length };
    }
  } catch {
    // A ruleset lookup failure is not evidence that main is unprotected.
  }
  requireShape(checkRuns && Array.isArray(checkRuns.check_runs), "main commit check runs");
  requireShape(Array.isArray(publisherRuns), "publisher workflow runs");
  const publisherSuiteIds = new Set(publisherRuns
    .filter(item => item.workflow_id === publisherWorkflow.id && Number.isInteger(item.check_suite_id))
    .map(item => item.check_suite_id));
  if (runId) {
    const currentRun = await request("/actions/runs/" + encodeURIComponent(String(runId)));
    if (currentRun.workflow_id === publisherWorkflow.id && Number.isInteger(currentRun.check_suite_id)) publisherSuiteIds.add(currentRun.check_suite_id);
  }
  // Exclude every check suite belonging to this publisher workflow; preserve all other pending and failed checks.
  const publishedCheckRuns = checkRuns.check_runs.filter(item => !publisherSuiteIds.has(item.check_suite?.id));

  // Fetch check summaries for at most ten open PRs. Remaining PRs are explicitly marked not_loaded.
  const prChecks = await Promise.all(pulls.slice(0, PR_CHECK_LIMIT).map(async item => {
    const sha = item.head?.sha;
    if (!sha) return { number: item.number, checkStatus: { status: "unavailable", count: null } };
    try {
      const result = await request("/commits/" + encodeURIComponent(sha) + "/check-runs?per_page=100");
      return { number: item.number, checkStatus: summarizeChecks(result?.check_runs) };
    } catch {
      return { number: item.number, checkStatus: { status: "unavailable", count: null } };
    }
  }));
  const prCheckByNumber = new Map(prChecks.map(item => [item.number, item.checkStatus]));
  const security = await Promise.all([
    securityCounts("/code-scanning/alerts", SECURITY_LINKS.codeScanning, alert => alert.rule?.severity),
    securityCounts("/dependabot/alerts", SECURITY_LINKS.dependabot, alert => alert.security_vulnerability?.severity)
  ]);

  // Publish only aggregate security counts. Alert identifiers, titles, URLs, rules and package names are never serialized.
  const data = {
    repository: { default_branch: repository.default_branch, visibility: repository.visibility },
    mainCommit: {
      sha: mainCommit.sha,
      html_url: mainCommit.html_url,
      commit: {
        author: { date: mainCommit.commit?.author?.date ?? null },
        committer: { date: mainCommit.commit?.committer?.date ?? null },
        message: String(mainCommit.commit?.message ?? "").split("\n")[0]
      }
    },
    branches: branches.map(item => ({ name: item.name, protected: Boolean(item.protected) })),
    mainProtection,
    pulls: pulls.map((item, index) => ({
      number: item.number, title: item.title, html_url: item.html_url, state: item.state,
      draft: Boolean(item.draft), mergeable: typeof item.mergeable === "boolean" ? item.mergeable : null,
      checkStatus: prCheckByNumber.get(item.number) ?? { status: "not_loaded", count: null },
      user: { login: item.user?.login ?? null },
      head: { ref: item.head?.ref ?? null }, base: { ref: item.base?.ref ?? null }
    })),
    issues: issues.filter(item => !item.pull_request).map(item => ({ number: item.number })),
    runs: { workflow_runs: runs.workflow_runs.map(item => ({
      id: item.id, name: item.name, publisher: item.workflow_id === publisherWorkflow.id,
      status: item.status, conclusion: item.conclusion,
      html_url: item.html_url, head_branch: item.head_branch, head_sha: item.head_sha,
      event: item.event, updated_at: item.updated_at, created_at: item.created_at
    })) },
    commits: commits.map(item => ({
      sha: item.sha, html_url: item.html_url,
      commit: {
        author: { date: item.commit?.author?.date ?? null },
        committer: { date: item.commit?.committer?.date ?? null },
        message: String(item.commit?.message ?? "").split("\n")[0]
      }
    })),
    mainChecks: publishedCheckRuns.map(item => ({
      name: item.name, status: item.status, conclusion: item.conclusion
    })),
    security: {
      codeScanning: security[0],
      dependabot: security[1]
    }
  };
  return { schemaVersion: 1, generatedAt: now().toISOString(), data };
}

export function writeSnapshotAtomically(snapshot, outputPath) {
  const destination = resolve(outputPath);
  const temporary = destination + ".tmp";
  try {
    writeFileSync(temporary, JSON.stringify(snapshot, null, 2) + "\n", { encoding: "utf8", mode: 0o644 });
    renameSync(temporary, destination);
  } catch (error) {
    try { unlinkSync(temporary); } catch {}
    throw error;
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const token = process.env.GITHUB_TOKEN;
  const outputPath = process.env.DASHBOARD_DATA_PATH || resolve(dirname(fileURLToPath(import.meta.url)), "../data.json");
  try {
    const snapshot = await fetchDashboardSnapshot({ token });
    writeSnapshotAtomically(snapshot, outputPath);
    process.stdout.write("Published dashboard snapshot generated at " + snapshot.generatedAt + ".\n");
  } catch (error) {
    process.stderr.write("Dashboard data refresh failed: " + (error?.message ?? "Unknown error") + "\n");
    process.exitCode = 1;
  }
}
