# Fee Specification

**Status:** Draft
**Target protocol version:** Phase 9 / target protocol version 2.x
**Scope:** Defines the proposed transaction-fee model and anti-spam controls without finalizing economic parameters.

> Phase 9 is a protocol-formalization phase. It specifies contracts and architecture; it does not implement PoS/BFT, staking, validator lifecycle, governance execution, a state tree, smart contracts, or a production network.


## 1. Purpose

Fees allocate scarce execution and block space, discourage spam, and provide a deterministic accounting boundary between users, validators, and any approved burn/treasury mechanism.

## 2. Fee model

A production transaction SHOULD carry an explicit fee object containing an amount and, where execution requires it, a gas/resource limit. The exact fields are **TBD — requires protocol/security review**.

Minimum gas price is:

**TBD — requires governance and economic review.**

## 3. Admission and priority

Mempool admission SHOULD:
1. parse and authenticate the transaction;
2. verify network identity and nonce;
3. estimate required resources;
4. verify fee affordability;
5. reject malformed or expired transactions;
6. rank valid transactions deterministically by fee/resource policy.

The mempool MUST NOT be consensus state. Block proposers MAY choose among valid transactions subject to deterministic validity and resource limits.

## 4. Eviction

Nodes SHOULD evict stale, expired, underpriced, conflicting, or resource-exhausting transactions according to bounded local policy. Consensus MUST NOT depend on the exact contents of any node's mempool.

## 5. Historical fee-market alternatives (superseded for V3)

The founder selected a fixed exact V3 protocol fee F>0, encoded and signed in each V3 transaction. Dynamic base-fee/priority alternatives are historical exploration and are not the selected V3 direction. F remains parameterized pending benchmark and economic analysis.

## 6. Fee burn (not selected)

Fee burn is not selected as final. If burn is adopted, the burned amount MUST be removed from spendable supply deterministically and MUST be represented in issuance/supply accounting.

**Fee burn percentage: TBD — requires governance and economic review.**

## 7. Resource limits and state bloat

Deterministic consensus limits are required for block bytes, transaction count/size, state mutations, validation CPU/memory and propagation. A miner can originate its own valid transaction to satisfy A-22 and recover F in coinbase; therefore fees alone do not guarantee spam deterrence or security income. Numeric limits and miner economics must be benchmarked.

## 8. Example only

> **EXAMPLE ONLY — NOT A FINAL PROTOCOL PARAMETER.**
>
> If a future governance-approved policy charged 10 units for a transaction and burned 20%, 2 units would be removed from supply and 8 units would follow the approved destination. This example does not select any SYJ economic parameter.

## 9. State-transition pseudocode

```text
admit(tx):
    validateEnvelope(tx)
    require fee(tx) >= activeMinimum
    require resources(tx) <= activeLimits
    placeInMempool(tx)

execute(tx):
    reserve/charge fee according to active rules
    execute deterministic state transition
    account for burn/reward/treasury destination
```

## 10. Invariants

I-005, I-006, I-014, and I-015 apply.

## 11. Security assumptions and failure modes

Fee manipulation, mempool flooding, fee griefing, state bloat, underpriced computation, and fee-accounting bugs are primary risks. A fee schedule that permits unbounded computation without proportional cost is unsafe.

## 12. Compatibility and migration

The current V2 transaction does not contain a production fee field. Introducing fees requires a versioned production transaction contract or explicitly approved extension.

## 13. Required vectors

Fee minimum; insufficient fee; fee overflow; gas/resource limit; failed transaction; burn accounting; proposer priority; mempool eviction; expired transaction; and state-bloat limits.

## 14. Open questions

For V3, exact F > 0 and payment to the block miner are locked; fee burn is not selected. The numeric value of F, resource limits and parameter-change cadence remain open. Historical alternatives above are not V3 decisions.

## 15. Review checklist

- [ ] No final fee value.
- [ ] No final burn percentage.
- [ ] Current V2 absence of fees is documented.
- [ ] Mempool policy is separated from consensus validity.

## Founder-selected V3 fee direction (specification remains open)

For V3, the fee is an exact protocol parameter F, strictly greater than zero, included in the canonical transaction encoding and covered by the V3 signature and transaction identity. The validator must require the exact active F, not a user-selected fee range. F remains parameterized; no numeric value is approved. All collected fees are credited to the block miner. Fees transfer existing coins and do not increase `MiningIssued` or `Supply`. The V3 coinbase credit is subsidy R plus valid transaction fees T, applied after ordinary transactions.

After subsidy exhaustion, fee-only blocks are allowed only if at least one valid ordinary transaction is included. A miner may originate its own valid transaction to meet this condition and recover the fee through coinbase. This means fees alone are not a guaranteed anti-spam mechanism or security budget. Do not make that claim. Deterministic limits on block bytes, transaction count/size, state mutations, validation memory/CPU and propagation are required; miner economics and fee-recycling attack costs must be evaluated before F is selected.

This section records selected direction only. Exact integer representation, signing/identity preimages, fee affordability, transaction failure atomicity, coinbase validation, account minimum-M interaction, exhaustion transition and resource caps remain **NEEDS SPECIFICATION**. Current V2 remains fee-free and unchanged.
