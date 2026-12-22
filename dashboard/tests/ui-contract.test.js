import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
const css = await readFile(new URL("../styles.css", import.meta.url), "utf8");
const app = await readFile(new URL("../app.js", import.meta.url), "utf8");
const api = await readFile(new URL("../github-api.js", import.meta.url), "utf8");
const favicon = await readFile(new URL("../favicon.svg", import.meta.url), "utf8");

test("dashboard exposes eight engineering sections and accessible page landmarks",()=>{
  for (const id of ["main","overview","how-it-works","repository-health","delivery-activity","security-evidence","protocol-maturity","mainnet-readiness","mainnet-readiness-list","mainnet-done-count","mainnet-readiness-error","connection","refresh","last-updated","alert","protocol-list"]) assert.match(html,new RegExp('id="' + id + '"'));
  assert.match(html,/<main id="main"/);
  assert.match(html,/role="status"/);
  assert.match(html,/role="alert"/);
  assert.match(html,/Skip to dashboard content/);
  const sections = new Set([...html.matchAll(/<section\b[^>]*\bid="([^"]+)"/g)].map(match=>match[1]));
  const links = [...html.matchAll(/<a\b[^>]*data-section-link[^>]*href="#([^"]+)"/g)].map(match=>match[1]);
  const uniqueLinks = new Set(links);
  assert.equal(uniqueLinks.size,8);
  assert.equal(links.length,uniqueLinks.size * 2);
  for (const target of uniqueLinks) assert.ok(sections.has(target),"missing navigation target " + target);
});

test("logo asset replaces text marks in the header and is used by the favicon",()=>{
  assert.equal((html.match(/src="\.\/sayanjali-logo\.png"/g) ?? []).length,1);
  assert.match(html,/rel="icon" type="image\/svg\+xml" href="\.\/favicon\.svg"/);
  assert.match(favicon,/<rect[^>]+fill="#ffffff"/);
  assert.match(favicon,/<image href="\.\/sayanjali-logo\.png"/);
  assert.doesNotMatch(html,/emblem-core|>S<\/span>/);
});

test("compact first-screen layout, 360px support, keyboard focus and reduced motion are present",()=>{
  assert.match(css,/@media\(max-width:560px\)/);
  assert.match(css,/@media\(max-width:360px\)/);
  assert.match(css,/overflow-x:clip/);
  assert.match(css,/:focus-visible/);
  assert.match(css,/prefers-reduced-motion:\s*reduce/);
  assert.match(html,/class="overview-status panel"/);
  assert.match(html,/class="metric-grid"/);
  assert.match(html,/NOT MAINNET-READY/);
});

test("dashboard has one clean stylesheet and no decorative neon effects",()=>{
  assert.equal((css.match(/:root\s*\{/g) ?? []).length,1);
  assert.doesNotMatch(css,/drop-shadow\(|text-shadow:|radial-gradient\(/);
  assert.match(css,/--navy-900:#101a2b/);
  assert.match(css,/--gold:#e6a51a/);
  assert.match(css,/--green:#258b31/);
});

test("visitor metrics use the scheduled static snapshot rather than the browser API budget",()=>{
  assert.match(html,/<option value="900000" selected>15 min<\/option>/);
  assert.match(api,/loadPublishedSnapshot/);
  assert.match(app,/PUBLISHED_STALE_AFTER_MS/);
  assert.doesNotMatch(app,/loadDashboardData/);
  assert.doesNotMatch(api,/Authorization|Bearer\s|gh[pousr]_[A-Za-z0-9_]+/i);
});

test("PR checks are published and security UI exposes aggregate counts only",()=>{
  assert.match(api,/export async function loadPullRequestDetails/);
  assert.match(api,/export async function loadWorkflowJobs/);
  assert.match(app,/data-action="pr-details"/);
  assert.match(app,/data-action="run-jobs"/);
  assert.match(app,/pr\.checkStatus/);
  assert.match(app,/Not loaded/);
  assert.match(app,/openBySeverity/);
  assert.match(app,/run\.publisher/);
  assert.match(app,/>Publisher<\/span>/);
  assert.doesNotMatch(app,/load-code-alerts|load-dependabot|loadSecurityAlerts/);
  assert.doesNotMatch(app,/item\.rule\?\.id|item\.security_advisory|item\.dependency/);
  assert.doesNotMatch(api,/pulls\/\$\{pr\.number\}\/reviews/);
});

test("snapshot and ETag cache persist locally without frontend credentials",()=>{
  assert.match(api,/localStorage/);
  assert.match(api,/If-None-Match/);
  assert.match(api,/writeSnapshot/);
  assert.match(api,/snapshotIsFresh/);
  assert.doesNotMatch(api,/Authorization|Bearer\s|gh[pousr]_[A-Za-z0-9_]+/i);
  assert.doesNotMatch(app,/Authorization|Bearer\s|gh[pousr]_[A-Za-z0-9_]+/i);
});

test("protocol maturity is evidence-linked and no unverified network metrics are introduced",()=>{
  assert.match(app,/capabilities\.map/);
  assert.match(html,/No live blockchain node connection is implied/);
  assert.doesNotMatch(html,/id="(?:tps|validator-count|hash-rate|active-peers|network-uptime)"/i);
});

test("unknown and empty states remain distinguishable from failed API requests",()=>{
  assert.match(app,/No empty-state conclusion can be made/);
  assert.match(app,/Unknown/);
  assert.match(app,/rateLimited/);
  assert.match(app,/No published snapshot is available yet/);
  assert.doesNotMatch(app,/Last good snapshot retained/);
});


test("header logo tile is padded and the secondary brand label is compact on narrow screens",()=>{
  assert.match(css,/\.brand-tile\{[^}]*padding:5px/);
  assert.match(css,/\.brand-tile img\{display:block;width:100%;height:100%;object-fit:contain\}/);
  assert.match(css,/@media\(max-width:480px\)\{\s*\.brand-copy span\{display:none\}/);
  assert.doesNotMatch(css,/\.hero-brand-tile/);
});

test("latest commit strip has no duplicate logo and rate reset is hidden without a valid time",()=>{
  assert.doesNotMatch(html,/hero-brand-tile|MAIN BRANCH[^<]*<img/);
  assert.ok(app.includes('const hasResetTime = typeof resetTime === "string" && Number.isFinite(Date.parse(resetTime));'));
  assert.ok(app.includes("resetNote.hidden = !hasResetTime"));
  assert.match(html,/id="rate-reset"[^>]*class="reset-note"/);
});

test("How it works diagrams are pre-rendered, accessible and interactive",()=>{
  assert.match(html,/<section id="how-it-works"/);
  assert.equal((html.match(/class="how-diagram-image"/g) ?? []).length,4);
  assert.equal((html.match(/data-how-pause/g) ?? []).length,4);
  assert.equal((html.match(/data-how-zoom/g) ?? []).length,4);
  assert.match(html,/aria-haspopup="dialog"/);
  assert.match(html,/alt="Block validation order/);
  assert.match(app,/function setupHowItWorks/);
  assert.match(app,/aria-pressed/);
  assert.match(css,/@keyframes how-diagram-drift/);
  assert.match(css,/prefers-reduced-motion:\s*reduce/);
});
