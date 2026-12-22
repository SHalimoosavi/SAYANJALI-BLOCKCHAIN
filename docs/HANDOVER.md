# Project Handover

This is the living handover record for SAYANJALI Blockchain, updated as work completes.

## Verified baseline

Main HEAD: `174ff5f5cea6843b14da03fdb2429a07b1d6cba8`, dated 22 December 2026, the merge of PR #17. All four push workflows were green: Production Validation, Build 1 C-1 Verification, Audit Go Race and Coverage, and Dashboard Data and GitHub Pages.

## Protocol facts

The target block interval is 30 seconds and the retarget interval is 10 blocks, as defined in [pkg/protocol/constants.go](../pkg/protocol/constants.go). Any earlier six-second figure is superseded.

## Declared readiness

README.md and PROJECT_STATUS.md both declare the project **NOT PRODUCTION-READY** and **NOT MAINNET-READY**.

## Work closed

- PR #17 merged.
- PR #30 was closed as superseded: main already carries append-sync failure handling from commit `720b2d9c` and unified failed-store error handling from commit `580fbf61`. All seven regression tests have behavioural equivalents on main.

## Open work

| PR | Work | Status |
|---|---|---|
| #16 | Build 2A design gate | Hold; owner decisions outstanding |
| #18 | Build 2A.2 Stage 1 | Stacked on #16; held by its own merge restriction |
| #27 | API rate-limit LRU | Needs reconciliation against current main; unmerged |
| #33 | L-02 fail-stop | Draft; needs owner verification via the runbook |

## Known blockers

- Toolchain version discrepancy: go.mod declares go1.27.5, PR #33 requests Go 1.27.4, and the Phase 10.1 document says go1.27.1.
- PRs #27 and #33 overlap on internal/node/api.go.
- PR #33 owner verification has not been executed.

## Next actions

1. Execute the [owner verification runbook](verification/OWNER_VERIFICATION_RUNBOOK.md) for #33 on a supported environment.
2. Reconcile #27 against current main.
3. Return to the Build 2A design gate in #16.

## Change log

| Date | Change |
|---|---|
| 22 December 2026 | Added the owner-verification runbook and initial project handover record. |
