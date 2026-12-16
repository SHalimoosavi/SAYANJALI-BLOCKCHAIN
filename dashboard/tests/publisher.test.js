import test from "node:test";
import assert from "node:assert/strict";
import { fetchDashboardSnapshot, writeSnapshotAtomically } from "../scripts/fetch-data.mjs";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

function fixture(path) {
  const parsed = new URL(path, "https://api.github.com");
  const pathname = parsed.pathname;
  if (pathname.endsWith("/commits/main")) return {sha:"main-sha",html_url:"https://github.com/SHalimoosavi/SAYANJALI-BLOCKCHAIN/commit/main-sha",commit:{author:{date:"2026-12-17T00:00:00Z"},committer:{date:"2026-12-17T00:00:00Z"},message:"main commit"}};
  if (pathname.endsWith("/branches")) return [{name:"main",protected:false}];
  if (pathname.endsWith("/pulls")) return [{number:4,title:"PR title",html_url:"https://github.com/SHalimoosavi/SAYANJALI-BLOCKCHAIN/pull/4",state:"open",draft:true,mergeable:null,user:{login:"contributor"},head:{ref:"feature"},base:{ref:"main"}}];
  if (pathname.endsWith("/issues")) return [{number:1,title:"Issue"},{number:2,pull_request:{url:"https://api.github.com/pulls/2"}}];
  if (pathname.endsWith("/actions/runs")) return {workflow_runs:[{id:10,name:"CI",status:"completed",conclusion:"success",html_url:"https://github.com/SHalimoosavi/SAYANJALI-BLOCKCHAIN/actions/runs/10",head_branch:"main",head_sha:"main-sha",event:"push",updated_at:"2026-12-17T00:00:00Z",created_at:"2026-12-17T00:00:00Z"}]};
  if (pathname.endsWith("/commits") && parsed.searchParams.get("sha")==="main") return [{sha:"main-sha",html_url:"https://github.com/SHalimoosavi/SAYANJALI-BLOCKCHAIN/commit/main-sha",commit:{author:{date:"2026-12-17T00:00:00Z"},committer:{date:"2026-12-17T00:00:00Z"},message:"commit title"}}];
  if (pathname.endsWith("/check-runs")) return {check_runs:[{name:"unit",status:"completed",conclusion:"success"}]};
  return {default_branch:"main",visibility:"public"};
}

test("publisher fetches only public dashboard endpoints and sanitizes its snapshot",async()=>{
  const seen=[];
  const result=await fetchDashboardSnapshot({token:"test-secret-token",now:()=>new Date("2026-12-17T01:00:00.000Z"),fetchImpl:async(url,options)=>{
    seen.push(new URL(url).pathname);
    assert.equal(options.headers.Authorization,"Bearer test-secret-token");
    return new Response(JSON.stringify(fixture(url)),{status:200});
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

test("a failed endpoint rejects before any replacement snapshot is written",async()=>{
  const directory=mkdtempSync(join(tmpdir(),"syj-dashboard-"));
  const path=join(directory,"data.json");
  const old='{"schemaVersion":1,"generatedAt":"2026-12-17T00:00:00.000Z","data":{"sentinel":"last-good"}}\n';
  writeFileSync(path,old);
  try{
    await assert.rejects(()=>fetchDashboardSnapshot({token:"test-token",fetchImpl:async url=>{
      const parsed=new URL(url);
      if(parsed.pathname.endsWith("/pulls")) return new Response("unavailable",{status:503});
      return new Response(JSON.stringify(fixture(url)),{status:200});
    }}),/HTTP 503/);
    assert.equal(readFileSync(path,"utf8"),old);
    writeSnapshotAtomically({schemaVersion:1,generatedAt:"2026-12-17T02:00:00.000Z",data:{ok:true}},path);
    assert.equal(JSON.parse(readFileSync(path,"utf8")).data.ok,true);
  }finally{rmSync(directory,{recursive:true,force:true});}
});

test("publisher refuses to export a repository unless GitHub confirms it is public",async()=>{
  let calls=0;
  await assert.rejects(()=>fetchDashboardSnapshot({token:"test-token",fetchImpl:async()=>{
    calls+=1;
    return new Response(JSON.stringify({default_branch:"main",visibility:"private"}),{status:200});
  }}),/repository must be public/);
  assert.equal(calls,1);
});
