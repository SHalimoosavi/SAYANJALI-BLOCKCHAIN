import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const dashboard = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const html = readFileSync(resolve(dashboard, "index.html"), "utf8");
const favicon = readFileSync(resolve(dashboard, "favicon.svg"), "utf8");

test("HTML assets are relative and exist in the dashboard artifact", () => {
  assert.doesNotMatch(html, /(?:src|href)\s*=\s*["']\/(?!\/)/i);
  const refs = [...html.matchAll(/(?:src|href)\s*=\s*["']([^"']+)["']/gi)]
    .map(match => match[1])
    .filter(value => !/^(?:[a-z]+:|\/\/|#)/i.test(value));
  assert.ok(refs.length > 0);
  for (const ref of refs) assert.ok(existsSync(resolve(dashboard, ref)), "missing asset: " + ref);
});

test("CSS and JavaScript do not use root-relative or mixed-content asset paths", () => {
  const css = readFileSync(resolve(dashboard, "styles.css"), "utf8");
  const js = readFileSync(resolve(dashboard, "app.js"), "utf8");
  assert.doesNotMatch(css, /url\(\s*["']?\/(?!\/)/i);
  assert.doesNotMatch(html + css + js, /http:\/\//i);
  assert.match(html, /href=["']\.\/styles\.css["']/);
  assert.match(html, /src=["']\.\/app\.js["']/);
});


test("dashboard adds no external runtime dependencies or remote asset imports", async () => {
  const packageJson = JSON.parse(readFileSync(resolve(dashboard, "package.json"), "utf8"));
  assert.deepEqual(packageJson.dependencies ?? {}, {});
  assert.deepEqual(packageJson.devDependencies ?? {}, {});
  const css = readFileSync(resolve(dashboard, "styles.css"), "utf8");
  assert.doesNotMatch(html, /<(?:script|link)[^>]+https?:\/\//i);
  assert.doesNotMatch(css, /@import\s+url\(/i);
  assert.doesNotMatch(html, /id="(?:tps|validator-count|hash-rate|active-peers|network-uptime)"/i);
});


test("brand logo and favicon remain local and available to GitHub Pages", () => {
  assert.ok(existsSync(resolve(dashboard, "sayanjali-logo.png")));
  assert.ok(existsSync(resolve(dashboard, "favicon.svg")));
  assert.match(html, /src=["']\.\/sayanjali-logo\.png["']/);
  assert.match(favicon, /href=["']\.\/sayanjali-logo\.png["']/);
  assert.doesNotMatch(favicon, /(?:href|src)=["']\/(?!\/)/);
});

test("SEO metadata, canonical project URL and share image are present", () => {
  assert.match(html, /<title>SAYANJALI BLOCKCHAIN \\| Engineering Command Center<\\/title>/);
  assert.match(html, /name="description" content="SAYANJALI BLOCKCHAIN's engineering command center: repository health, CI checks, security evidence and protocol maturity\\. Built by SAYANJALI NEXUS\\."/);
  assert.match(html, /rel="canonical" href="https:\\/\\/shalimoosavi\\.github\\.io\\/SAYANJALI-BLOCKCHAIN\\/dashboard\\/"/);
  assert.match(html, /property="og:image" content="https:\\/\\/shalimoosavi\\.github\\.io\\/SAYANJALI-BLOCKCHAIN\\/dashboard\\/og-image\\.svg"/);
  assert.match(html, /name="twitter:card" content="summary_large_image"/);
  assert.match(html, /"@type": "SoftwareSourceCode"/);
  for (const type of ["WebSite","WebPage","Organization","Person"]) assert.match(html, new RegExp('"@type": "' + type + '"'));
  assert.ok(existsSync(resolve(dashboard, "sitemap.xml")));
  assert.ok(existsSync(resolve(dashboard, "llms.txt")));
  assert.ok(existsSync(resolve(dashboard, "og-image.svg")));
});
