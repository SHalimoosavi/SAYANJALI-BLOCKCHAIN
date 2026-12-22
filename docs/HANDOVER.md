# Project Handover

This is the living handover record for SAYANJALI Blockchain, updated as work completes.

## Verified baseline

Main HEAD: `0232b1c2d08074c4aff2eb3da8da5e713cf4bc3f`, dated 23 December 2026, the merge of PR #33. All four post-merge push workflows passed: Production Validation (run `51146604149`), Build 1 C-1 Verification (`51146604153`), Dashboard Data and GitHub Pages (`51146604092`), and Audit Go Race and Coverage (`51146604324`).

## Protocol facts

The target block interval is 30 seconds and the retarget interval is 10 blocks, as defined in [pkg/protocol/constants.go](../pkg/protocol/constants.go). Any earlier six-second figure is superseded.

## Declared readiness

README.md and PROJECT_STATUS.md both declare the project **NOT PRODUCTION-READY** and **NOT MAINNET-READY**.

## Work closed

- PR #17 merged.
- PR #30 was closed as superseded: main already carries append-sync failure handling from commit `720b2d9c` and unified failed-store error handling from commit `580fbf61`. All seven regression tests have behavioural equivalents on main.
- PR #33 — L-02 node fail-stop — merged into main as merge commit `0232b1c2d08074c4aff2eb3da8da5e713cf4bc3f`. Supporting owner-verification evidence: Linux arm64 runner reported `aarch64` in run `51144671928`; Go 1.27.5 was used on x64 (Build 1 run `51144625584`) and arm64 (owner-verification run `51144671928`); the gofmt offender list was empty; the repeated `go test -race -count=20` test passed; and two independent 400-block runs matched across all 14 compared fields, with tip `000746e976bee97ce5c35202da451731497560e581783c977de9c110b745cf05`. The arm64 workflow uploaded one Actions artifact bundle containing four evidence files: run-A blocks and report, and run-B blocks and report (run `51144671928`). The earlier race-test hang was a test-synchronization defect, not a production deadlock; it was corrected with a test seam without relaxing assertions.

## New capability

The repository now has a dispatchable and pull-request-triggered Linux arm64 verification workflow at [.github/workflows/owner-verification-arm64.yml](../.github/workflows/owner-verification-arm64.yml). It runs on `ubuntu-24.04-arm`, uses the declared Go toolchain, and produces the 400-block determinism evidence files. Build 1 and the arm64 verification job must use the same toolchain declared in `go.mod`. The resolved policy is that the `go.mod` toolchain declaration (`go1.27.5`) is authoritative; historical Go 1.27.4 and Go 1.27.1 references are superseded.

## Open work

| PR | Work | Status |
|---|---|---|
| #27 | API rate-limit LRU | Needs reconciliation against current main; last reported not mergeable |
| #16 | Build 2A C-2 design gate | Stale; owner decisions outstanding |
| #18 | Build 2A.2 Stage 1 | Stacked on #16; stages 2 to 4 outstanding |

## Known blockers

- PR #27 integration with current main remains unresolved, including its overlap with `internal/node/api.go`; last reported not mergeable.
- Toolchain discrepancy is resolved: `go.mod` declares `go1.27.5` and is authoritative. Historical Go 1.27.4 and Go 1.27.1 references are superseded.

## Next actions

1. Reconcile PR #27 against current main.
2. Return to the Build 2A design gate in #16.
3. Complete stages 2 to 4 in #18.

## Change log

| Date | Change |
|---|---|
| 22 December 2026 | Added the owner-verification runbook and initial project handover record. |
| 23 December 2026 | Updated the verified baseline after PR #33 merge `0232b1c2`; recorded L-02 closure, Linux arm64 verification capability, and the authoritative `go.mod` toolchain policy. |
