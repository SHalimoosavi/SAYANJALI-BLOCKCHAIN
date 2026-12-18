import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const register = JSON.parse(await readFile(new URL("../data/mainnet-readiness.json", import.meta.url), "utf8"));
const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
const app = await readFile(new URL("../app.js", import.meta.url), "utf8");
const pagesWorkflow = await readFile(new URL("../../.github/workflows/dashboard-data.yml", import.meta.url), "utf8");
const gapRegister = await readFile(new URL("../../docs/PROTOCOL_GAPS.md", import.meta.url), "utf8");
const statuses = ["Not started", "In progress", "Done", "Unknown"];
const categories = ["Protocol and consensus", "Node, networking and security", "Operations and release"];
const repository = "https://github.com/SHalimoosavi/SAYANJALI-BLOCKCHAIN/";

test("mainnet readiness register has the approved schema and exactly MR-01 through MR-27", () => {
  assert.equal(register.schemaVersion, 1);
  assert.match(register.generatedFromCommit, /^[a-f0-9]{40}$/);
  assert.equal(register.items.length, 27);
  assert.deepEqual(register.items.map(item => item.id), Array.from({length:27}, (_,i) => "MR-" + String(i+1).padStart(2,"0")));
  assert.equal(new Set(register.items.map(item => item.id)).size, 27);
  for (const item of register.items) {
    assert.ok(categories.includes(item.category), item.id + " category");
    assert.ok(statuses.includes(item.status), item.id + " status");
    assert.equal(typeof item.title, "string");
    assert.equal(typeof item.description, "string");
    assert.equal(typeof item.evidenceLabel, "string");
  }
});

test("every evidence URL belongs to this repository and is pinned to a full commit SHA and file path", () => {
  for (const item of register.items) {
    const url = new URL(item.evidenceUrl);
    assert.equal(url.origin, "https://github.com", item.id);
    assert.ok(url.href.startsWith(repository), item.id);
    assert.match(url.pathname, /^\/SHalimoosavi\/SAYANJALI-BLOCKCHAIN\/blob\/[a-f0-9]{40}\/.+$/, item.id);
    assert.ok(url.pathname.endsWith(".md"), item.id + " must cite a repository document");
  }
});

test("dates are real calendar dates in YYYY-MM-DD format and Done requires owner sign-off plus PR", () => {
  for (const item of register.items) {
    assert.match(item.lastUpdated, /^\d{4}-\d{2}-\d{2}$/, item.id);
    const parsed = new Date(item.lastUpdated + "T00:00:00Z");
    assert.ok(Number.isFinite(parsed.getTime()), item.id);
    assert.equal(parsed.toISOString().slice(0,10), item.lastUpdated, item.id);
    if (item.status === "Done") {
      assert.equal(item.ownerSignoff, "Owner sign-off: SHalimoosavi", item.id);
      assert.match(item.prReference, /^https:\/\/github\.com\/SHalimoosavi\/SAYANJALI-BLOCKCHAIN\/pull\/\d+$/, item.id);
    }
  }
});

test("static HTML summary matches the JSON and remains readable without JavaScript", () => {
  const done = register.items.filter(item => item.status === "Done").length;
  const summary = html.match(/NOT MAINNET-READY · (\d+) of (\d+) items done/);
  assert.ok(summary, "noscript summary must be present");
  assert.equal(Number(summary[1]), done);
  assert.equal(Number(summary[2]), register.items.length);
  assert.match(html, /<noscript>[\s\S]*mainnet readiness JSON[\s\S]*<\/noscript>/);
});

test("mainnet readiness section is navigable and uses semantic, keyboard-operable controls", () => {
  assert.match(html, /<section id="mainnet-readiness"/);
  assert.equal((html.match(/href="#mainnet-readiness"/g) || []).length, 2);
  assert.match(html, /<ul id="mainnet-readiness-list"/);
  assert.match(html, /<details><summary aria-expanded="false"/);
  assert.match(html, /data-category-filter="all" aria-pressed="true"/);
  assert.match(html, /<select id="mainnet-status-filter"/);
  assert.match(html, /role="alert" aria-live="assertive"/);
  assert.match(app, /details\.addEventListener\("toggle", \(\) => summary\.setAttribute\("aria-expanded", String\(details\.open\)\)\)/);
});

test("NOT MAINNET-READY badge remains required whenever any readiness item is not Done", () => {
  assert.match(html, /class="status-pill status-failing mainnet-badge">NOT MAINNET-READY/);
  assert.match(app, /export function mainnetBadgeRequired\(items\) \{ return items\.some\(item => item\.status !== "Done"\); \}/);
  assert.match(app, /badge\.hidden = !showBadge/);
  assert.match(app, /item\.status === "Done" && \(item\.ownerSignoff/);
});

test("failed readiness loads expose an error and never render a zero-progress fallback", () => {
  assert.match(app, /No cached register is available\. Progress is unavailable; no completion count is displayed\./);
  assert.match(app, /content\.hidden = true/);
  assert.match(app, /Showing the last successfully loaded browser-cached register/);
  assert.match(app, /MAINNET_READINESS_CACHE_KEY/);
  assert.match(app, /fetch\("\.\/data\/mainnet-readiness\.json"/);
});

test("Pages publishes the readiness JSON at the path loaded by the dashboard", () => {
  assert.match(pagesWorkflow, /mkdir -p _site\/data[\s\S]*cp dashboard\/data\/mainnet-readiness\.json _site\/data\/mainnet-readiness\.json/);
  assert.match(app, /fetch\("\.\/data\/mainnet-readiness\.json"/);
});

test("every Not started item links to its numbered entry in the protocol gap register", () => {
  const notStarted = register.items.filter(item => item.status === "Not started");
  assert.equal(notStarted.length, 13);
  for (const item of notStarted) {
    const url = new URL(item.evidenceUrl);
    assert.ok(url.pathname.endsWith("/docs/PROTOCOL_GAPS.md"), item.id);
    assert.match(url.hash, /^#L\d+-L\d+$/, item.id);
    assert.ok(item.evidenceLabel.startsWith("Gap register · "), item.id);
  }
  for (const gapId of ["G-024","G-025","G-026","G-027","G-028","G-029","G-030","G-031","G-032"]) {
    assert.ok(gapRegister.includes("### " + gapId), "missing " + gapId);
  }
});
