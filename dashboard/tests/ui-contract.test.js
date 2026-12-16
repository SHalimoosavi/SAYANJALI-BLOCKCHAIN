import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
const css = await readFile(new URL("../styles.css", import.meta.url), "utf8");
const app = await readFile(new URL("../app.js", import.meta.url), "utf8");

test("dashboard exposes all primary engineering sections and accessible landmarks", () => {
  for (const id of ["main", "connection", "refresh", "last-updated", "pr-list", "workflow-list", "commit-list", "security-list", "protocol-list", "alert"]) assert.match(html, new RegExp(`id="${id}"`));
  assert.match(html, /<main id="main"/);
  assert.match(html, /role="status"/);
  assert.match(html, /role="alert"/);
  assert.match(html, /Skip to dashboard content/);
});

test("dashboard provides responsive layout and visible keyboard focus", () => {
  assert.match(css, /@media\(max-width:760px\)/);
  assert.match(css, /:focus-visible/);
  assert.match(css, /prefers-reduced-motion/);
  assert.match(css, /table\{min-width:0/);
});


test("Phase 10.3 navigation links resolve to all nine real sections", () => {
  const sectionIds = new Set([...html.matchAll(/<section\b[^>]*\bid="([^"]+)"/g)].map(match => match[1]));
  const navTargets = [...html.matchAll(/<a\b[^>]*data-section-link[^>]*href="#([^"]+)"/g)].map(match => match[1]);
  assert.equal(navTargets.length, 18, "desktop and mobile navigation expose nine destinations each");
  for (const target of navTargets) assert.ok(sectionIds.has(target), "missing section target: " + target);
  assert.match(html, /id="mobile-nav-toggle"[^>]*aria-controls="mobile-nav"/);
  assert.match(html, /aria-expanded="false"/);
});

test("command center distinguishes GitHub API evidence from blockchain-node connectivity", () => {
  assert.match(html, /GitHub REST API/);
  assert.match(html, /No blockchain node connection is implied/);
  assert.match(html, /id="readiness-status"/);
  assert.match(html, /NOT MAINNET-READY/);
});

test("reduced-motion mode disables decorative motion without hiding content", () => {
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
  assert.match(css, /motion-ready \.reveal-section/);
  assert.match(css, /\.reveal-section\{opacity:1!important/);
  assert.match(css, /@keyframes status-pulse/);
});


test("hero connection state and workflow activity indicators are evidence-driven", () => {
  assert.match(html, /id="hero-connection-dot" class="api-dot"/);
  assert.match(app, /hero-connection-dot/);
  assert.match(app, /run\.status && run\.status !== "completed"/);
  assert.match(app, /is-running/);
  assert.match(css, /\.api-dot-connected/);
});


test("initial loading placeholders use restrained skeletons and retain readable labels", () => {
  assert.match(html, /class="skeleton-line"/);
  assert.match(html, /class="sr-only">Loading pull requests/);
  assert.match(css, /@keyframes skeleton-shimmer/);
  assert.match(css, /prefers-reduced-motion:reduce\)\{\.skeleton-line\{animation:none/);
});


test("active section tracking remains enabled when reduced motion is preferred", () => {
  assert.match(app, /if \(typeof globalThis\.IntersectionObserver === "function" && sections\.length\)/);
  assert.match(app, /if \(!reduced\) entry\.target\.classList\.add\("is-visible"\)/);
  assert.match(app, /activate\(entry\.target\.id\)/);
});
