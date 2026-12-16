import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const dashboard = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const html = readFileSync(resolve(dashboard, "index.html"), "utf8");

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
