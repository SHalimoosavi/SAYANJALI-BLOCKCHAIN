# Founder Decision Reconciliation — C-2 / V3

**Target branch:** `build2a-c2-design`  
**Decision record branch:** `docs/founder-decision-reconciliation`  
**Scope:** documentation-only reconciliation.  
**Status:** decisions below are locked; protocol specifications, independent verification, and implementation are not thereby complete. **DESIGN NOT FROZEN. BUILD 2B NOT AUTHORIZED.**

## 1. Authority and interpretation

This document records the founder's explicit decisions supplied for this change. A locked decision fixes the selected direction; it does not close the associated ambiguity, approve an incomplete encoding, prove implementation correctness, or authorize Build 2B.

The decisions apply to the future V3/C-2 design. V1 and V2 compatibility remains mandatory. No V1/V2 transaction, signature, state-root, block, or wire behavior is changed by this record.

## 2. Locked founder decisions

| Decision | Locked direction | Remaining work |
|---|---|---|
| D1 | Never delete account records. Account identity and nonce history persist; no deletion/recreation lifecycle. | Define canonical leaf/state representation, zero-balance retention, migration and pruning prohibition; tests. |
| D2 | Every account must retain at least minimum balance **M**; no account closure. | Define creation/receiving/transfer/self-transfer/coinbase transition order, exact validation and failure atomicity. M remains parameterized. |
| D3 | Plain 256-level Sparse Merkle Tree. | Freeze key derivation, leaf/node encodings, hash domains, empty hashes, bit order, proofs, canonical serialization and vectors. |
| D4 | Per-block forward deltas plus undo records; checkpoint replay, with genesis replay fallback. | Define delta/undo schemas, branch linkage, checkpoint verification, retention and fail-closed recovery matrix. |
| D5 | One atomic logical journal record per block. | Define canonical record bytes, length bounds, checksum/hash, fsync/durability, parent linkage, recovery and durable-tip publication. Checkpoints remain separately chunked and committed. |
| D6.1 | V3 block header commits to authenticated state root covering account state and monetary fields `GenesisSupply`, `MiningIssued`, and `Supply`. | Define exact header field, serialization, hash/signing boundary, root envelope and transition validation. |
| D6.2 | **PROVISIONAL:** new V3 genesis configuration. | Remains provisional pending explicit final founder confirmation and complete migration/network implications. |
| D7 | M and F remain parameterized; benchmark before numeric selection. | Measure 70,000 and 200,000 account cases, resource limits, account lifecycle/economic effects and fee-only miner economics. |
| Fee destination | All ordinary transaction fees go to the block miner. | Specify exact accounting and coinbase validation. |
| A-22 | Permit fee-only blocks after mining subsidy exhaustion; each such block must contain at least one valid ordinary transaction. | Specify exhaustion transition, transaction validation order, coinbase accounting and tests. |
| A-23 | Exact protocol fee **F > 0**, encoded in and covered by the V3 transaction signature. | Freeze integer width/range, canonical encoding, signing preimage, tx identity, affordability and exact-equality validation. F remains parameterized. |
| A-24 | Mandatory V3 signing domain and transaction-identity domain, bound to the V3 network and genesis identity/commitment. | Freeze exact domain strings, canonical preimages, genesis binding, cross-network/genesis rejection and vectors. |

### D2 transition constraint

The minimum-balance invariant applies to every account after every accepted state transition. No accepted operation may close, delete, or leave an account below M. A transfer must account for the amount and F while preserving M. The precise rule for self-transfers, absent recipients, account creation, coinbase and overflow must be made explicit in the V3 specification before implementation. No numerical M or F is selected here.

### Fee accounting

For a block with subsidy R and valid ordinary transaction fees totalling T, the miner's coinbase credit is **P = R + T**. `MiningIssued` increases only by R; fees transfer already-existing coins and do not increase `MiningIssued` or `Supply`. Apply the coinbase credit after ordinary transactions so that the reward and collected fees cannot be spent in the same block. Once subsidy is exhausted, R=0 and a block is valid only if it contains at least one valid ordinary transaction and the miner receives the fees.

A new miner account may only be created if its resulting coinbase balance satisfies M. If it does not, the block must not create a below-M account; the exact rejection/eligibility rule must be specified. An existing miner account must also remain at or above M after credit.

### Fee-only blocks do not establish spam resistance or security

A miner can satisfy A-22's one-transaction minimum with a transaction it originates itself, pay F from its own account, receive the same fee back as the block miner, and thereby recover the fee through its coinbase. Subject to the final account/nonce/transaction rules, the fee may be economically neutral to that miner apart from timing, resource, and opportunity costs. Therefore **fees alone provide no guaranteed spam deterrence, miner-cost floor, or security budget**. Do not describe F as an anti-spam or security guarantee.

The protocol must rely on deterministic bounded resource controls (block bytes, transaction count and size, state mutations, validation memory/CPU and propagation limits) and separately evaluate miner economics, external attack costs, self-payment/recycling, fee capture, hash-rate incentives and post-exhaustion security. Numeric F must not be selected until this analysis and benchmarks are complete.

## 3. Compatibility and implementation boundary

- Preserve V1/V2 behavior and existing V1/V2 vectors byte-for-byte.
- The decisions do not activate V3 state SMT, alter production persistence, change current fees, or change current consensus behavior.
- No source, test, fixture, or vector files are changed by this documentation PR.
- No Build 2B work is authorized by this record.
- Current source behavior is evidence about the existing implementation only; it is not proof that the future V3 contract is implemented.

## 4. Ambiguity status register

Status labels describe work remaining, not whether a founder direction has been selected.

| ID | Subject | Status | Reason / next evidence |
|---|---|---|---|
| A-01 | V3 header state-root commitment | NEEDS SPECIFICATION | D6.1 selected; exact header encoding and commitment boundary remain undefined. |
| A-02 | State-root monetary coverage | NEEDS SPECIFICATION | D6.1 names all three monetary fields; exact authenticated envelope/encoding remains undefined. |
| A-03 | Account deletion / nonce lifecycle | NEEDS SPECIFICATION | D1 locked; leaf schema, retention and migration rules remain to be specified. |
| A-04 | Account existence / minimum | NEEDS SPECIFICATION | D2 locked; operation-specific invariants and ordering remain undefined. |
| A-05 | Fee semantics / destination | NEEDS SPECIFICATION | Miner destination locked; exact debit, credit, supply and failure semantics remain undefined. |
| A-06 | Production SMT shape | NEEDS SPECIFICATION | D3 locked; full canonical tree contract remains incomplete. |
| A-07 | Leaf version and serialization | NEEDS SPECIFICATION | Exact consensus encoding must be frozen. |
| A-08 | Proof direction/key binding | NEEDS SPECIFICATION | Exact verifier contract and adversarial cases required. |
| A-09 | Canonical proof encoding | NEEDS SPECIFICATION | Binary format, bounds and rejection rules required. |
| A-10 | Non-inclusion address validity | NEEDS VERIFICATION | Existing vector coverage is not sufficient evidence of protocol-address validation. |
| A-11 | Extreme-key vector coverage | NEEDS VERIFICATION | Independent boundary-vector evidence required. |
| A-12 | Exact uint64 parsing | NEEDS VERIFICATION | Parser behavior and cross-language evidence required. |
| A-13 | Delta schema | NEEDS SPECIFICATION | D4 locked; ordered mutation, linkage, undo and conflict semantics required. |
| A-14 | Checkpoint format | NEEDS SPECIFICATION | Chunk, manifest, commit and replay format required. |
| A-15 | Journal atomicity | NEEDS SPECIFICATION | D5 locked; byte-level record and durability/recovery contract required. |
| A-16 | Recovery matrix | NEEDS SPECIFICATION | Corruption/torn-write outcomes must be deterministic and fail closed. |
| A-17 | Reorg strategy | NEEDS SPECIFICATION | D4 locked; exact undo/checkpoint/genesis fallback and branch selection required. |
| A-18 | V3 activation / genesis | PROVISIONAL / NEEDS FOUNDER CONFIRMATION | D6.2 remains provisional; no activation may be inferred. |
| A-19 | Resource bounds | NEEDS SPECIFICATION | Deterministic bounds and measured platform requirements required. |
| A-20 | State-transition economics | NEEDS SPECIFICATION | D2, F, fee accounting and coinbase ordering need complete rules. |
| A-21 | V3 state-root boundary | NEEDS SPECIFICATION | D6.1 selected; relationship to header, global state and activation remains incomplete. |
| A-22 | Fee-only blocks | NEEDS SPECIFICATION | Founder direction locked; exhaustion and valid-tx/coinbase rules need complete spec. |
| A-23 | Exact signed fee F | NEEDS SPECIFICATION | Founder direction locked; encoding/signature/identity/validation contract required. |
| A-24 | V3 signing and identity domains | NEEDS SPECIFICATION | Founder direction locked; exact domains and network/genesis preimages required. |

No item is marked **CLOSED**. No design-freeze claim is made.

## 5. Code and test work required later (not part of this PR)

1. Implement the V3 authenticated state root and header commitment, including all account and monetary state.
2. Implement the plain 256-level SMT, canonical proofs and strict parsing.
3. Implement never-delete/minimum-M account transitions, including creation, receipt, self-transfer and coinbase invariants.
4. Add V3 transaction fee F to canonical encoding, signing payload and transaction identity; enforce exact F and V3 domain/network/genesis binding.
5. Implement miner fee payout, subsidy-only issuance accounting, post-transaction coinbase application and fee-only blocks after exhaustion.
6. Implement per-block deltas and undo records, checkpoint plus genesis replay, one atomic journal record and fail-closed recovery.
7. Add deterministic resource limits and adversarial tests, including self-funded/self-mined fee recycling.
8. Benchmark 70,000 and 200,000 accounts on supported desktop and Android/Termux targets; measure validation CPU/memory, SMT updates, persistence, restart, replay and deep-reorg costs.
9. Preserve V1/V2 compatibility and verify cross-network/genesis replay rejection with independent vectors.
10. Resolve D6.2 only through a later explicit founder confirmation.

## 6. Evidence limitations

This record is a decision/specification reconciliation, not an implementation audit or independent security review. Existing code and tests may establish current behavior, but they do not establish conformance to these future V3 decisions. No new tests, vectors, benchmarks, fuzzing, crash-injection runs, Android runs, independent client implementation, economic simulation, or external security audit are performed by this documentation-only change.

**Final status: FOUNDER DIRECTIONS LOCKED; SPECIFICATION AND VERIFICATION OPEN; DESIGN NOT FROZEN; BUILD 2B NOT AUTHORIZED.**
