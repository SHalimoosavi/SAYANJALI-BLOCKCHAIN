# Decision note: fixed 50 SYJ reward and emission schedule

**Status:** Current reward behavior documented; future V3 A-22 direction LOCKED; specification OPEN. No implementation is authorized by this note.

## Current baseline

The current code defines a 50 SYJ block reward and a separate 432,000,000 SYJ mining allocation within a 720,000,000 SYJ maximum supply. The current reward path does not implement a halving schedule. `docs/PROTOCOL_GAPS.md` records a 210,000-block halving interval as reserved, not enforced.

## Historical reward options (not current founder alternatives)

### Option A — fixed 50 SYJ until the mining allocation is exhausted

- Advantages: matches current reward implementation and is straightforward to verify.
- Trade-offs: issuance per block remains constant; total time to exhaust the mining allocation depends on actual block production.

### Option B — scheduled halving

- Advantages: declining issuance per block and a defined long-term reward curve.
- Trade-offs: requires selecting interval, rounding behavior, reward-zero behavior and activation height; it changes consensus issuance.

### Option C — fixed reward with a terminal tail emission

- Advantages: can retain miner incentives after the initial allocation is exhausted.
- Trade-offs: conflicts with a strict 720M cap unless the cap or allocation model is redesigned.

## Historical recommendation (superseded as to post-exhaustion behavior)

Treat the currently implemented fixed 50 SYJ reward until the mining allocation is exhausted as the observed code behavior only. Do not claim that it is the permanent owner-approved policy. Resolve the reserved 210,000-block halving reference before protocol freeze. Any change requires explicit owner approval and consensus review.

## Founder decision update — post-exhaustion block rule

The current fixed 50 SYJ reward and current rejection behavior at exhausted mining allocation remain implementation-baseline facts, not the future V3 rule. The founder selected A-22: after subsidy exhaustion, V3 may continue with fee-only blocks, and each such block must contain at least one valid ordinary transaction. Fees are credited to the block miner; they do not increase `MiningIssued` or `Supply`. The miner coinbase is subsidy plus fees and is applied after ordinary transactions.

A miner may satisfy the one-transaction requirement with its own valid transaction and recover the fee in coinbase. Fees therefore do not guarantee spam deterrence or a security budget. Resource limits and miner economics/security analysis are required. Exact reward-exhaustion transition, coinbase and fee accounting remain **NEEDS SPECIFICATION**. No change to the current implementation or historical V1/V2 behavior is made here.
