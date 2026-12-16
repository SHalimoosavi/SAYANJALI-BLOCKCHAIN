import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

class FakeElement {
  constructor(id) { this.id = id; this.innerHTML = ""; this.textContent = ""; this.value = ({ "pr-state": "open", "pr-readiness": "all", "pr-checks": "all", "pr-author": "all", "pr-draft": "all", "pr-label": "all", "run-filter": "all", "refresh-interval": "0" })[id] ?? ""; this.hidden = false; this.disabled = false; this.className = ""; this.listeners = {}; this.attributes = {}; }\n  setAttribute(name, value) { this.attributes[name] = String(value); }\n  getAttribute(name) { return this.attributes[name] ?? null; }
  addEventListener(type, callback) { this.listeners[type] = callback; }
}

const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
const ids = [...html.matchAll(/id="([^"]+)"/g)].map(match => match[1]);
const elements = new Map(ids.map(id => [id, new FakeElement(id)]));\nelements.get("mobile-nav").hidden = true;
globalThis.document = { visibilityState: "visible", getElementById: id => elements.get(id) ?? new FakeElement(id) };
globalThis.setInterval = () => 1;
globalThis.clearInterval = () => {};

const pr = { number: 7, title: "Draft dashboard API test", html_url: "https://github.com/SHalimoosavi/SAYANJALI-BLOCKCHAIN/pull/7", state: "open", draft: true, mergeable: true, mergeable_state: "clean", created_at: "2026-12-16T00:00:00Z", updated_at: "2026-12-16T01:00:00Z", user: { login: "tester" }, labels: [{ name: "dashboard" }], base: { ref: "main" }, head: { ref: "feature/test", sha: "head-sha" } };
let mode = "success";

globalThis.fetch = async urlValue => {
  const url = new URL(urlValue);
  if (mode === "failure") return new Response(JSON.stringify({ message: "denied" }), { status: 403, headers: { "Content-Type": "application/json" } });
  let payload = {};
  if (url.pathname.endsWith("/repos/SHalimoosavi/SAYANJALI-BLOCKCHAIN")) payload = { default_branch: "main", visibility: "public" };
  else if (url.pathname.endsWith("/commits/main")) payload = { sha: "main-sha", commit: { author: { date: "2026-12-16T00:00:00Z" } } };
  else if (url.pathname.endsWith("/branches")) payload = [{ name: "main", protected: false }];
  else if (url.pathname.endsWith("/pulls")) payload = [pr];
  else if (url.pathname.endsWith("/issues")) payload = [];
  else if (url.pathname.endsWith("/actions/runs")) payload = { workflow_runs: [] };
  else if (url.pathname.endsWith("/commits") && url.searchParams.get("sha") === "main") payload = [];
  else if (url.pathname.endsWith("/actions/workflows")) payload = { workflows: [] };
  else if (url.pathname.endsWith("/code-scanning/alerts")) payload = [{ number: 4, rule: { id: "test-rule", severity: "medium" }, state: "open", created_at: "2026-12-15T00:00:00Z", html_url: "https://github.com/SHalimoosavi/SAYANJALI-BLOCKCHAIN/security/code-scanning/4", most_recent_instance: { location: { path: "internal/test.go" } } }];
  else if (url.pathname.endsWith("/dependabot/alerts")) payload = [];
  else if (url.pathname.endsWith("/check-runs")) payload = { check_runs: [{ name: "unit-check", status: url.pathname.includes("head-sha") ? "in_progress" : "completed", conclusion: url.pathname.includes("head-sha") ? null : "success" }] };
  else if (url.pathname.endsWith("/status")) payload = { state: "pending", statuses: [] };
  else if (url.pathname.endsWith("/reviews")) payload = [];
  else if (url.pathname.includes("/compare/")) payload = { behind_by: 0 };
  else throw new Error(`Unexpected test URL: ${url}`);
  return new Response(JSON.stringify(payload), { status: 200, headers: { "Content-Type": "application/json", ETag: `"${url.pathname}"`, "X-RateLimit-Remaining": "49", "X-RateLimit-Limit": "60" } });
};

const { refresh } = await import("../app.js?ui-runtime-test");
async function waitFor(predicate) { for (let i = 0; i < 100; i += 1) { if (predicate()) return; await new Promise(resolve => setTimeout(resolve, 5)); } throw new Error("UI refresh did not settle"); }

await test("UI renders live PR, pending check state, and security alert evidence", async () => {
  await waitFor(() => elements.get("connection").textContent === "Partial data" || elements.get("connection").textContent === "Connected");
  assert.match(elements.get("pr-list").innerHTML, /Draft dashboard API test/);
  assert.match(elements.get("pr-list").innerHTML, /REVIEW REQUIRED/);
  assert.match(elements.get("pr-list").innerHTML, /PENDING/);
  assert.match(elements.get("security-list").innerHTML, /test-rule/);
  assert.match(elements.get("main-checks").innerHTML, /Combined commit status/);
  assert.equal(String(elements.get("open-pr-count").textContent), "1");
});

await test("UI filters draft PRs and shows a real empty state", async () => {
  elements.get("pr-draft").value = "ready";
  elements.get("pr-draft").listeners.change();
  assert.match(elements.get("pr-list").innerHTML, /No pull requests match/);
});

await test("manual refresh preserves last successful data and surfaces API failure", async () => {
  mode = "failure";
  elements.get("pr-draft").value = "all";
  elements.get("pr-draft").listeners.change();
  await refresh();
  assert.match(elements.get("alert").textContent, /GitHub is unavailable|Partial GitHub API response/);
  assert.match(elements.get("pr-list").innerHTML, /Draft dashboard API test/);
  assert.equal(elements.get("connection").textContent, "Partial data");
});


test("mobile navigation toggle updates visibility and its accessible expanded state", () => {
  const toggle = elements.get("mobile-nav-toggle");
  const menu = elements.get("mobile-nav");
  assert.equal(menu.hidden, true);
  toggle.listeners.click();
  assert.equal(menu.hidden, false);
  assert.equal(toggle.getAttribute("aria-expanded"), "true");
  toggle.listeners.click();
  assert.equal(menu.hidden, true);
  assert.equal(toggle.getAttribute("aria-expanded"), "false");
});
