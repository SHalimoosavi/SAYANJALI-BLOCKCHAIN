# SAYANJALI BLOCKCHAIN — Founder Decisions and Specification Gate

**Authority:** explicit founder decisions supplied for C-2/V3.  
**Direction status:** D1-D7, fee destination and A-22-A-24 LOCKED.  
**Specification status:** OPEN. **D6.2: LOCKED. DESIGN NOT FROZEN. BUILD 2B NOT AUTHORIZED.**

A decision being locked means the direction is selected. It does not mean the protocol specification is complete, independently verified, or implemented.

| ID | Locked direction | Remaining specification / evidence |
|---|---|---|
| D1 | Never delete accounts; preserve account and nonce history; no closure. | Leaf schema, zero-balance semantics, migration, archive/pruning and replay rules. |
| D2 | Every account remains at least M; no closure. | Creation, receiver, transfer, self-transfer, nonce, coinbase and failure-atomicity rules. |
| D3 | Plain 256-level SMT. | Canonical keys, leaves, domains, empty hashes, proofs and binary encoding. |
| D4 | Per-block forward deltas + undo; verified checkpoint replay and genesis fallback. | Delta/undo schemas, checkpoint verification, retention, branch linkage and fail-closed recovery. |
| D5 | One atomic logical journal record per block. | Record bytes, checksum, fsync, durability, parent linkage and durable-tip protocol. |
| D6.1 | V3 header commits authenticated account state and GenesisSupply, MiningIssued, Supply. | Header/root encoding, commitment preimage, validation and activation. |
| D6.2 | New V3 genesis; no migration. | Allocations, custody, identity and activation specification remain open. |
| D7 | M/F parameterized; benchmark first. | 70k/200k and Android/Termux benchmarks, resource caps and miner economics. |
| Fees | All transaction fees paid to block miner. | Exact debit/credit, coinbase order and supply accounting. |
| A-22 | Fee-only blocks after subsidy exhaustion, with >=1 valid ordinary transaction. | Exhaustion boundary, validation, coinbase and replay tests. |
| A-23 | Exact signed V3 fee F>0. | Integer encoding, signing payload, tx identity, affordability and exact equality. |
| A-24 | Distinct mandatory V3 signing and identity domains bound to network/genesis. | Exact domain strings, preimages and cross-network/genesis replay tests. |

## Historical evidence retained

Earlier drafts of this file recorded D1/D3/D4/D5/D7 as NOT DECIDED and D2/D6 as PARTIAL. Those labels describe the pre-decision review snapshot only and are superseded. They are not current founder positions. Current V2 behavior remains evidence only: for example, the V2 path does not establish V3 account lifecycle or fee conformance.

## Specification gate

No A-01-A-24 item is Closed by the selection of a direction. Each requires the status/evidence/test criteria in `FOUNDER_DECISION_RECONCILIATION.md`. Build 2B must wait for complete normative specifications, test oracles, compatibility evidence, benchmarks and separate implementation authorization.