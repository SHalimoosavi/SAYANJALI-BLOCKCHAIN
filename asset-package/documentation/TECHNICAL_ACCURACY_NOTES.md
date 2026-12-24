# Technical accuracy notes

Source: repository commit 080268e (24 December 2026) and the supplied README.

## Read from code or repository documents
- Block fields (`internal/block`), validation order (`internal/chain`), accumulated-work selection.
- 10-block retarget and 30 s target (current constants).
- P2P message names (`internal/p2p`), `ledger.journal` storage, CI steps.

## Needs engineering confirmation
- Node architecture, transaction lifecycle and storage graphics are simplified groupings.
- P2P message groups do not show sequencing rules.
- The block-time target is a code constant: update `consensus-mining` when the code does.
- `ROADMAP.md` and `PROJECT_STATUS.md` are older phase documents; the roadmap graphic follows the README.

## Deliberately absent
TPS, node or user counts, audits, listings, prices, passing-test claims.
