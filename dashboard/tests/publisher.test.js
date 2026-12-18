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
  if (pathname.endsWith("/pulls")) return [
    {number:4,title:"PR title",html_url:"https://github.com/SHalimoosavi/SAYANJALI-BLOCKCHAIN/pull/4",state:"open",draft:true,mergeable:null,user:{login:"contributor"},head:{ref:"feature",sha:"pr-sha"},base:{ref:"main"}},
    {number:5,title:"Second PR",html_url:"https://github.com/SHalimoosavi/SAYANJALI-BLOCKCHAIN/pull/5",state:"open",draft:false,mergeable:true,user:{login:"another"},head:{ref:"feature-2",sha:"pr-sha-2"},base:{ref:"main"}}
  ];
  if (pathname.endsWith("/issues")) return [{number:1,title:"Issue"},{number:2,pull_request:{url:"https://api.github.com/pulls/2"}}];
  if (pathname.includes("/actions/workflows/") && pathname.endsWith("/runs")) return {workflow_runs:[{id:20,workflow_id:55,check_suite_id:777},{id:21,workflow_id:55,check_suite_id:778}]};
  if (pathname.endsWith("/actions/runs")) return {workflow_runs:[
    {id:10,workflow_id:55,name:"Dashboard Data and GitHub Pages",status:"in_progress",conclusion:null,html_url:"https://github.com/SHalimoosavi/SAYANJALI-BLOCKCHAIN/actions/runs/10",head_branch:"main",head_sha:"main-sha",event:"schedule",updated_at:"2026-12-17T00:00:00Z",created_at:"2026-12-17T00:00:00Z"},
    {id:11,workflow_id:99,name:"CI",status:"completed",conclusion:"success",html_url:"https://github.com/SHalimoosavi/SAYANJALI-BLOCKCHAIN/actions/runs/11",head_branch:"main",head_sha:"main-sha",event:"push",updated_at:"2026-12-17T00:00:00Z",created_at:"2026-12-17T00:00:00Z"}
  ]};
  if (pathname.endsWith("/actions/workflows/dashboard-data.yml")) return {id:55};
  if (pathname.endsWith("/commits") && parsed.searchParams.get("sha")==="main") return [{sha:"main-sha",html_url:"https://github.com/SHalimoosavi/SAYANJALI-BLOCKCHAIN/commit/main-sha",commit:{author:{date:"2026-12-17T00:00:00Z"},committer:{date:"2026-12-17T00:00:00Z"},message:"commit title"}}];
  if (pathname.endsWith("/check-runs") && pathname.includes("/commits/pr-sha-2/")) return {check_runs:[{name:"test",status:"completed",conclusion:"success"}]};
  if (pathname.endsWith("/check-runs") && pathname.includes("/commits/pr-sha/")) return {check_runs:[{name:"test",status:"in_progress",conclusion:null}]};
  if (pathname.endsWith("/check-runs")) return {check_runs:[
    {name:"publisher-one",status:"in_progress",conclusion:null,check_suite:{id:777}},
    {name:"publisher-two",status:"completed",conclusion:"success",check_suite:{id:778}},
    {name:"other-pending",status:"in_progress",conclusion:null,check_suite:{id:888}},
    {name:"other-failed",status:"completed",conclusion:"failure",check_suite:{id:999}}
  ]};
  if (pathname.endsWith("/rules/branches/main")) return [{type:"pull_request"},{type:"deletion"}];
  if (pathname.endsWith("/code-scanning/alerts")) return [
    {state:"open",rule:{severity:"error"},number:101,html_url:"private-detail-must-not-leak"},
    {state:"open",rule:{severity:"warning"},number:102},
    {state:"dismissed",rule:{severity:"critical"},number:103}
  ];
  if (pathname.endsWith("/dependabot/alerts")) return [
    {state:"open",security_vulnerability:{severity:"critical"},number:201,dependency:{package:{name:"secret-package"}}},
    {state:"open",security_vulnerability:{severity:"moderate"},number:202}
  ];
  return {default_branch:"main",visibility:"public"};
}

test("publisher publishes sanitized bounded repository, PR, run and security summaries",async()=>{
  const seen=[];
  const result=await fetchDashboardSnapshot({token:"test-secret-token",runId:null,now:()=>new Date("2026-12-17T01:00:00.000Z"),fetchImpl:async(url,options)=>{
    seen.push(new URL(url).pathname);
    assert.equal(options.headers.Authorization,"Bearer test-secret-token");
    return new Response(JSON.stringify(fixture(url)),{status:200});
  }});
  assert.equal(result.schemaVersion,1);
  assert.equal(result.generatedAt,"2026-12-17T01:00:00.000Z");
  assert.equal(result.data.issues.length,1);
  assert.equal(result.data.pulls[0].number,4);
  assert.deepEqual(result.data.pulls.map(pr=>pr.checkStatus),[
    {status:"pending",count:1},
    {status:"success",count:1}
  ]);
  assert.equal(result.data.pulls[0].draft,true);
  assert.equal(result.data.pulls[0].mergeable,null);
  assert.deepEqual(result.data.mainChecks,[
    {name:"other-pending",status:"in_progress",conclusion:null},
    {name:"other-failed",status:"completed",conclusion:"failure"}
  ]);
  assert.equal(result.data.runs.workflow_runs[0].publisher,true);
  assert.equal(result.data.runs.workflow_runs[1].publisher,false);
  assert.deepEqual(result.data.security.codeScanning.openBySeverity,{critical:0,high:1,medium:1,low:0,unknown:0});
  assert.equal(result.data.security.codeScanning.totalOpen,2);
  assert.deepEqual(result.data.security.dependabot.openBySeverity,{critical:1,high:0,medium:1,low:0,unknown:0});
  assert.equal(result.data.security.dependabot.totalOpen,2);
  assert.equal(result.data.mainProtection.status,"protected");
  assert.equal(result.data.mainProtection.rulesetCount,2);
  assert.doesNotMatch(JSON.stringify(result),/test-secret-token|private-detail-must-not-leak|secret-package|Alert #101/);
  assert.equal(result.data.repository.default_branch,"main");
  assert.equal(seen.some(path=>path.endsWith("/reviews")||path.endsWith("/jobs")),false);
});

test("publisher check suites are excluded by workflow identity, not just the current run",async()=>{
  const result=await fetchDashboardSnapshot({token:"test-token",runId:null,fetchImpl:async url=>new Response(JSON.stringify(fixture(url)),{status:200})});
  assert.deepEqual(result.data.mainChecks.map(item=>item.name),["other-pending","other-failed"]);
  assert.equal(result.data.runs.workflow_runs.filter(item=>item.publisher).length,1);
});

test("publisher workflow check suites are excluded across every paginated run page",async()=>{
  const result=await fetchDashboardSnapshot({token:"test-token",runId:null,fetchImpl:async url=>{
    const parsed=new URL(url);
    if(parsed.pathname.includes("/actions/workflows/")&&parsed.pathname.endsWith("/runs")) {
      if(parsed.searchParams.get("page")==="2") {
        return new Response(JSON.stringify({workflow_runs:[{workflow_id:55,check_suite_id:778}]}),{status:200});
      }
      return new Response(JSON.stringify({workflow_runs:[{workflow_id:55,check_suite_id:777}]}),{
        status:200,headers:{Link:'<https://api.github.com/repos/SHalimoosavi/SAYANJALI-BLOCKCHAIN/actions/workflows/55/runs?head_sha=main-sha&per_page=100&page=2>; rel="next"'}
      });
    }
    return new Response(JSON.stringify(fixture(url)),{status:200});
  }});
  assert.deepEqual(result.data.mainChecks.map(item=>item.name),["other-pending","other-failed"]);
});

test("unreadable security endpoints stay unavailable and never become zero",async()=>{
  const result=await fetchDashboardSnapshot({token:"test-token",runId:null,fetchImpl:async url=>{
    const parsed=new URL(url);
    if(parsed.pathname.endsWith("/code-scanning/alerts")||parsed.pathname.endsWith("/dependabot/alerts")) return new Response("forbidden",{status:403});
    return new Response(JSON.stringify(fixture(url)),{status:200});
  }});
  assert.deepEqual(result.data.security.codeScanning,{status:"unavailable",link:"https://github.com/SHalimoosavi/SAYANJALI-BLOCKCHAIN/security/code-scanning"});
  assert.deepEqual(result.data.security.dependabot,{status:"unavailable",link:"https://github.com/SHalimoosavi/SAYANJALI-BLOCKCHAIN/security/dependabot"});
  assert.equal(JSON.stringify(result).includes('"totalOpen":0'),false);
});

test("PR check summaries are bounded and remaining PRs are marked not_loaded",async()=>{
  const result=await fetchDashboardSnapshot({token:"test-token",runId:null,fetchImpl:async url=>new Response(JSON.stringify(fixture(url)),{status:200})});
  assert.equal(result.data.pulls[0].checkStatus.status,"pending");
  assert.equal(result.data.pulls[1].checkStatus.status,"success");
  assert.equal(result.data.pulls.length,2);
});

test("publisher caps eager PR check lookups at ten and marks the rest Not loaded",async()=>{
  let prCheckRequests=0;
  const result=await fetchDashboardSnapshot({token:"test-token",runId:null,fetchImpl:async url=>{
    const parsed=new URL(url);
    if(parsed.pathname.endsWith("/pulls")) {
      return new Response(JSON.stringify(Array.from({length:12},(_,index)=>({
        number:index+1,title:"PR "+(index+1),html_url:"https://github.com/SHalimoosavi/SAYANJALI-BLOCKCHAIN/pull/"+(index+1),
        state:"open",draft:false,mergeable:true,user:{login:"author"},head:{ref:"feature-"+index,sha:"pr-"+index},base:{ref:"main"}
      }))),{status:200});
    }
    if(parsed.pathname.includes("/commits/pr-")&&parsed.pathname.endsWith("/check-runs")) {
      prCheckRequests+=1;
      return new Response(JSON.stringify({check_runs:[{status:"completed",conclusion:"success"}]}),{status:200});
    }
    return new Response(JSON.stringify(fixture(url)),{status:200});
  }});
  assert.equal(prCheckRequests,10);
  assert.equal(result.data.pulls.length,12);
  assert.equal(result.data.pulls[9].checkStatus.status,"success");
  assert.deepEqual(result.data.pulls[10].checkStatus,{status:"not_loaded",count:null});
  assert.deepEqual(result.data.pulls[11].checkStatus,{status:"not_loaded",count:null});
});

test("security counts are withheld when alert pagination exceeds the bounded scan",async()=>{
  const result=await fetchDashboardSnapshot({token:"test-token",runId:null,fetchImpl:async(url)=>{
    const parsed=new URL(url);
    if(parsed.pathname.endsWith("/code-scanning/alerts")) {
      return new Response(JSON.stringify([{state:"open",rule:{severity:"critical"}}]),{
        status:200,headers:{Link:'<https://api.github.com/repos/SHalimoosavi/SAYANJALI-BLOCKCHAIN/code-scanning/alerts?state=open&per_page=100&page=2>; rel="next"'}
      });
    }
    return new Response(JSON.stringify(fixture(url)),{status:200});
  }});
  assert.equal(result.data.security.codeScanning.status,"unavailable");
  assert.equal("totalOpen" in result.data.security.codeScanning,false);
});

test("a failed endpoint rejects before any replacement snapshot is written",async()=>{
  const directory=mkdtempSync(join(tmpdir(),"syj-dashboard-"));
  const path=join(directory,"data.json");
  const old='{"schemaVersion":1,"generatedAt":"2026-12-17T00:00:00.000Z","data":{"sentinel":"last-good"}}\n';
  writeFileSync(path,old);
  try{
    await assert.rejects(()=>fetchDashboardSnapshot({token:"test-token",runId:null,fetchImpl:async url=>{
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

test("ruleset lookup failure produces unknown protection state",async()=>{
  const result=await fetchDashboardSnapshot({token:"test-token",runId:null,fetchImpl:async url=>{
    const parsed=new URL(url);
    if(parsed.pathname.endsWith("/rules/branches/main")) return new Response("forbidden",{status:403});
    return new Response(JSON.stringify(fixture(url)),{status:200});
  }});
  assert.deepEqual(result.data.mainProtection,{status:"unknown",rulesetCount:null});
});

test("a failed required data fetch leaves the previous good snapshot untouched",async()=>{
  const directory=mkdtempSync(join(tmpdir(),"syj-dashboard-last-good-"));
  const path=join(directory,"data.json");
  const previous='{"schemaVersion":1,"generatedAt":"2026-12-17T00:00:00.000Z","data":{"sentinel":"previous-good"}}\n';
  writeFileSync(path,previous);
  try {
    await assert.rejects(()=>fetchDashboardSnapshot({token:"test-token",runId:null,fetchImpl:async url=>{
      const parsed=new URL(url);
      if(parsed.pathname.endsWith("/pulls")) return new Response("temporary failure",{status:503});
      return new Response(JSON.stringify(fixture(url)),{status:200});
    }}),/HTTP 503/);
    assert.equal(readFileSync(path,"utf8"),previous);
  } finally {
    rmSync(directory,{recursive:true,force:true});
  }
});
