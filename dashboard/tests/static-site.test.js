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
  assert.doesNotMatch(html, /<script\b(?=[^>]*\bsrc=["']https?:\/\/)[^>]*>/i);
  assert.doesNotMatch(html, /<link\b(?=[^>]*\brel=["']stylesheet["'])(?=[^>]*\bhref=["']https?:\/\/)[^>]*>/i);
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


test("generated data is the visitor source and the fixed PR readiness panel is removed",()=>{
  const app=readFileSync(resolve(dashboard,"app.js"),"utf8");
  const workflow=readFileSync(resolve(dashboard,"../.github/workflows/dashboard-data.yml"),"utf8");
  const publisher=readFileSync(resolve(dashboard,"scripts/fetch-data.mjs"),"utf8");
  assert.doesNotMatch(html,/PR #34 readiness/);
  assert.doesNotMatch(app,/PR #34|renderReadiness|loadDashboardData|Last good snapshot retained/);
  assert.match(app,/No published snapshot is available yet/);
  assert.match(html,/Data generated/);
  assert.match(app,/PUBLISHED_STALE_AFTER_MS = 45 \* 60 \* 1000/);
  assert.match(workflow,/cron: ".*30/);
  assert.match(workflow,/workflow_dispatch/);
  assert.match(workflow,/npm --prefix dashboard test/);
  assert.match(workflow,/persist-credentials: false/);
  assert.match(workflow,/mkdir -p _site/);
  assert.match(workflow,/cp .*dashboard\/data\.json.* _site\//);
  assert.match(workflow,/path: _site\//);
  assert.match(workflow,/branches: \[main\]/);
  assert.match(workflow,/contents: read/);
  assert.match(workflow,/pull-requests: read/);
  assert.match(workflow,/checks: read/);
  assert.doesNotMatch(workflow,/contents: write|secrets\.[A-Z_]+/);
  assert.doesNotMatch(publisher,/code-scanning\/alerts|dependabot\/alerts/);
  assert.match(publisher,/Authorization: "Bearer " \+ token/);
  assert.match(publisher,/repository.visibility === "public"/);
  assert.match(workflow,/if: github.ref == 'refs\/heads\/main'/);
  assert.match(publisher,/writeSnapshotAtomically/);
});


const sitemap = readFileSync(resolve(dashboard, "sitemap.xml"), "utf8");
const llms = readFileSync(resolve(dashboard, "llms.txt"), "utf8");
const robots = readFileSync(resolve(dashboard, "../docs/seo/robots.txt"), "utf8");
const socialImage = readFileSync(resolve(dashboard, "og-image.png"));
const workflow = readFileSync(resolve(dashboard, "../.github/workflows/dashboard-data.yml"), "utf8");
const canonicalUrl = "https://shalimoosavi.github.io/SAYANJALI-BLOCKCHAIN/";

test("canonical, Open Graph and X metadata use the deployed Pages URL", () => {
  assert.ok(html.includes('<link rel="canonical" href="' + canonicalUrl + '">'));
  assert.ok(html.includes('<meta property="og:url" content="' + canonicalUrl + '">'));
  assert.ok(html.includes('<meta property="og:image" content="' + canonicalUrl + 'og-image.png">'));
  assert.ok(html.includes('<meta name="twitter:image" content="' + canonicalUrl + 'og-image.png">'));
  assert.match(html, /<meta property="og:image:type" content="image\/png">/);
  assert.match(html, /<meta property="og:image:width" content="1200">/);
  assert.match(html, /<meta property="og:image:height" content="630">/);
});

test("JSON-LD is valid and its website and page URLs are canonical", () => {
  const match = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  assert.ok(match, "JSON-LD script is present");
  const graph = JSON.parse(match[1])["@graph"];
  assert.ok(Array.isArray(graph));
  const website = graph.find(item => item["@type"] === "WebSite");
  const page = graph.find(item => item["@type"] === "WebPage");
  assert.equal(website.url, canonicalUrl);
  assert.equal(page.url, canonicalUrl);
  assert.equal(page.image, canonicalUrl + "og-image.png");
});

test("sitemap, robots and llms discovery files use the same canonical origin", () => {
  assert.ok(sitemap.includes("<loc>" + canonicalUrl + "</loc>"));
  assert.equal(robots.trim(), "User-agent: *\nAllow: /\n\nSitemap: " + canonicalUrl + "sitemap.xml");
  assert.ok(llms.includes("Canonical page: " + canonicalUrl));
});

test("social preview is a valid 1200 by 630 PNG", () => {
  assert.deepEqual([...socialImage.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10]);
  assert.equal(socialImage.readUInt32BE(16), 1200);
  assert.equal(socialImage.readUInt32BE(20), 630);
});

test("Pages artifact assembles dashboard SEO files and root robots.txt", () => {
  assert.ok(workflow.includes("dashboard/llms.txt dashboard/sitemap.xml dashboard/og-image.png _site/"));
  assert.ok(workflow.includes("cp docs/seo/robots.txt _site/robots.txt"));
  assert.match(workflow, /cp .*dashboard\/data\.json.* _site\//);
  assert.match(workflow, /path: _site\//);
});

test("SEO deployment changes preserve the scheduled data snapshot fallback contract", () => {
  assert.match(workflow, /schedule:\s*\n\s*- cron: "\*\/30 \* \* \* \*"/);
  assert.match(workflow, /branches: \[main\]/);
  assert.match(workflow, /workflow_dispatch/);
  assert.ok(workflow.includes('gh run download "$previous_run" --name dashboard-data-snapshot --dir dashboard'));
  assert.ok(workflow.includes("No previous published snapshot exists; a successful first fetch is required"));
  assert.ok(workflow.includes("No previous good dashboard snapshot exists; refusing to publish empty data"));
  assert.match(workflow, /if \[ ! -s dashboard\/data\.json \]/);
  assert.match(workflow, /path: dashboard\/data\.json/);
  assert.match(workflow, /GITHUB_TOKEN: \$\{\{ github\.token \}\}/);
  assert.doesNotMatch(workflow, /secrets\.[A-Z_]+|contents: write/);
});

test("How it works SVGs are local pre-rendered assets",()=>{
  assert.match(html,/<section id="how-it-works"/);
  for (const name of ["system-architecture","transaction-lifecycle","block-validation","ci-dashboard-data-flow"]) {
    const asset = resolve(dashboard,"assets","how-it-works",name+".svg");
    assert.ok(existsSync(asset),"missing diagram SVG: "+name);
    const svg = readFileSync(asset,"utf8");
    assert.match(svg,/<title/);
    assert.match(svg,/<desc/);
    assert.match(svg,/viewBox="0 0 360 /);
  }
  assert.match(workflow,/cp -R dashboard\/assets _site\/assets/);
  const validator = readFileSync(resolve(dashboard,"scripts","validate-svg.py"),"utf8");
  const validationWorkflow = readFileSync(resolve(dashboard,"../.github/workflows/dashboard-validation.yml"),"utf8");
  assert.match(validator,/git", "ls-files"/);
  assert.match(validator,/ET\.parse/);
  assert.match(validationWorkflow,/python3 dashboard\/scripts\/validate-svg\.py/);
});
