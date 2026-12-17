import { writeFileSync, renameSync, unlinkSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const OWNER = "SHalimoosavi";
const REPO = "SAYANJALI-BLOCKCHAIN";
const API = "https://api.github.com/repos/" + OWNER + "/" + REPO;

function requireShape(condition, message) {
  if (!condition) throw new Error("GitHub returned incomplete dashboard data: " + message);
}

export async function fetchDashboardSnapshot({ token, fetchImpl = globalThis.fetch, now = () => new Date(), runId = process.env.GITHUB_RUN_ID } = {}) {
  if (!token) throw new Error("GITHUB_TOKEN is required to generate the dashboard snapshot.");
  async function get(path) {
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

  const repository = await get("");
  requireShape(repository && repository.visibility === "public", "repository must be public; refusing to publish non-public data");
  requireShape(typeof repository.default_branch === "string", "repository metadata");
  const [mainCommit, branches, pulls, issues, runs, commits] = await Promise.all([
    get("/commits/main"),
    get("/branches?per_page=100&page=1"),
    get("/pulls?state=open&per_page=30&page=1"),
    get("/issues?state=open&per_page=100&page=1"),
    get("/actions/runs?per_page=12&page=1"),
    get("/commits?sha=main&per_page=14&page=1")
  ]);
  requireShape(mainCommit && typeof mainCommit.sha === "string", "main commit");
  requireShape(Array.isArray(branches), "branches list");
  requireShape(Array.isArray(pulls), "open pull requests");
  requireShape(Array.isArray(issues), "open issues");
  requireShape(runs && Array.isArray(runs.workflow_runs), "workflow runs");
  requireShape(Array.isArray(commits), "recent commits");

  const checkRunsPath = "/commits/" + encodeURIComponent(mainCommit.sha) + "/check-runs?per_page=100";
  const [checkRuns, publisherRun] = await Promise.all([
    get(checkRunsPath),
    runId ? get("/actions/runs/" + encodeURIComponent(String(runId))) : Promise.resolve(null)
  ]);
  let mainProtection = { status: "unknown", rulesetCount: null };
  try {
    const branchRules = await get("/rules/branches/main");
    if (Array.isArray(branchRules)) {
      mainProtection = { status: branchRules.length > 0 ? "protected" : "not_protected", rulesetCount: branchRules.length };
    }
  } catch {
    // A ruleset lookup failure is not evidence that main is unprotected.
  }
  requireShape(checkRuns && Array.isArray(checkRuns.check_runs), "main commit check runs");
  const publisherCheckSuiteId = publisherRun?.check_suite_id ?? null;
  if (runId) requireShape(Number.isInteger(publisherCheckSuiteId), "publisher workflow run check-suite identity");
  // Exclude only this exact publisher run's check suite. Other pending and failed checks remain visible.
  const publishedCheckRuns = publisherCheckSuiteId === null ? checkRuns.check_runs
    : checkRuns.check_runs.filter(item => item.check_suite?.id !== publisherCheckSuiteId);

  // Publish only the small, public fields actually consumed by the dashboard.
  // No token, security-alert endpoint, reviews, comments, or private repository data is serialized.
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
    pulls: pulls.map(item => ({
      number: item.number, title: item.title, html_url: item.html_url, state: item.state,
      draft: Boolean(item.draft), mergeable: typeof item.mergeable === "boolean" ? item.mergeable : null,
      user: { login: item.user?.login ?? null },
      head: { ref: item.head?.ref ?? null }, base: { ref: item.base?.ref ?? null }
    })),
    issues: issues.filter(item => !item.pull_request).map(item => ({ number: item.number })),
    runs: { workflow_runs: runs.workflow_runs.map(item => ({
      id: item.id, name: item.name, status: item.status, conclusion: item.conclusion,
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
    }))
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
