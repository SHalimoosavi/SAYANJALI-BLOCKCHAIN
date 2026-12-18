import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const register = JSON.parse(await readFile(new URL("../data/mainnet-readiness.json", import.meta.url), "utf8"));
const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
const app = await readFile(new URL("../app.js", import.meta.url), "utf8");
const pagesWorkflow = await readFile(new URL("../../.github/workflows/dashboard-data.yml", import.meta.url), "utf8");
const gapRegister = await readFile(new URL("../../docs/PROTOCOL_GAPS.md", import.meta.url), "utf8");
const securityStatus = await readFile(new URL("../../SECURITY_STATUS.md", import.meta.url), "utf8");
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
    assert.ok(url.pathname.includes("/blob/" + register.generatedFromCommit + "/"), item.id + " must use the common docs commit");
    const source = url.pathname.endsWith("/SECURITY_STATUS.md") ? securityStatus : gapRegister;
    const range = url.hash.match(/^#L(\d+)-L(\d+)$/);
    assert.ok(range, item.id + " must use a line-specific evidence anchor");
    const excerpt = source.split("\n").slice(Number(range[1]) - 1, Number(range[2])).join("\n");
    assert.ok(excerpt.trim(), item.id + " evidence anchor must not be empty");
    for (const gapId of item.evidenceLabel.match(/G-\d+/g) || []) assert.ok(excerpt.includes(gapId), item.id + " anchor must contain " + gapId);
    if (item.id === "MR-19") assert.match(excerpt, /Scanner status/);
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
  assert.match(app, /<details><summary aria-expanded="false"/);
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

test("every Not started item links to a specific entry in the protocol gap register", () => {
  const notStarted = register.items.filter(item => item.status === "Not started");
  assert.equal(notStarted.length, 16);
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

test("every In progress item has direct progress evidence and no gap-only item remains In progress", () => {
  const inProgress = register.items.filter(item => item.status === "In progress");
  assert.equal(inProgress.length, 11);
  for (const item of inProgress) {
    assert.ok(item.progressEvidenceUrl, item.id + " requires progressEvidenceUrl");
    assert.ok(item.progressEvidenceLabel, item.id + " requires progressEvidenceLabel");
    const url = new URL(item.progressEvidenceUrl);
    assert.equal(url.origin, "https://github.com", item.id);
    assert.ok(url.pathname.startsWith("/SHalimoosavi/SAYANJALI-BLOCKCHAIN/"), item.id);
    assert.match(url.pathname, /(?:\/pull\/\d+|\/blob\/[a-f0-9]{40}\/)/, item.id);
  }
  for (const item of register.items.filter(item => item.status === "Not started")) {
    assert.ok(item.progressEvidenceLabel, item.id + " must explain absent progress evidence");
    if (!item.progressEvidenceUrl) assert.match(item.progressEvidenceLabel, /No merged implementation, test or document found/);
  }
});

test("specific Phase 9.5 gaps have unique line anchors, and cited anchors contain the claimed text", () => {
  const byId = Object.fromEntries(register.items.map(item => [item.id, item]));
  const expected = {
    "MR-04": ["G-005", "G-006", "G-007", "G-008"],
    "MR-07": ["G-011", "G-012"],
    "MR-10": ["G-016", "G-019"],
    "MR-14": ["Crash/fault-injection proof of fully atomic block/state/tip persistence."],
    "MR-15": ["Fuzzing."],
    "MR-17": ["Historical V1 mempool/reorganization semantics."]
  };
  for (const [id, phrases] of Object.entries(expected)) {
    const url = new URL(byId[id].evidenceUrl);
    const match = url.hash.match(/^#L(\d+)-L(\d+)$/);
    assert.ok(match, id + " line range");
    const lines = gapRegister.split("\n").slice(Number(match[1]) - 1, Number(match[2]));
    const excerpt = lines.join("\n");
    for (const phrase of phrases) assert.ok(excerpt.includes(phrase), id + " anchor must contain " + phrase);
  }
  const securityUrl = new URL(byId["MR-19"].evidenceUrl);
  const securityRange = securityUrl.hash.match(/^#L(\d+)-L(\d+)$/);
  assert.ok(securityRange);
  const securityExcerpt = securityStatus.split("\n").slice(Number(securityRange[1])-1,Number(securityRange[2])).join("\n");
  assert.match(securityExcerpt,/Scanner status/);
  assert.match(securityExcerpt,/NOT EXECUTED/);
});
