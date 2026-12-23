# Decision note: transaction fees

**Status:** FOUNDER DIRECTION LOCKED; SPECIFICATION OPEN. No implementation is authorized by this note.

## Current baseline

The current V2 transaction format has no production fee field. The fee specification in `docs/spec/fee-spec.md` is draft material. The mempool does not implement a fee market.

## Historical options (superseded by founder decision)

### Option A — no fees

Transactions remain fee-free, with admission controlled by fixed local limits and protocol size/resource limits.

- Advantages: simplest transaction and monetary accounting; no fee distribution ambiguity.
- Trade-offs: weak economic spam pricing; block-space allocation lacks a fee signal; node operators bear resource costs.

### Option B — fixed protocol fee

Each transaction pays a fixed base-unit amount.

- Advantages: simpler than a dynamic market; predictable accounting.
- Trade-offs: fixed fees do not respond to demand; fee changes require carefully governed parameter activation; fee destination is selected as the block miner; this bullet is historical option analysis only.

### Option C — base fee plus priority fee

A deterministic base fee and optional priority component are charged.

- Advantages: congestion pricing and a proposer incentive signal.
- Trade-offs: more complex transaction format, signing, mempool policy, block validation, accounting and cross-version migration.

## Historical fee destination choices (superseded)

- Pay all fees to the block producer.
- Burn all fees.
- Split between producer, burn and an explicitly governed treasury.

Each choice changes supply accounting and requires an explicit protocol decision.

## Historical recommendation (superseded)

The founder has selected fixed exact V3 fee F>0 and miner destination. Preserve V1/V2 format; V3 implementation waits for completion of the specification and verification gates.

## Founder decision update

The founder has selected an exact fixed protocol fee F>0 for V3, encoded and signed in the V3 transaction; F remains parameterized and is not numerically approved. All fees go to the block miner. V1/V2 transaction formats remain unchanged. The fee specification must define exact encoding, affordability, ordering, overflow, coinbase payout and supply accounting before implementation.

After mining subsidy exhaustion, A-22 permits fee-only blocks only when at least one valid ordinary transaction is included. A miner can originate that transaction and recover the fee through its coinbase. Accordingly, fees alone provide no guaranteed spam deterrence or security budget. Deterministic resource limits and separate miner-economic/security analysis are required. This update supersedes the earlier undecided fee-model and fee-destination choices; it does not close the technical specification.
