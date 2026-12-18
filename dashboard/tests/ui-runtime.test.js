import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

class FakeElement {
  constructor(id) {
    this.id = id; this.innerHTML = ""; this.textContent = "";
    this.value = ({ "pr-author":"all", "pr-draft":"all", "run-filter":"all", "mainnet-status-filter":"all", "refresh-interval":"0" })[id] ?? "";
    this.hidden = false; this.disabled = false; this.className = ""; this.listeners = {}; this.attributes = {}; this.dataset = {}; this.style = {};
    this.classList = { toggle: () => false };
  }
  setAttribute(name,value) { this.attributes[name] = String(value); }
  getAttribute(name) { return this.attributes[name] ?? null; }
  addEventListener(type,callback) { this.listeners[type] = callback; }
}
const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
const readiness = JSON.parse(await readFile(new URL("../data/mainnet-readiness.json", import.meta.url), "utf8"));
const ids = [...html.matchAll(/id="([^"]+)"/g)].map(match => match[1]);
await test("dashboard Phase 10.1 wording matches the authoritative validation record",()=>{
  assert.match(html,/Phase 10\.1 — Runtime, Consensus &amp; Production-Gate Validation/);
  assert.match(html,/400\/400 blocks/);
  assert.match(html,/40 retarget boundaries/);
  assert.match(html,/restart\/reload validation/);
  assert.match(html,/temporary crypto stub/);
  assert.match(html,/Production-toolchain build\/test\/vet validation was NOT EXECUTED/);
  assert.match(html,/NOT PRODUCTION-READY \/ NOT MAINNET-READY/);
});

const elements = new Map(ids.map(id => [id,new FakeElement(id)]));
const storage = new Map();
globalThis.localStorage = { getItem:key => storage.get(key) ?? null, setItem:(key,value) => storage.set(key,String(value)) };
const readinessBadges = [new FakeElement("mainnet-badge-overview"),new FakeElement("mainnet-badge-section")];
elements.get("mobile-nav").hidden = true;
elements.get("mainnet-readiness-content").hidden = true;
elements.get("mainnet-readiness-error").hidden = true;
globalThis.document = {
  visibilityState:"visible",
  getElementById:id => elements.get(id) ?? new FakeElement(id),
  querySelectorAll:selector => selector === ".mainnet-badge" ? readinessBadges : []
};
globalThis.setInterval = () => 1;
globalThis.clearInterval = () => {};
const pr = {
  number:34,title:"Dashboard request-budget test",
  html_url:"https://github.com/SHalimoosavi/SAYANJALI-BLOCKCHAIN/pull/34",
  state:"open",draft:true,mergeable:true,created_at:"2026-12-16T00:00:00Z",
  updated_at:"2026-12-16T01:00:00Z",user:{login:"tester"},labels:[],
  base:{ref:"main"},head:{ref:"feature/test",sha:"head-sha"}
};
let mode = "success";
let readinessMode = "success";
let mainProtection = {status:"protected",rulesetCount:2};
const seen = [];
globalThis.fetch = async urlValue => {
  const url = new URL(urlValue, "https://shalimoosavi.github.io/SAYANJALI-BLOCKCHAIN/");
  if (url.pathname.endsWith("/data/mainnet-readiness.json")) {
    if (readinessMode === "failure") return new Response("unavailable",{status:503});
    return new Response(JSON.stringify(readiness),{status:200,headers:{"Content-Type":"application/json"}});
  }
  if (url.pathname.endsWith("/dashboard/data.json")) {
    if (mode === "failure") return new Response(JSON.stringify({message:"denied"}),{status:403,headers:{"Content-Type":"application/json"}});
    const generatedAt = new Date().toISOString();
    return new Response(JSON.stringify({schemaVersion:1,generatedAt,data:{
      repository:{default_branch:"main",visibility:"public"},
      mainCommit:{sha:"main-sha",commit:{author:{date:"2026-12-16T00:00:00Z"}}},
      branches:[{name:"main",protected:false}],mainProtection,pulls:[pr],issues:[],
      runs:{workflow_runs:[]},commits:[],
      mainChecks:[{name:"unit-check",status:"completed",conclusion:"success"}]
    }}),{status:200,headers:{"Content-Type":"application/json"}});
  }
  seen.push(url.pathname);
  if (mode === "failure") return new Response(JSON.stringify({message:"denied"}),{status:403,headers:{"Content-Type":"application/json"}});
  let payload = {};
  if (url.pathname === "/repos/SHalimoosavi/SAYANJALI-BLOCKCHAIN") payload = {default_branch:"main",visibility:"public"};
  else if (url.pathname.endsWith("/commits/main")) payload = {sha:"main-sha",commit:{author:{date:"2026-12-16T00:00:00Z"}}};
  else if (url.pathname.endsWith("/branches")) payload = [{name:"main",protected:false}];
  else if (url.pathname.endsWith("/pulls")) payload = [pr];
  else if (url.pathname.endsWith("/issues")) payload = [];
  else if (url.pathname.endsWith("/actions/runs")) payload = {workflow_runs:[]};
  else if (url.pathname.endsWith("/commits") && url.searchParams.get("sha") === "main") payload = [];
  else if (url.pathname.endsWith("/check-runs")) payload = {check_runs:[{name:"unit-check",status:"completed",conclusion:"success"}]};
  else throw new Error("Unexpected eager API call: " + url.pathname);
  return new Response(JSON.stringify(payload),{status:200,headers:{
    "Content-Type":"application/json",ETag:'"' + url.pathname + '"',
    "X-RateLimit-Remaining":"48","X-RateLimit-Limit":"60"
  }});
};
const {refresh,loadMainnetReadiness,filterMainnetItems,summarizeMainnetReadiness,mainnetBadgeRequired,validateMainnetRegister} = await import("../app.js?ui-runtime-budget");
async function waitFor(predicate) {
  for (let i=0;i<100;i+=1) { if(predicate()) return; await new Promise(resolve=>setTimeout(resolve,5)); }
  throw new Error("UI refresh did not settle");
}
await test("first screen renders actual repository status, freshness and metrics",async()=>{
  await waitFor(()=>elements.get("connection").textContent === "PUBLISHED SNAPSHOT");
  await waitFor(()=>elements.get("mainnet-readiness-content").hidden === false);
  assert.equal(elements.get("default-branch").textContent,"main");
  assert.equal(elements.get("open-pr-count").textContent,"1");
  assert.equal(elements.get("open-issue-count").textContent,"0");
  assert.equal(elements.get("main-check-status").textContent,"PASSING");
  assert.equal(elements.get("branch-protection").textContent,"Protected · 2 active rules");
  assert.match(elements.get("pr-list").innerHTML,/status-not-loaded">Not loaded<\/span>/);
  assert.match(elements.get("pr-list").innerHTML,/Base freshness: Not checked/);
  assert.equal(elements.get("rate-limit").textContent,"GitHub Actions");
  assert.match(elements.get("overall-status").textContent,/Main CI passing/);
  assert.equal(seen.length,0);
  assert.match(elements.get("data-source-state").textContent,/no browser GitHub API calls for summary values/);
  assert.notEqual(elements.get("last-updated").textContent,"Unknown");
  assert.equal(elements.get("freshness-note").textContent,"Fresh");
});
await test("in-progress gates require progress evidence and cards expose both evidence links",()=>{
  const missing = {...readiness,items:readiness.items.map(item=>item.id==="MR-01"?{...item,progressEvidenceUrl:null}:item)};
  assert.throws(()=>validateMainnetRegister(missing),/requires progress evidence/);
  const first = readiness.items.find(item=>item.id==="MR-01");
  assert.ok(first.progressEvidenceUrl);
  assert.ok(first.progressEvidenceLabel);
  assert.match(elements.get("mainnet-readiness-list").innerHTML,/Merged PR #11/);
  assert.match(elements.get("mainnet-readiness-list").innerHTML,/mainnet-progress-evidence/);
  assert.match(elements.get("mainnet-readiness-list").innerHTML,/No merged implementation, test or document found/);
});
await test("mainnet readiness summary counts only Done and renders all 27 evidence cards",()=>{
  const summary = summarizeMainnetReadiness(readiness.items);
  assert.equal(summary.done,0);
  assert.equal(summary.total,27);
  assert.equal(summary.latestUpdate,"2026-12-18");
  assert.equal(elements.get("mainnet-done-count").textContent,"0 of 27 items done");
  assert.equal(elements.get("mainnet-latest-update").textContent,"Latest update: 2026-12-18");
  assert.equal((elements.get("mainnet-readiness-list").innerHTML.match(/class="mainnet-readiness-item"/g)||[]).length,27);
  assert.equal(readinessBadges.every(badge=>badge.hidden===false),true);
  assert.equal(mainnetBadgeRequired(readiness.items),true);
});
await test("mainnet category and status filters work together and remain keyboard-operable",()=>{
  const category = elements.get("mainnet-category-filters");
  category.listeners.click({target:{closest:selector=>selector==="[data-category-filter]"?{dataset:{categoryFilter:"Protocol and consensus"}}:null}});
  assert.match(elements.get("mainnet-filter-summary").textContent,/Showing 8 of 27/);
  assert.match(elements.get("mainnet-readiness-list").innerHTML,/MR-01/);
  assert.doesNotMatch(elements.get("mainnet-readiness-list").innerHTML,/MR-09/);
  const status = elements.get("mainnet-status-filter");
  status.value = "Not started";
  status.listeners.change();
  assert.match(elements.get("mainnet-filter-summary").textContent,/Showing 4 of 27/);
  assert.match(elements.get("mainnet-readiness-list").innerHTML,/MR-03/);
  assert.doesNotMatch(elements.get("mainnet-readiness-list").innerHTML,/MR-01/);
  category.listeners.click({target:{closest:selector=>selector==="[data-category-filter]"?{dataset:{categoryFilter:"all"}}:null}});
  status.value = "In progress";
  status.listeners.change();
  assert.match(elements.get("mainnet-filter-summary").textContent,/Showing 14 of 27/);
  assert.match(elements.get("mainnet-readiness-list").innerHTML,/MR-01/);
  assert.doesNotMatch(elements.get("mainnet-readiness-list").innerHTML,/MR-03/);
});
await test("a failed readiness fetch displays a cache warning and preserves cached progress",async()=>{
  readinessMode = "failure";
  await loadMainnetReadiness();
  assert.equal(elements.get("mainnet-readiness-content").hidden,false);
  assert.equal(elements.get("mainnet-readiness-error").hidden,false);
  assert.match(elements.get("mainnet-readiness-error").textContent,/Showing the last successfully loaded browser-cached register/);
  assert.equal(elements.get("mainnet-done-count").textContent,"0 of 27 items done");
});
await test("a failed readiness fetch without cache hides progress instead of showing zero",async()=>{
  storage.clear();
  await loadMainnetReadiness();
  assert.equal(elements.get("mainnet-readiness-content").hidden,true);
  assert.equal(elements.get("mainnet-readiness-error").hidden,false);
  assert.match(elements.get("mainnet-readiness-error").textContent,/Progress is unavailable; no completion count is displayed/);
});
await test("readiness schema rejects invalid status, duplicate IDs, foreign evidence URLs and impossible dates",()=>{
  const invalidStatus = JSON.parse(JSON.stringify(readiness));
  invalidStatus.items[0].status = "Complete";
  assert.throws(()=>validateMainnetRegister(invalidStatus),/invalid category or status/);
  const duplicateId = JSON.parse(JSON.stringify(readiness));
  duplicateId.items[1].id = "MR-01";
  assert.throws(()=>validateMainnetRegister(duplicateId),/unique and ordered/);
  const foreignEvidence = JSON.parse(JSON.stringify(readiness));
  foreignEvidence.items[0].evidenceUrl = "https://example.com/evidence.md";
  assert.throws(()=>validateMainnetRegister(foreignEvidence),/commit-pinned repository permalink/);
  const impossibleDate = JSON.parse(JSON.stringify(readiness));
  impossibleDate.items[0].lastUpdated = "2026-02-31";
  assert.throws(()=>validateMainnetRegister(impossibleDate),/invalid update date/);
});
await test("badge rule permits removal only when every item is Done with sign-off and PR evidence",()=>{
  const allDone = {...readiness,items:readiness.items.map(item=>({...item,status:"Done",ownerSignoff:"Owner sign-off: SHalimoosavi",prReference:"https://github.com/SHalimoosavi/SAYANJALI-BLOCKCHAIN/pull/999"}))};
  assert.equal(mainnetBadgeRequired(allDone.items),false);
  assert.equal(validateMainnetRegister(allDone),allDone);
  const invalid = {...allDone,items:allDone.items.map((item,index)=>index===0?{...item,prReference:null}:item)};
  assert.throws(()=>validateMainnetRegister(invalid),/requires owner sign-off and a pull-request reference/);
  const missingSignoff = {...allDone,items:allDone.items.map((item,index)=>index===0?{...item,ownerSignoff:null}:item)};
  assert.throws(()=>validateMainnetRegister(missingSignoff),/requires owner sign-off and a pull-request reference/);
});
await test("refresh does not eagerly request PR reviews, workflow jobs or security alerts",()=>{
  assert.equal(seen.some(path=>path.endsWith("/reviews") || path.endsWith("/jobs") || path.includes("/security/") || path.endsWith("/code-scanning/alerts") || path.endsWith("/dependabot/alerts")),false);
});
await test("manual refresh preserves the last published snapshot when the static file is temporarily unavailable",async()=>{
  mode = "failure";
  await refresh();
  assert.match(elements.get("alert").textContent,/Published dashboard data is unavailable/);
  assert.equal(elements.get("open-pr-count").textContent,"1");
  assert.equal(elements.get("connection").textContent,"ERROR");
  assert.match(elements.get("overall-status").textContent,/Main CI passing/);
  assert.equal(seen.length,0);
});
await test("mobile navigation toggle updates visibility and its accessible expanded state",()=>{
  const toggle = elements.get("mobile-nav-toggle"),menu = elements.get("mobile-nav");
  assert.equal(menu.hidden,true);
  toggle.listeners.click();
  assert.equal(menu.hidden,false);
  assert.equal(toggle.getAttribute("aria-expanded"),"true");
  toggle.listeners.click();
  assert.equal(menu.hidden,true);
  assert.equal(toggle.getAttribute("aria-expanded"),"false");
});

await test("branch protection UI uses active ruleset evidence and preserves unknown",async()=>{
  mode = "success";
  mainProtection = {status:"not_protected",rulesetCount:0};
  await refresh();
  assert.equal(elements.get("branch-protection").textContent,"Not protected");
  mainProtection = {status:"unknown",rulesetCount:null};
  await refresh();
  assert.equal(elements.get("branch-protection").textContent,"Unknown");
});
