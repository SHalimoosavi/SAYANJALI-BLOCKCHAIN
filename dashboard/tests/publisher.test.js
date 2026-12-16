import test from "node:test";
import assert from "node:assert/strict";
import { fetchDashboardSnapshot, writeSnapshotAtomically } from "../scripts/fetch-data.mjs";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

function fixture(path) {\n  const pathname = new URL(path, "https://api.github.com").pathname;
  if (pathname.endsWith("/commits/main")) return {sha:"main-sha",html_url:"https://github.com/SHalimoosavi/SAYANJALI-BLOCKCHAIN/commit/main-sha",commit:{author:{date:"2026-12-17T00:00:00Z"},committer:{date:"2026-12-17T00:00:00Z"},message:"main commit"}};
  if (path.endsWith("/branches")) return [{name:"main",protected:false}];
  if (path.endsWith("/pulls")) return [{number:4,title:"PR title",html_url:"https://github.com/SHalimoosavi/SAYANJALI-BLOCKCHAIN/pull/4",state:"open",draft:true,mergeable:null,user:{login:"contributor"},head:{ref:"feature"},base:{ref:"main"}}];
  if (path.endsWith("/issues")) return [{number:1,title:"Issue"},{number:2,pull_request:{url:"https://api.github.com/pulls/2"}}];
  if (path.endsWith("/actions/runs")) return {workflow_runs:[{id:10,name:"CI",status:"completed",conclusion:"success",html_url:"https://github.com/SHalimoosavi/SAYANJALI-BLOCKCHAIN/actions/runs/10",head_branch:"main",head_sha:"main-sha",event:"push",updated_at:"2026-12-17T00:00:00Z",created_at:"2026-12-17T00:00:00Z"}]};
  if (path.endsWith("/commits") && path.includes("sha=main")) return [{sha:"main-sha",html_url:"https://github.com/SHalimoosavi/SAYANJALI-BLOCKCHAIN/commit/main-sha",commit:{author:{date:"2026-12-17T00:00:00Z"},committer:{date:"2026-12-17T00:00:00Z"},message:"commit title"}}];
  if (path.endsWith("/check-runs")) return {check_runs:[{name:"unit",status:"completed",conclusion:"success"}]};
  return {default_branch:"main",visibility:"public"};
}

test("publisher fetches only public dashboard endpoints and sanitizes its snapshot", async()=>{
  const seen=[];
  const result=await fetchDashboardSnapshot({token:"test-secret-token",now:()=>new Date("2026-12-17T01:00:00.000Z"),fetchImpl:async(url,options)=>{
    seen.push(new URL(url).pathname);
    assert.equal(options.headers.Authorization,"Bearer test-secret-token");
    return new Response(JSON.stringify(fixture(new URL(url).pathname+new URL(url).search)),{status:200});
  }});
  assert.equal(seen.length,8);
  assert.equal(seen.some(path=>path.includes("security")||path.includes("alerts")||path.endsWith("/reviews")||path.endsWith("/jobs")),false);
  assert.equal(result.schemaVersion,1);
  assert.equal(result.generatedAt,"2026-12-17T01:00:00.000Z");
  assert.equal(result.data.issues.length,1);
  assert.equal(result.data.pulls[0].number,4);
  assert.equal(result.data.mainChecks[0].name,"unit");
  assert.doesNotMatch(JSON.stringify(result),/test-secret-token/);
  assert.equal(result.data.repository.default_branch,"main");
});

test("failed API fetch rejects and atomic writer leaves an existing good file untouched",async()=>{
  const directory=mkdtempSync(join(tmpdir(),"syj-dashboard-"));
  const path=join(directory,"data.json");
  const old='{"schemaVersion":1,"generatedAt":"2026-12-17T00:00:00.000Z","data":{"sentinel":"last-good"}}\n';
  writeFileSync(path,old);
  try{
    await assert.rejects(()=>fetchDashboardSnapshot({token:"test-token",fetchImpl:async url=>{
      const target=new URL(url);
      if(target.pathname.endsWith("/pulls")) return new Response("unavailable",{status:503});
      return new Response(JSON.stringify(fixture(target.pathname+target.search)),{status:200});
    }}),/HTTP 503/);
    assert.equal(readFileSync(path,"utf8"),old);
    writeSnapshotAtomically({schemaVersion:1,generatedAt:"2026-12-17T02:00:00.000Z",data:{ok:true}},path);
    assert.equal(JSON.parse(readFileSync(path,"utf8")).data.ok,true);
  }finally{rmSync(directory,{recursive:true,force:true});}
});
