import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
const css = await readFile(new URL("../styles.css", import.meta.url), "utf8");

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
