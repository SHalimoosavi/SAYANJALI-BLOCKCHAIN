# Production readiness — decision and delivery register

Documentation only. Baseline: build2a-c2-design at branch creation. This is not a security audit, a vulnerability assessment, a release approval, or authorization to start Build 2B. PR #57 remains a draft. No tests were run for this document. Evidence below is limited to the cited repository documents; implementation claims are documentary, not independently verified. Recheck against the exact release commit before any gate.

## Feature status

Labels: Implemented with tests = documented implementation and test evidence; Implemented without tests = implementation documented but no specific test evidence verified; Specified only = selected or described, not established as implemented; Missing = documented absent. Historical behavior is not V3/C-2 conformance.

| Capability | Status | Evidence and limits |
|---|---|---|
| V1 legacy validation | Implemented with tests | [Version matrix](PROTOCOL_VERSION_MATRIX.md), [test matrix](TEST_MATRIX.md); historical compatibility only |
| V2 network-bound transactions and nonce | Implemented with tests | [Version matrix](PROTOCOL_VERSION_MATRIX.md), [test matrix](TEST_MATRIX.md); not V3 signing |
| V3 C-1 timestamp and replay behavior | Implemented with tests | [Version matrix](PROTOCOL_VERSION_MATRIX.md), [founder reconciliation](protocol/c2/FOUNDER_DECISION_RECONCILIATION.md) §4; no tests rerun |
| V3 opt-in solo mining | Implemented without tests | [Version matrix](PROTOCOL_VERSION_MATRIX.md); specific test evidence not verified |
| V3 exact signed fee and distinct signing/identity domains | Specified only | [Reconciliation](protocol/c2/FOUNDER_DECISION_RECONCILIATION.md) A-23/24; exact contract and vectors still require freeze |
| V3 account persistence and minimum balance | Specified only | [Reconciliation](protocol/c2/FOUNDER_DECISION_RECONCILIATION.md) D1/D2 |
| V3 authenticated state root and 256-level SMT | Specified only | [Reconciliation](protocol/c2/FOUNDER_DECISION_RECONCILIATION.md) D3/D6.1 |
| V3 delta/undo, checkpoint and atomic journal | Specified only | [Reconciliation](protocol/c2/FOUNDER_DECISION_RECONCILIATION.md) D4/D5 |
| V3 miner fee payout and fee-only blocks | Specified only | [Reconciliation](protocol/c2/FOUNDER_DECISION_RECONCILIATION.md) A-22; fees do not increase supply |
| New V3 genesis | Specified only | [Reconciliation](protocol/c2/FOUNDER_DECISION_RECONCILIATION.md) D6.2 is provisional, not approved |
| Deterministic BFT finality | Missing | [Version matrix](PROTOCOL_VERSION_MATRIX.md); PoW accumulated-work selection is not finality |
| Complete wallet seed/restore lifecycle | Missing | [Version matrix](PROTOCOL_VERSION_MATRIX.md) |
| Production resource caps and numeric M/F | Specified only | [Reconciliation](protocol/c2/FOUNDER_DECISION_RECONCILIATION.md) D7; benchmark before selection |

The [test matrix](TEST_MATRIX.md) records historical CI results, not a fresh run of this branch. No exact-head CI, runtime, device, performance, recovery, or release evidence was independently verified for this document. Unlisted features are not assessed.

## Phased roadmap

These are proposed gates, not authorization to implement or launch. Record evidence and founder sign-off at each exit.

| Phase | Entry | Exit |
|---|---|---|
| 1. Specification freeze | Locked directions reconciled; open decisions identified | Founder resolves provisional decisions; canonical bytes, state transitions, resource limits, compatibility and accept/reject vectors approved; versioned specification frozen |
| 2. Implementation | Frozen spec and separate Build 2B authorization | Go production implementation and reference parity completed; reviewable changes preserve V1/V2; no activation by default |
| 3. Testing | Implementation candidate pinned to commit | CI and cross-language vectors pass; restart, reorg, crash recovery, timestamp boundaries and Android/Termux tests documented; benchmarks and unresolved defects recorded |
| 4. Public testnet | Private multi-node evidence and explicit launch approval | Public testnet operates for a founder-approved observation period; telemetry, operator procedures, economics and incident/recovery exercises documented |
| 5. Independent external security audit | Stable scoped release candidate and testnet evidence; independent firm engaged | Firm delivers report; findings tracked, fixes independently retested where required; residual risks explicitly accepted or release blocked |
| 6. Mainnet decision | Audit, testnet, operational and genesis evidence available | Founder/governance records go/no-go; custody, genesis, upgrade and rollback policy approved; no launch without explicit approval |

A passed test or an external report is not a guarantee. Do not treat fees as a guaranteed spam deterrent or miner cost floor: a miner may recycle its own fee. See [reconciliation](protocol/c2/FOUNDER_DECISION_RECONCILIATION.md) §2.

## Founder decision register

Recommendations below are proposals, not changes to locked decisions. Detailed specification remains open even where direction is locked.

### Nonce — D1/D2 (direction locked)
Keep account records and nonce history; no closure or recreation. Every account must retain at least M. Every ordinary transfer, including self-transfer, requires sender balance >= amount + F + M.
- Option A: preserve nonce permanently and define explicit self-transfer nonce advancement. Predictable replay handling; requires durable history.
- Option B: defer self-transfer transition details until later. Less immediate work, but leaves consensus ambiguous.
- Recommendation: A; freeze exact increment, overflow, self-transfer accounting and rejection behavior before implementation. Do not reopen the locked no-deletion rule.

### Timestamp — C-1 baseline
Historical replay must not depend on today's clock; V3 ingress uses a local future bound. See [reconciliation](protocol/c2/FOUNDER_DECISION_RECONCILIATION.md) §4.
- Option A: retain deterministic history rules plus ingress clock bound. Predictable replay; operators need accurate clocks.
- Option B: change the ingress bound after measured testnet experience. May improve tolerance but requires explicit versioned approval and boundary tests.
- Recommendation: retain A as baseline; validate skew and boundary behavior before freeze. Do not introduce wall-clock dependence into historical replay.

### Duplicate history — account records and transaction history
- Option A: retain account/nonce history and rebuild active-chain transaction inclusion on reorg and restart. More storage; clear replay and branch semantics.
- Option B: prune historical records. Lower storage but conflicts with locked account retention if it removes account history; any archive policy needs separate specification.
- Recommendation: A; specify duplicate transaction handling, reorg undo and index rebuild separately. Active-chain inclusion is not irreversible finality. See [reconciliation](protocol/c2/FOUNDER_DECISION_RECONCILIATION.md) D1/D4 and §4.

### Genesis and migration — D6.2 provisional
- Option A: new V3 genesis with explicitly approved allocation and network identity. Clean boundary; requires new operator and custody coordination.
- Option B: migration from existing state. Preserves continuity but requires a deterministic snapshot, mapping and verification process.
- Recommendation: prefer a new V3 genesis for clarity, subject to explicit founder approval. Neither genesis artifact nor migration is approved here. Reconcile artifact-to-node-state conversion and recipient uniqueness before approval. See [genesis integration](decisions/genesis-package-integration.md) and [migration strategy](MIGRATION_STRATEGY.md).

### D6.2 — final authorization
- Option A: confirm new V3 genesis in writing, then commission exact parameters and vectors.
- Option B: keep provisional until allocation, custody and migration implications are resolved. Delays freeze but avoids premature commitment.
- Recommendation: B until the founder has reviewed those inputs; then record a clear decision. No network identity, allocation, migration or launch is authorized by this register.

## Open evidence

- Exact-head CI and test results: not verified.
- Full source-to-test mapping and coverage: not verified; status is documentary.
- Current M/F values, resource caps, final genesis and confirmation policy: not approved by this document.
- Independent audit, public testnet and mainnet readiness: not established.
- D7 benchmarks at 70k/200k accounts and Android/Termux remain required before numeric selection.
- No Build 2B work, merge, force-push or release is authorized.
