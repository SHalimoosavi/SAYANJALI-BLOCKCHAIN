# SAYANJALI BLOCKCHAIN — Build 2A C-2 Design

**Founder direction status:** D1-D7, fee destination and A-22-A-24 are LOCKED as directions. **Specifications and verification remain OPEN. D6.2 is LOCKED. DESIGN NOT FROZEN. BUILD 2B NOT AUTHORIZED.**

## Design boundary

Build 2A remains a design/reference package. Its candidate SMT vectors do not activate production state SMT, alter V1/V2 behavior, change production persistence or authorize Build 2B. Historical option analysis below is retained only as design history; it is not a list of live founder choices.

## D1 — Account lifecycle (LOCKED)

Never delete account records. Preserve account identity and nonce history; no closure, deletion or recreation that resets nonce history. Historical alternatives (tombstone closure and expiry-based pruning) are rejected for this direction. The exact leaf representation, zero-balance semantics, archival retention and migration contract remain NEEDS SPECIFICATION.

## D2 — Minimum balance (LOCKED)

Every account in accepted V3 state must retain at least M; no account closure. M is parameterized pending benchmarks. The locked nonce rule is next nonce 0 for new accounts, first spend 0, then +1 with overflow rejected. Self-transfer is allowed and nets -F. Detailed creation, receiving, transfer, coinbase and overflow ordering remains NEEDS SPECIFICATION. No operation may leave an account below M or delete it. The intended transfer affordability rule includes amount + exact fee F + retained M, including self-transfer; the exact debit/credit algorithm must be specified before implementation.

## D3 — Tree shape (LOCKED)

Production direction is a plain 256-level Sparse Merkle Tree. Path-compressed SMT and other tree shapes are not live alternatives. Candidate vectors are reference material, not proof that the complete production leaf, proof, serialization and persistence contract is frozen. Key derivation, domains, leaf version, empty hashes, bit order, proof binding and canonical bytes remain NEEDS SPECIFICATION/VERIFICATION.

## D4 — Fork/reorg (LOCKED)

Use per-block forward deltas plus undo records. Reconstruct using a verified checkpoint and replay; if undo history/checkpoint is insufficient, fall back to genesis replay. Fail closed if reconstruction cannot be verified. Delta/undo schemas, retention, branch linkage, checkpoint verification and recovery matrix remain NEEDS SPECIFICATION.

## D5 — Journal (LOCKED)

One atomic logical journal record per block, containing the block, state delta and resulting state commitment. Checkpoints are separately chunked. Exact record bytes, checksum, maximum length, fsync/durability, parent linkage, recovery and durable-tip publication remain NEEDS SPECIFICATION.

## D6 — V3 commitment and genesis

### D6.1 (LOCKED)

The V3 header commits to the authenticated state root covering account state and global monetary fields `GenesisSupply`, `MiningIssued`, and `Supply`. Exact field encoding, root envelope, hash preimage and activation rules remain NEEDS SPECIFICATION.

### D6.2 (LOCKED)

New V3 genesis, no migration, is locked. Founder confirms no one else holds or depends on current-chain coins. Genesis bytes, allocations, custody, network identity and launch remain open.

## D7 — Parameters (LOCKED)

M and F remain parameterized; benchmark first. No numeric M or F is approved. Benchmark 70,000 and 200,000 accounts, Android/Termux and desktop resource behavior, state growth, validation costs and recovery. Deterministic block/transaction/mutation/CPU/memory/propagation limits are required. Miner economics and fee recycling must be analyzed separately.

## Fees, coinbase and A-22/A-23

All ordinary transaction fees go to the block miner. For subsidy R and ordinary fees T, coinbase credit is R+T and is applied after ordinary transactions. Fees transfer existing coins and do not increase MiningIssued or Supply; only subsidy R increases MiningIssued.

A-22 permits fee-only blocks after subsidy exhaustion, but each must contain at least one valid ordinary transaction. A-23 requires exact protocol fee F>0 encoded in and covered by the V3 signature and transaction identity. F remains parameterized. A-24 requires distinct mandatory V3 signing and transaction-identity domains, each bound to V3 network and genesis identity/commitment. Exact domains and preimages remain NEEDS SPECIFICATION.

Every ordinary transfer, including self-transfer, must preserve sender minimum M after amount and F. An absent recipient may be created only if resulting balance >=M. Coinbase is applied after ordinary transactions. An absent miner account may be created only if payout R+T >=M; an existing miner account must remain >=M. Exact invalid-block handling and transition ordering remain NEEDS SPECIFICATION; the nonce rule itself is locked.

### Fee recycling limitation

A miner can create its own valid transaction to satisfy A-22, pay F and recover the fee through its coinbase. Fees therefore do not guarantee a net cost, spam deterrence or security budget. Deterministic resource limits and separate miner-economics/security analysis are required before selecting F.

## Historical compatibility

V1/V2 behavior and vectors remain unchanged. Current V2 has no fee field and rejects blocks when mining issuance is exhausted; this is historical behavior, not the future V3 A-22 rule. Current V3 C-1 scaffolding routes validation through V2 behavior and does not implement the complete V3 C-2 state commitment or transaction contract.

## Build 2B gate

Do not begin Build 2B until the locked directions have complete normative schemas, canonical encodings, ordered transitions, proof/recovery rules, acceptance tests, deterministic resource bounds, V1/V2 compatibility evidence and benchmark results. D6.2 still requires a complete genesis specification and verification. No ambiguity is Closed merely because its direction is locked.
