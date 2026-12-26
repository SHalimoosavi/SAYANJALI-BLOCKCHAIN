# Founder Decision Reconciliation — C-2 / V3

**Authority:** Founder decisions supplied by Syed Ali Hasan Moosavi.  
**Applies to:** future V3/C-2 protocol design.  
**Status:** founder directions LOCKED; specifications and verification OPEN; D6.2 LOCKED; DESIGN NOT FROZEN; BUILD 2B NOT AUTHORIZED.

A locked decision selects the direction only. It does not close the associated specification, prove code conformance, freeze vectors, or authorize implementation. Historical V1/V2 behavior remains unchanged.

## 1. Locked decisions and remaining specification

| ID | Locked direction | Specification still required |
|---|---|---|
| D1 | Never delete account records; preserve account and nonce history; no closure/recreation. | Leaf representation, absent-vs-present semantics, zero balance handling, migration, archive/pruning prohibition, replay and reorg behavior. |
| D2 | Every account in accepted V3 state retains at least M; no closure. | Creation, recipient existence, transfer, self-transfer, nonce, coinbase, overflow and atomic rejection ordering. |
| D3 | Plain 256-level Sparse Merkle Tree. | Key derivation, leaf/node bytes, version, domains, empty hashes, bit order, proofs, canonical encoding and vectors. |
| D4 | Per-block forward deltas plus undo; verified checkpoint replay, genesis fallback. | Delta/undo schema, branch linkage, checkpoint selection/verification, retention, replay bounds and fail-closed recovery. |
| D5 | One atomic logical journal record per block. | Canonical record, length/checksum, parent/result linkage, fsync/durability, durable-tip publication and crash matrix. Checkpoints separately chunked. |
| D6.1 | V3 header commits to authenticated state root covering account state and GenesisSupply, MiningIssued, Supply. | Header field and canonical bytes, root envelope, hash commitment, transition validation and activation boundary. |
| D6.2 | New V3 genesis, no migration. Founder confirms no one else holds or depends on current-chain coins. | Genesis artifact, allocations, custody, network identity and activation remain open. |
| D7 | M and F remain parameterized; benchmark before numeric selection. | 70k/200k account and Android/Termux benchmarks, deterministic resource limits, miner economics and security analysis. |
| Fees | Ordinary transaction fees go to block miner. | Exact fee debit/credit, ordering, overflow, coinbase and supply rules. |
| A-22 | After subsidy exhaustion, fee-only blocks allowed only with at least one valid ordinary transaction. | Exhaustion boundary, valid transaction definition, coinbase and replay tests. |
| A-23 | Exact protocol fee F>0 is encoded and signed in V3. | Integer width/range, canonical field order, signing preimage, identity preimage, affordability and exact-equality validation. |
| A-24 | Mandatory distinct V3 signing and transaction-identity domains, bound to V3 network and genesis identity/commitment. | Exact domain strings/preimages, binding representation, parser rules and replay vectors. |

## 2. V3 fee and account rules

For block subsidy R and valid ordinary transaction fees T, miner coinbase credit is P = R + T. Apply ordinary transactions first and coinbase last. The miner cannot spend subsidy or collected fees earlier in the same block. Fees are transfers of existing coins: only R increases MiningIssued; fees do not increase MiningIssued or Supply.

The exact V3 fee is F>0. Each ordinary transaction must encode F and authenticate it in both the signing payload and transaction identity. The validator requires exactly the active F. F is not numerically selected.

D2 means every account after every accepted transition has balance >= M. No closure or deletion is permitted. The intended ordinary transfer affordability constraint is balance(sender) >= amount + F + M, including self-transfer; no self-transfer exemption is permitted. Self-transfers are allowed, require amount + F + M and deduct only F; increment nonce once. New accounts have next nonce 0, first spend uses 0, then exactly +1; reject overflow. Signed transaction timestamps have no consensus expiry. Duplicate protection is sequential nonce, with no consensus transaction-ID set. V1/V2 remain unchanged. Detailed encoding and verification remain open. An absent recipient may only be created if its resulting balance is >= M. Genesis allocations must meet M. An existing miner account must remain >= M after coinbase. A new miner account may be created only when P >= M; otherwise the block must not create a below-M account. Specify deterministic rejection/eligibility behavior and ensure no zero-balance or nonce-only account can arise.

After subsidy exhaustion R=0. Every such block must contain >=1 valid ordinary transaction. A block with no ordinary transaction is invalid. Since F>0, valid fee-only blocks produce fee revenue; however this is not a guaranteed economic cost to a miner.

### Fee recycling / security limitation

A miner can originate a valid transaction from its own account, satisfy A-22's one-transaction minimum, pay F, and receive that fee back in its own coinbase. Depending on the exact transition, the fee may be economically neutral apart from temporary liquidity, opportunity, propagation and execution costs. Therefore fees alone provide **no guaranteed spam deterrence, miner-cost floor, or security budget**. Do not describe F as an anti-spam or security guarantee. Security after subsidy exhaustion depends on actual external miner incentives and attack economics, which require separate analysis.

Deterministic resource controls are mandatory independently of fees: maximum block bytes, transaction count, transaction bytes, state mutations, validation CPU/memory, and propagation/work bounds. Their values must be measured and specified before selection of M/F.

## 3. Current code evidence — historical behavior, not V3 conformance

The following files/functions were fetched from the PR branch and exist:

- `pkg/protocol/constants.go`: TargetBlockTimeSeconds=30, DifficultyInterval=10, MaxAdjustmentFactor=4, MinDifficulty=1, MaxDifficulty=32, DefaultBlockRewardUnits=5,000,000,000 base units (50 SYJ).
- `internal/consensus/reward.go` — `ExpectedMiningReward`: fixed 50 SYJ reward against a dedicated mining allocation; returns false when exhausted or when less than one full reward remains.
- `internal/chain/v2.go` — `validateNextV2`: calls ExpectedMiningReward and rejects `no issuance remains` before difficulty/PoW/transaction validation. Thus current V2 cannot continue with fee-only blocks after exhaustion.
- `internal/chain/v2.go` — `validateV2TransactionsAndState` and `replayV2State`: current V2 requires exactly one coinbase and credits it in the transaction loop; this is historical V2 behavior, not the selected V3 post-transaction R+T rule.
- `internal/transaction/transaction.go` — `SigningPayload`, `HashPayload`, `IdentityHash`: V1 signing payload has no fee/network/genesis binding.
- `internal/transaction/v2.go` — `V2SigningPayload`, `V2SigningBytes`, `ComputeV2TxID`, `ValidateV2`: V2 has domain strings `SYJ-TX-SIGN-V2\0` and `SYJ-TX-ID-V2\0`, and network_id, but no fee or genesis commitment in the payload.
- `internal/block/header.go` — `Header`: current header has no state-root field.
- `internal/chain/chain.go` — `validateChain`: protocol versions >=2 route through V2 validation; a completed V3-specific fee/state-root validator is not established by that dispatch.
- `internal/chain/chain.go` — `stateForParent`: current state snapshots/checkpoint reconstruction are not proof that selected V3 delta/undo journaling is implemented.
- `internal/chain/chain.go` — `validateTimestampForProtocol`, `medianTimePast`, `validateV3IngressTimestamp`, `Accept`: timestamp rules described below.
- `internal/chain/chain.go` — `requiredNextDifficulty`; `internal/consensus/difficulty.go` — `NextDifficulty`: retarget behavior described below.
- `internal/chain/chain.go` — `HasConfirmedTransaction`, `Height`, `Tip`, `ChainCopy`: active-chain queries; no depth-based finality API is established by these functions.

## 4. Difficulty, timestamp, idle periods and confirmations

### Difficulty

Current constants are 30-second target, 10-block interval, adjustment factor 4, difficulty bounds 1..32. `requiredNextDifficulty` retargets only at the interval boundary and passes the latest 10 blocks to `NextDifficulty`. Ten blocks contain nine timestamp intervals. `NextDifficulty` computes expected time as (window length - 1) × 30 seconds, clamps actual span to expected/4..expected×4, and bounds the result to configured minimum/maximum.

An idle gap does not create blocks or confirmations. Its elapsed timestamp span affects difficulty only when a complete retarget window is later evaluated; there is no wall-clock timer that automatically retargets difficulty. Existing baseline test `TestRequiredNextDifficultyBeforeRetargetWindow` is present in `internal/chain/chain_test.go`. Required additional tests: exact retarget boundary, 9-vs-10 interval semantics, fast/slow clamps, min/max bounds, long idle gap, timestamp monotonicity and deterministic replay.

### Timestamps

`validateTimestampForProtocol` requires integer-second timestamps, strictly greater than parent and median-time-past. `medianTimePast` sorts the configured recent history window and selects its middle element. For protocol versions <3, the parent-relative future bound remains active. V3 ingress calls `validateV3IngressTimestamp` from `Chain.Accept`, which applies the configured local-clock future bound (currently V3FutureTimeBound = 300 seconds); historical chain validation/replay uses the deterministic history validator and does not consult current wall clock. This distinction must be documented and tested under skewed local clocks, boundary values, restart and replay. The current constant `protocol.V3FutureTimeBound` is 300 seconds in `pkg/protocol/v3params.go`. Existing tests `TestTimestampConsensusRejectsEqualOlderAndExcessiveFutureTime` and `TestTimestampConsensusAcceptsValidAndMTPCompliantBlock` are present in `internal/chain/chain_test.go`; they are baseline coverage, not proof of all V3 clock-skew cases.

### Confirmations and idle periods

`HasConfirmedTransaction` is a boolean active-chain inclusion query backed by the active confirmed transaction index; it is not a confirmation-depth or finality measure. Reorg reconstruction removes transactions no longer on the active branch. `Height` and `Tip` expose active-chain position, but no depth-based confirmation policy or BFT finality guarantee is established here. Idle wall-clock time does not increase block depth. Existing tests `TestConfirmedTransactionIndexRebuildsAcrossReorg` and `TestConfirmedTransactionIndexSurvivesRestart` are present in `internal/chain/chain_test.go`. Required additional tests: inclusion, reorg removal/restoration, restart index rebuild, depth calculation if later specified, and proof that elapsed idle time alone does not advance confirmations.

## 5. A-01 to A-24 status, evidence and required tests

Status means remaining specification/verification, not founder-decision status. No item is Closed.

| ID | Status | Evidence / unresolved point | Required tests/evidence |
|---|---|---|---|
| A-01 | NEEDS SPECIFICATION | D6.1 locked; `internal/block/header.go:Header` has no state root. | V3 header encode/hash vectors; tamper root; parent/commitment mismatch rejection; V1/V2 header byte compatibility. |
| A-02 | NEEDS SPECIFICATION | Existing snapshot fields include GenesisSupply, MiningIssued, Supply; exact authenticated envelope absent. | Change each monetary field independently and prove root changes; supply invariants; cross-client root vectors. |
| A-03 | NEEDS SPECIFICATION | D1 locked; V2 state retains zero-balance entries but V3 leaf/lifecycle schema absent. | Never-delete across debit-to-zero, reorg, restart, replay, migration; nonce cannot reset/recreate. |
| A-04 | NEEDS SPECIFICATION | D2 locked; exact creation/receipt/self-transfer/coinbase ordering absent. | Boundary M-1/M/M+1; absent recipient; self-transfer; nonce; overflow; every post-state account >=M. |
| A-05 | NEEDS SPECIFICATION | Miner destination locked; V2 tx has no fee field. | Fee debit/credit conservation; miner payout; no fee issuance; atomic invalid-block rollback. |
| A-06 | NEEDS SPECIFICATION | D3 selects plain 256-level SMT; production contract not complete. | Independent implementations, root/update/proof vectors, deterministic traversal and persistence. |
| A-07 | NEEDS SPECIFICATION | Candidate vectors describe version_u8; consensus leaf version/domain contract not fully frozen. | Exact byte fixtures, unknown-version rejection, cross-language leaf hashes. |
| A-08 | NEEDS SPECIFICATION | Candidate proof directions must be derived from queried key bits. | Wrong-key/direction mismatch, all bit positions, inclusion/non-inclusion proof rejection. |
| A-09 | NEEDS SPECIFICATION | No canonical binary proof encoding/length contract. | Truncated, oversized, reordered, excess-sibling and noncanonical encodings. |
| A-10 | NEEDS VERIFICATION | V10 uses a non-protocol-valid address; address validation contract for proof API unclear. | Valid/invalid address inclusion and non-inclusion boundary tests. |
| A-11 | NEEDS VERIFICATION | Existing V4 covers first-byte 00/FF, not all-zero/all-one 256-bit keys. | Literal 256-bit extremes and first/last differing-bit vectors. |
| A-12 | NEEDS VERIFICATION | Prior verifier used JSON numeric parsing through float64; exact uint64 proof remains required. | 0, 2^53±1, 2^63, 2^64-1; reject overflow/fraction; independent parser comparison. |
| A-13 | NEEDS SPECIFICATION | D4 selected; delta fields/order/linkage/undo semantics absent. | Deterministic ordered delta, duplicate mutation, conflict, parent/result root, inverse round-trip. |
| A-14 | NEEDS SPECIFICATION | Chunked checkpoints selected; manifest/chunk encoding and commit rules absent. | Missing/duplicate/reordered chunk, checksum, manifest, incomplete checkpoint, restart. |
| A-15 | NEEDS SPECIFICATION | D5 selected; one logical atomic record bytes/durability boundary absent. | Crash at every write/fsync boundary; torn header/payload; durable tip never ahead of durable state. |
| A-16 | NEEDS SPECIFICATION | Recovery outcomes and corruption matrix absent. | Every record byte-offset corruption; ACCEPT/IGNORE/ROLLBACK/REBUILD/HALT oracle. |
| A-17 | NEEDS SPECIFICATION | D4 selected; branch undo/checkpoint/genesis fallback exact algorithm absent. | Shallow/deep reorg; missing undo; verified checkpoint fallback; genesis replay; compare clean replay roots. |
| A-18 | NEEDS SPECIFICATION | D6.2 locked: new V3 genesis, no migration. | Genesis/network/replay vectors; allocations, custody and activation remain open. |
| A-19 | NEEDS SPECIFICATION | D7; deterministic resource caps not selected. | Block/tx bytes, count, mutations, memory, CPU and propagation adversarial boundary tests. |
| A-20 | NEEDS SPECIFICATION | D2 + fee/miner payout; complete state-transition economics/order absent. | Amount+F+M, self-transfer, coinbase, fee recycling, conservation, overflow and atomicity. |
| A-21 | NEEDS SPECIFICATION | D6.1 selected; precise root boundary/header hash interaction absent. | Root coverage, header mutation, activation boundary, fork/reorg and V1/V2 compatibility. |
| A-22 | NEEDS SPECIFICATION | Current V2 rejects `no issuance remains`; future fee-only rule is selected. | Exhaustion boundary, empty block rejection, one valid tx acceptance, invalid tx rejection, miner self-tx recycling. |
| A-23 | NEEDS SPECIFICATION | V1/V2 have no fee field; exact signed V3 F selected. | F-1/F/F+1, signature tamper, tx-ID tamper, affordability and cross-version rejection. |
| A-24 | NEEDS SPECIFICATION | V2 has distinct signing/ID domains and network ID; V3 must also bind genesis. | Cross-domain, cross-network, cross-genesis replay; wrong-genesis signature/identity rejection. |

## 6. Required V3 implementation work (not authorized here)

- Implement V3-only transaction schema, exact F, signing/identity domains and network/genesis binding.
- Implement V3 header state-root commitment and authenticated monetary-state envelope.
- Implement D1/D2 account lifecycle and minimum-M transition rules.
- Implement D3 production SMT/proofs and canonical binary encoding.
- Implement D4 deltas/undo, checkpoint verification and genesis fallback.
- Implement D5 atomic journal record, durable publication and exhaustive recovery.
- Implement A-22 fee-only blocks, miner fee payout and subsidy-only issuance.
- Implement deterministic resource caps and test fee recycling/self-mining economics.
- Add difficulty/timestamp/confirmation regression tests and preserve V1/V2.
- Benchmark 70,000 and 200,000 accounts on desktop and Android/Termux; quantify miner incentives and post-subsidy attack economics before selecting M/F.

## 7. Evidence boundary

This is a documentation reconciliation, not an implementation audit. The named source files and functions above were fetched on the PR branch and verified to exist. Their descriptions are limited to the code inspected. No tests, fuzzing, crash injection, independent implementation, economic simulation, performance benchmark, Android run or external security audit was performed for this change.

**Final gate: DECISIONS LOCKED; SPECIFICATION/VERIFICATION OPEN; D6.2 LOCKED; DESIGN NOT FROZEN; BUILD 2B NOT AUTHORIZED.**
