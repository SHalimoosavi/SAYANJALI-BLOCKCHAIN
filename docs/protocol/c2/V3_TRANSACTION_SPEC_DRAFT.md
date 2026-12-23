# V3 ordinary transaction specification — A-23 / A-24

**DRAFT PROPOSAL — NOT FROZEN, NOT IMPLEMENTED, NOT AUTHORIZED FOR BUILD 2B.**
Exact layouts and constants below are proposed, not founder-approved or independently verified. D6.2 (new genesis) remains PROVISIONAL; M and F remain parameters. No network identity, genesis artifact, activation or numerical fee is selected here. A-23/A-24 remain OPEN.

## Evidence and scope

Source: `docs/protocol/c2/FOUNDER_DECISION_RECONCILIATION.md` and `OWNER_DECISIONS.md` (locked directions); `internal/transaction/v2.go`, `internal/transaction/transaction.go`, `internal/crypto/secp256k1.go`, `internal/wallet/address.go`, `internal/networkid/network_id.go` (historical implementation). V2 uses canonical JSON, network ID, separate signing/ID domains and signature-independent identity; it does NOT bind genesis or a fee. Its self-transfer rejection is historical, not a V3 rule. Current crypto uses secp256k1, raw X||Y public key, raw R||S low-S ECDSA over SHA-256. Address derivation hashes the lowercase public-key HEX TEXT, not raw key bytes. V3 below is a proposed extension, not current code behavior.

## Proposed canonical binary encoding

All offsets zero-based; concatenation only; no JSON, padding, length prefixes, floats, optional fields or trailing bytes. All integers unsigned big-endian. All lengths in bytes. One ordinary transaction is exactly 311 bytes:

| Offset | Length | Field |
|---:|---:|---|
| 0 | 1 | version = 03 |
| 1 | 32 | network ID, raw decoded 64 lowercase hex |
| 33 | 32 | genesis commitment, raw decoded 64 lowercase hex |
| 65 | 43 | sender, ASCII SYJ followed by 40 lowercase hex |
| 108 | 43 | receiver, same format |
| 151 | 64 | sender public key, raw X[32] || Y[32] |
| 215 | 8 | nonce, uint64 |
| 223 | 8 | amount, uint64 base units |
| 231 | 8 | fee, uint64 base units |
| 239 | 8 | timestamp, uint64 Unix seconds |
| 247 | 64 | signature, raw R[32] || S[32] |

The first 247 bytes are payload P. The transaction ID is derived, not serialized in these 311 bytes. If transported in an envelope, any supplied ID must equal the derived ID; envelope encoding is NOT specified here. No V1/V2 hash field is accepted as a V3 ID. Hex display is lowercase, exactly 64 characters for hashes; hex decoding at interfaces must reject uppercase, whitespace, odd length and non-hex. Addresses must match the exact ASCII grammar, not merely the historical permissive parser. Sender must equal SYJ || first 40 lowercase hex characters of SHA256(ASCII(lowercase_hex(public_key))). Public key must be a valid secp256k1 point. Receiver need not have a known public key.

## Signing and identity

Proposed exact ASCII domain bytes (\0 means one 00 byte, not backslash and zero):

- Signing: `SYJ-TX-SIGN-V3\0`
- Identity: `SYJ-TX-ID-V3\0`

Signing message = signing-domain || P. ECDSA signs SHA256(message) exactly once; do not pass the digest to an API that hashes it again. Signature is 64-byte big-endian R||S, 1 <= R < n and 1 <= S <= floor(n/2), n = secp256k1 group order. Reject invalid points, zero/out-of-range scalars and high-S. RFC6979 deterministic signing is recommended for producers; verification does not require a particular nonce-generation algorithm.

ID = lowercase hex SHA256(identity-domain || P). Signature is excluded from ID and signing payload; fee, public key, network, genesis and all other P fields are included. ID is not a hash of the wire transaction. Never use a signing digest as an ID or vice versa. Distinct valid signatures over P have the same ID; duplicate detection uses this ID.

## Network and genesis binding

The validator obtains both 32-byte values from its locally configured, verified V3 genesis/network configuration; never trust values supplied by a transaction. Require exact byte equality for both. Changing either changes both signing digest and ID. Network identity derivation, the genesis commitment definition, its circularity-free derivation and activation are NOT VERIFIED / NOT SELECTED (D6.2 provisional); this draft treats them as externally supplied 32-byte commitments, not an approved genesis scheme. The existing V2 effective-network-ID algorithm explicitly requires version 2 and must not silently be reused as V3. Cross-network and cross-genesis replay must fail even when the other field is unchanged.

## Parameterized economics and transition

F > 0 and M are active consensus parameters, not local policy. Numeric values, activation and bounds are NOT VERIFIED / NOT SELECTED. Fee must equal F exactly; no fee bidding. Amount > 0 and within the active supply bound. Every sender must have balance >= amount + F + M, with checked arithmetic; overflow rejects. This applies even to self-transfer. An absent sender is invalid. An absent receiver may be created only if amount >= M. No account deletion or nonce reset. All resulting accounts must retain >= M. Nonce must equal the sender's next expected nonce; increment once with checked arithmetic. **Proposed nonce convention:** a newly created account has next_nonce=1; each accepted outgoing transaction (including self-transfer) requires equality and increments it by one. Receiving does not change it. Genesis accounts start at 1. Reject next_nonce=2^64-1 on attempted spend (increment would overflow). This is a proposal, NOT founder-approved. Proposed timestamp is informational uint64 Unix seconds with no transaction wall-clock or ordering check; block timestamp rules remain separate. Both choices require owner approval before freeze.

For self-transfer, proposed net balance change is -F and nonce increments once; affordability still requires amount + F + M. For distinct accounts debit amount+F and credit amount; check receiver overflow and M. Apply transactions in block order to a private working state; no partial publication on failure. Reject duplicate IDs and invalid ordinary transactions; reject the whole block. Proposed duplicate scope: candidate block plus ordinary IDs in its ancestor chain (not other forks); reorg changes the ancestor set. The ancestor index is derived, not an account deletion mechanism. Coinbase is separate from this ordinary encoding and is applied last, crediting R + sum(fees) to the miner. Only R increases MiningIssued and Supply. No miner may spend the current block's coinbase early. New miner account requires payout >= M; existing miner balance must remain >= M. Checked arithmetic throughout. After subsidy exhaustion R=0 and at least one valid ordinary transaction is required. A miner may recycle its own fee: F is not a guaranteed spam cost or security budget. Coinbase wire format, ID, reward boundary and resource limits are NOT VERIFIED / outside this draft; do not implement them by inference.

## Proposed deterministic validation order

1. Enforce active V3 context and bounded input length; reject wrong length, version, malformed fields or noncanonical encoding.
2. Compare network and genesis against local verified configuration; reject mismatch.
3. Validate address grammar, public-key point and sender derivation; reject coinbase sender in ordinary path.
4. Check positive amount, supply bound, fee == F and F > 0; validate timestamp/nonce range per active rules.
5. Recompute ID; compare any supplied ID; reject duplicate ID in candidate block or active history.
6. Verify canonical low-S signature against the signing digest.
7. Check sender existence, expected nonce, checked affordability, receiver creation and overflow; apply to temporary state, increment nonce once.
8. After all ordinary transactions, enforce exhaustion rule, checked coinbase and supply accounting; verify final commitments before atomic publication.

This is a proposed error precedence, not an established implementation. Resource caps and duplicate-history scope across reorgs need a frozen contract. No wall-clock dependency is introduced by this transaction draft.

## Candidate vectors (synthetic, NOT independently verified)

Test-only private scalar 1; public key is the secp256k1 generator X||Y. Never use this key or the illustrative signing nonce in production. Network = 32 bytes 11; genesis = 32 bytes 22; nonce=1, amount=100, F=7, timestamp=1700000000. M is a test parameter; acceptance requires sender balance >= 107+M, receiver existence or amount >= M, and expected nonce 1. These are not genesis allocations or production parameters.

```
sender = SYJaf533e027d9d6ccc0958c470c26ea9d96a9b76fd
receiver = SYJ0000000000000000000000000000000000000000
public_key = 79be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798483ada7726a3c4655da4fbfc0e1108a8fd17b448a68554199c47d08ffb10d4b8
signing_digest = 3da5850186c7e4a28a8ab53f0556ba883db8abf8aaa967996a6d16d6ff81d37b
tx_id = 84d0046d69ea3c8d8d2a374ba020d17282a286e4d3c9ba025558c6e3b47b854e
signature = 79be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798489c147f7f5b5fb11fd4e82b2c223a6f7a5a3412d6d10fc8fb72c65ab9bc562e
P = 03 || (11 repeated 32) || (22 repeated 32) || ASCII(sender) || ASCII(receiver) || public_key || 0000000000000001 || 0000000000000064 || 0000000000000007 || 000000006553f100
wire = P || signature
```

Candidate signature uses test-only ECDSA nonce k=1, normalized low-S. Digest and ID were calculated with SHA-256; independent signature verification and cross-client execution are NOT VERIFIED. Acceptance below is conditional on a valid state and successful independent verification.

| Case | Expected |
|---|---|
| Above fixture, matching context, sufficient balance and nonce | ACCEPT (candidate) |
| Fee 6 or 8 with F=7, even if re-signed | REJECT fee mismatch |
| Change fee without re-signing | REJECT |
| Change network or genesis to another value | REJECT context mismatch; rebind context without re-signing: REJECT signature |
| Swap signing and identity domains | REJECT signature / ID mismatch |
| Change amount, nonce, timestamp, sender, receiver or key without re-signing | REJECT |
| Wrong supplied ID; duplicate ID with different signature | REJECT |
| Truncated 310 bytes, extra byte, version 02, malformed key, zero R/S, high S | REJECT |
| Sender balance = amount+F+M-1 / exactly amount+F+M | REJECT / ACCEPT if other checks pass |
| Self-transfer with same boundary | Same result; net -F, nonce +1 on success |
| Absent receiver amount M-1 / M | REJECT / ACCEPT if other checks pass |
| Nonce mismatch, increment overflow, debit/credit overflow | REJECT |
| Empty post-exhaustion block / one valid ordinary transaction | REJECT / eligible subject to all other rules |
| Failed later transaction after earlier valid transaction | REJECT entire block; no published mutations |

See hostile-review addendum below for independent recomputation and proposed error precedence. Further independent cross-client verification, literal negative signatures and boundary fixtures remain required. No claim of executed consensus tests.

## Termux and verification gate

Encoding and SHA-256 can be reproduced with Python 3 standard library (struct, hashlib); no native compilation is required by the format. Signature verification needs a reviewed compatible secp256k1 implementation; a pure-Python implementation may be used for reference tests only, not assumed production-safe or constant-time. Availability of a vetted pure-Python Termux dependency and production signing/verification path is NOT VERIFIED. No native build is mandated by this draft; benchmark and independently verify on Termux before freezing.

All proposed bytes, domains, widths, nonce convention, address canonicalization and vector results require founder review and independent verification. F/M remain parameterized; D6.2 remains provisional. A-23/A-24 are not closed. No implementation, merge or Build 2B authorization.

## Hostile-review addendum — proposed corrections, still OPEN

PR 56 is merged into build2a-c2-design (merge 76a3ea99b39ed68f3caceb650ef9d80fc1dc457f). The draft follows its locked fee destination, exact signed F, minimum balance, self-transfer affordability, post-transaction coinbase and distinct bound domains; the draft does not establish a genesis scheme or prove consensus readiness. D6.2 remains provisional. All choices in this addendum are proposals, not founder decisions.

### Independent reference calculation

A separate Python struct/hashlib construction and secp256k1 ECDSA calculation using test private scalar 1 and nonce k=1 reproduced the candidate; OpenSSL-backed cryptography independently verified the low-S signature. This is a synthetic fixture, NOT RFC6979 output and NOT safe production signing. P is 247 bytes, wire is 311. The following are complete hex, with no separators:

P:
```
031111111111111111111111111111111111111111111111111111111111111111222222222222222222222222222222222222222222222222222222222222222253594a6166353333653032376439643663636330393538633437306332366561396439366139623736666453594a3030303030303030303030303030303030303030303030303030303030303030303030303030303079be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798483ada7726a3c4655da4fbfc0e1108a8fd17b448a68554199c47d08ffb10d4b8000000000000000100000000000000640000000000000007000000006553f100
```
Signing preimage (domain || P):
```
53594a2d54582d5349474e2d563300031111111111111111111111111111111111111111111111111111111111111111222222222222222222222222222222222222222222222222222222222222222253594a6166353333653032376439643663636330393538633437306332366561396439366139623736666453594a3030303030303030303030303030303030303030303030303030303030303030303030303030303079be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798483ada7726a3c4655da4fbfc0e1108a8fd17b448a68554199c47d08ffb10d4b8000000000000000100000000000000640000000000000007000000006553f100
```
SHA256 signing digest:
```
3da5850186c7e4a28a8ab53f0556ba883db8abf8aaa967996a6d16d6ff81d37b
```
Identity preimage:
```
53594a2d54582d49442d563300031111111111111111111111111111111111111111111111111111111111111111222222222222222222222222222222222222222222222222222222222222222253594a6166353333653032376439643663636330393538633437306332366561396439366139623736666453594a3030303030303030303030303030303030303030303030303030303030303030303030303030303079be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798483ada7726a3c4655da4fbfc0e1108a8fd17b448a68554199c47d08ffb10d4b8000000000000000100000000000000640000000000000007000000006553f100
```
SHA256 ID:
```
84d0046d69ea3c8d8d2a374ba020d17282a286e4d3c9ba025558c6e3b47b854e
```
Signature R||S:
```
79be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798489c147f7f5b5fb11fd4e82b2c223a6f7a5a3412d6d10fc8fb72c65ab9bc562e
```
Wire P||signature:
```
031111111111111111111111111111111111111111111111111111111111111111222222222222222222222222222222222222222222222222222222222222222253594a6166353333653032376439643663636330393538633437306332366561396439366139623736666453594a3030303030303030303030303030303030303030303030303030303030303030303030303030303079be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798483ada7726a3c4655da4fbfc0e1108a8fd17b448a68554199c47d08ffb10d4b8000000000000000100000000000000640000000000000007000000006553f10079be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798489c147f7f5b5fb11fd4e82b2c223a6f7a5a3412d6d10fc8fb72c65ab9bc562e
```

R = Gx; raw s = (digest_integer + Gx) mod n; S = min(raw s, n-raw s). Verification hashes the message once. The sender hashes ASCII lowercase public-key hex, not the 64 raw bytes. Canonical wire addresses are exactly 43 ASCII bytes; uppercase hex is rejected, not normalized. Signature malleability: reject high-S; different valid low-S signatures can still exist, but have the same ID. No signature bytes enter the ID. The fixture uses k=1 solely for transparent testing; never use it for real funds.

### Proposed deterministic error oracle

Errors below are labels, not existing runtime errors. First failing check wins, in this order, for a V3 ordinary transaction; block-level checks follow all ordinary transactions. Each mutation below starts from the fixture, with a matching context and otherwise valid state; mutations to signed fields without re-signing may also invalidate the signature. Earlier errors take precedence. A malformed signature scalar is checked before cryptographic verification. Reject the entire block on any error; no state publication.

| Order | Error | Reject vector |
|---:|---|---|
| 1 | TX_LENGTH | truncate one byte or append 00 |
| 2 | TX_VERSION | replace 03 with 02 or 01 in the 311-byte wire |
| 3 | TX_NETWORK | replace network with 32 bytes 33; or validate against other network |
| 4 | TX_GENESIS | replace genesis with 32 bytes 33; or validate against other genesis |
| 5 | TX_ADDRESS | replace first sender hex character with ASCII A; likewise receiver |
| 6 | TX_KEY | replace public key with 64 zero bytes |
| 7 | TX_SENDER | replace sender with SYJ plus 40 ASCII zeroes |
| 8 | TX_AMOUNT | zero amount or amount above active supply bound |
| 9 | TX_FEE | fee 6 or 8 with active F=7 |
| 10 | TX_SIG_ENCODING | R=0, S=0, R>=n, or S>n/2 (including n-S of fixture) |
| 11 | TX_ID | supplied envelope ID differs from computed ID (envelope not specified) |
| 12 | TX_DUPLICATE | repeat same ID in block or ancestor history |
| 13 | TX_SIGNATURE | replace signature with R=1,S=1; change timestamp without re-signing |
| 14 | TX_SENDER_ABSENT | remove sender from test state |
| 15 | TX_NONCE | expected nonce 2, wire nonce 1 |
| 16 | TX_NONCE_OVERFLOW | expected and wire nonce both 2^64-1 |
| 17 | TX_ARITHMETIC | amount+F+M exceeds uint64 max |
| 18 | TX_BALANCE | sender balance one below amount+F+M |
| 19 | TX_RECEIVER_MIN | absent receiver and amount=M-1 (M>1) |
| 20 | TX_RECEIVER_OVERFLOW | distinct existing receiver balance plus amount exceeds uint64 max |

For checks 8 onward, re-sign and recompute ID after mutation unless testing signature/ID failure; choose a compatible synthetic context and state to reach the named check. For ID comparison only, an envelope must first be specified; raw 311-byte wire has no ID field. For cross-version replay, a genuine V1 or V2 envelope is rejected by the V3 dispatcher before this parser (proposed error TX_VERSION); the exact envelope and dispatch bytes are NOT SPECIFIED, so literal V1/V2 replay vectors remain outstanding. Conversely V1/V2 must not accept V3 as their own version; do not alter historical validators by inference.

Block-level proposed errors after ordinary validation: BLOCK_EMPTY_AFTER_EXHAUSTION (R=0 and no ordinary transactions); BLOCK_PAYOUT_OVERFLOW (R+sum fees or miner credit overflows); BLOCK_MINER_MIN (absent miner and payout<M); BLOCK_COMMITMENT (resulting root mismatch). Fee sum must use checked addition on each transaction; reject overflow as BLOCK_PAYOUT_OVERFLOW before payout. A valid miner self-transaction is not exempt from affordability; its fee can be recovered in the final coinbase. Supply accounting and root checks remain dependent on the separate C-2 contract.

### Remaining blockers / ambiguity register

- D6.2: no approved genesis artifact, commitment preimage, network-ID derivation or activation. Treat both as independently supplied opaque 32-byte context inputs ONLY for synthetic tests. A future derivation must be acyclic (genesis commitment must not depend on a network ID that itself depends on that commitment); prove this with a dependency graph and vectors before freeze. No claim that a deployed V3 identity is defined.
- F and M: positive F and active M are parameters; numeric values, parameter activation, M bounds and whether M may be zero require owner approval. Reject invalid configuration before transaction validation; never use local defaults. Test F=7 is not a network value.
- Proposed nonce initialization, timestamp policy, duplicate-history scope, binary envelope/dispatch and error precedence are not approved. Define coinbase encoding/identity, reward exhaustion edge, resource limits and header commitment in their own contracts. V3 transaction format alone cannot resolve them.
- Arithmetic uses mathematical integers with explicit uint64 bounds; never wrap or use floating point. For self-transfer check full amount+F+M first, then subtract only F from the single account and increment nonce once; do not credit the amount twice. For distinct accounts check debit and credit before committing either. Receiving does not increment nonce. Check amount+F+M in that left-to-right order; any overflow rejects. M invariant applies to all accounts, including newly created accounts. Whether active supply bounds constrain intermediate totals beyond uint64 remains to be specified.
- Literal signed negative vectors, independent full client execution, Termux execution and complete cross-version envelope fixtures remain NOT VERIFIED. The error table is a proposed oracle, not a claim that those vectors were executed. No native compilation is required by this format; production crypto implementation availability on Termux remains unverified.
- No closure of A-23/A-24, no D6.2 approval, no merge, no Build 2B authorization.

## Founder review — choices, not selections

All rules in this section are proposals only. Where earlier text states a nonce, transaction timestamp or duplicate-history rule as mandatory, read it as the candidate rule pending founder approval. No change to locked D1–D7 directions.

* **Nonce:** A nonce is the sender's next spend number. Recommend start at 1, require exact equality, increment once on every accepted spend (including self-transfer), never on receipt; reject overflow. This makes gaps and replay invalid and simplifies deterministic execution. Starting at 0 is equally workable but changes genesis and fixtures. Allowing gaps would require a separate policy for skipped numbers and pending transactions; accepting old numbers permits replay unless another mechanism prevents it. D1 forbids resetting an account by deleting it. Pending-pool policy is separate.
* **Transaction time:** Recommend signed uint64 Unix seconds as informational only, with no transaction wall-clock test; this keeps replay independent of the machine clock. It does not expire old unspent transactions. A block-relative expiry window could expire them deterministically but requires explicit past/future bounds and can reject delayed transactions. A local-clock consensus test can make nodes disagree and historical replay fail; do not use it. Existing block timestamp rules and ingress future-time checks are separate, not replaced by this proposal.
* **Duplicate history:** Recommend reject repeated V3 IDs within the candidate block or its ancestor chain, using that branch only. On reorg remove detached IDs and add attached IDs; rebuild from verified history on restart. A transaction may appear on competing forks but not twice on one branch. Block-only checking is cheaper but relies on nonce rules for historical replay; global all-forks checking makes validity depend on arrival order. Full ancestor indexing costs storage and requires a verified recovery strategy. Decide separately whether historical V1/V2 IDs share any namespace; recommendation: V3 IDs only, with version-separated dispatch and no implicit migration. No selection recorded.

## Genesis derivation — candidate dependency contract, D6.2 provisional

Proposed: define A as the exact bytes of an immutable, separately versioned V3 genesis manifest, not a block header, transaction, network ID, or its own hash. The manifest must include network name, environment, consensus version, all genesis allocations and initial nonces, monetary counters, genesis timestamp, initial difficulty and all consensus parameters (including F/M and activation rules). No network ID, genesis commitment, genesis block hash, signature over derived IDs, or derived state root may be included in A. Allocation ordering, canonical manifest schema/encoding and parameter values are still OPEN; therefore no production A or genesis hash is claimed. A is an explicit byte input, not JSON reserialization of an arbitrary object.

Candidate hashes: G = SHA256(ASCII("SYJ-GENESIS-V3") || 00 || U64BE(len(A)) || A); N = SHA256(ASCII("SYJ-NETWORK-V3") || 00 || G). G and N are raw 32-byte digests, not hex text; U64BE is exactly eight unsigned big-endian bytes; reject length overflow. No other inputs. Hex display is lowercase only. Derive G first, then N; transaction fields are N and G. Construct the genesis state/root and header only after these; neither may feed back into A through a derived field. If a future state leaf, header or manifest includes N or G, audit that dependency explicitly; no header hash may feed G. A state root can be independently checked against allocations, not used as an input here. Remaining blocker: the canonical manifest schema and whether any existing state-root or header code embeds network identity must be reconciled before freeze. This is not the V2 effective-network-ID algorithm.

## Current-chain impact — evidence boundary

A new genesis would establish a separate chain identity, initial balances, nonces and supply counters; it would not automatically transfer current holders, balances, transaction history, confirmations or mining issuance. Any migration, snapshot, claim or bridge would require a separate founder decision and specification. Existing V2 wallets/keys do not prove ownership of any particular allocation. The repository's configs/genesis/phase7-private-testnet.json contains category allocations (presale, treasury, ecosystem, liquidity, team); it is a configuration, not evidence of current live balances or beneficial ownership. configs/genesis/production.template.json has blank recipient addresses and is not a production allocation. The repository alone cannot establish deployed nodes, actual holders, current balances, whether funds have real economic use, exchange custody, or whether the current chain is only a test. Obtain an authenticated live-chain snapshot, network identity, block height/hash and founder confirmation of real use before deciding migration. No current balance or holder count is asserted.

## Reproducible negative fixtures — proposed oracle

Use the complete 311-byte Wire fixture above as B. All offsets are zero-based; replacement bytes below are literal hex, and bytes not explicitly replaced are copied from B. This is a lossless fixture representation, not a request to re-sign. For fee cases replace B[231:239] (half-open) and B[247:311] with the literal values below. Context: network 11 repeated 32, genesis 22 repeated 32, F=7, M=1, supply bound >=100; sender exists with balance 108 and next_nonce=1; receiver exists with balance 1 and next_nonce=1; no history. No envelope ID supplied. These cases must fail at TX_FEE, not signature, although the signatures are valid for their respective altered payloads. Test-only scalar=1, k=1; never use in production.

Fee 6: fee bytes 0000000000000006
signature:
```
79be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f8179866ef79e704ef312d9e482685a6c245c2d2bbade32e70c41251105e52bcf53982
```
digest 1f521f9a013413260c1776e48ab6af34e55732285309b35014cf7edefc48f027
ID e43463fc4b96c5ee249b3ce3bc920c576383fedca6a1b387858d518d3a0c6873

Fee 8: fee bytes 0000000000000008
signature:
```
79be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f817985f609c3cf76433f5df6defb0a56bfacb82d3a8f75e3a372e30e336a8db0950d0
```
digest e5a235bdfd87784989cd8d1ad6e4efc33ae68902dfb4ae9096c313da94477a79
ID 91c3092f2c2f82bd672adb48fd21ca5163492a99269dc1ae7b6aafc58aa2b2fc

Other literal negative mutations of B (same context):
- B[0:1]=02: TX_VERSION.
- B[1:33]=33 repeated 32: TX_NETWORK.
- B[33:65]=33 repeated 32: TX_GENESIS.
- B[65:66]=58: TX_ADDRESS (ASCII X).
- B[151:215]=00 repeated 64: TX_KEY.
- B[223:231]=0000000000000000: TX_AMOUNT.
- B[247:311]=00 repeated 64: TX_SIG_ENCODING.
- B[247:311]=00000000000000000000000000000000000000000000000000000000000000010000000000000000000000000000000000000000000000000000000000000001: TX_SIGNATURE.
- B[239:247]=000000006553f101: TX_SIGNATURE (timestamp changed, no re-sign).
- B truncated to 310 bytes: TX_LENGTH; B followed by 00: TX_LENGTH.
- B unchanged, sender next_nonce=2: TX_NONCE; sender balance=107: TX_BALANCE; ID in ancestor set equal to B's ID: TX_DUPLICATE. Each case starts from fresh state.
- B unchanged with balance 108: ACCEPT; debit 107, sender balance 1, receiver balance 101, sender next_nonce 2; fee 7 held for final coinbase, no immediate miner credit. M=1 is a fixture only.

Reproduction: decode B hex above; apply exactly the specified byte slices. Hash ASCII domain including terminal 00 followed by B[0:247] with SHA-256; use secp256k1 ECDSA raw R||S, big endian, low-S, public key B[151:215]. Check the proposed error order above. For signed fee cases, verify the signature separately before applying the fee rule. The digest and ID are expected outputs, not input fields. For k=1 and private scalar 1, R=Gx and S=min((digest_integer+Gx) mod n, n-((digest_integer+Gx) mod n)); n=FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFEBAAEDCE6AF48A03BBFD25E8CD0364141. This transparent test construction is unsafe for real signing.

## Historical replay fixtures

These are literal repository fixtures, not V3 wire encodings. Feed each transaction object to its historical parser; the V3 dispatcher must reject the historical version before ordinary V3 parsing. V1 omits version (historical default 0); V2 has version 2. Do not reinterpret JSON as a 311-byte V3 transaction. These fixtures test rejection at a version-aware ingress, not a specified binary envelope: transport framing and exact dispatcher error mapping remain open. Historical validity is separate from V3 acceptance.

V1 source: protocol/test-vectors/transaction.json (complete source fixture):
```json
{
  "amount_base_units": 123456789,
  "canonical_signing_message": "{\"amount_base_units\":123456789,\"receiver\":\"SYJ1111111111111111111111111111111111111111\",\"sender\":\"SYJaf533e027d9d6ccc0958c470c26ea9d96a9b76fd\",\"timestamp\":1735689601.25}",
  "canonical_signing_message_utf8_hex": "7b22616d6f756e745f626173655f756e697473223a3132333435363738392c227265636569766572223a2253594a31313131313131313131313131313131313131313131313131313131313131313131313131313131222c2273656e646572223a2253594a61663533336530323764396436636363303935386334373063323665613964393661396237366664222c2274696d657374616d70223a313733353638393630312e32357d",
  "canonical_transaction_hash_json": "{\"amount_base_units\":123456789,\"receiver\":\"SYJ1111111111111111111111111111111111111111\",\"sender\":\"SYJaf533e027d9d6ccc0958c470c26ea9d96a9b76fd\",\"sender_public_key\":\"79be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798483ada7726a3c4655da4fbfc0e1108a8fd17b448a68554199c47d08ffb10d4b8\",\"signature\":\"e66e9a40bea0e745c354af08235f2d61e119f7bdfc9db8532a8c7f67138190d8197cb130b5a654f0e883fd4c6572d64d80e42e8562bd2a06c78018e3e02994c4\",\"timestamp\":1735689601.25}",
  "canonical_transaction_hash_utf8_hex": "7b22616d6f756e745f626173655f756e697473223a3132333435363738392c227265636569766572223a2253594a31313131313131313131313131313131313131313131313131313131313131313131313131313131222c2273656e646572223a2253594a61663533336530323764396436636363303935386334373063323665613964393661396237366664222c2273656e6465725f7075626c69635f6b6579223a223739626536363765663964636262616335356130363239356365383730623037303239626663646232646365323864393539663238313562313666383137393834383361646137373236613363343635356461346662666330653131303861386664313762343438613638353534313939633437643038666662313064346238222c227369676e6174757265223a226536366539613430626561306537343563333534616630383233356632643631653131396637626466633964623835333261386337663637313338313930643831393763623133306235613635346630653838336664346336353732643634643830653432653835363262643261303663373830313865336530323939346334222c2274696d657374616d70223a313733353638393630312e32357d",
  "curve": "SECP256k1",
  "fixed_signature": "e66e9a40bea0e745c354af08235f2d61e119f7bdfc9db8532a8c7f67138190d8197cb130b5a654f0e883fd4c6572d64d80e42e8562bd2a06c78018e3e02994c4",
  "private_key_hex": "0000000000000000000000000000000000000000000000000000000000000001",
  "public_key_hex": "79be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798483ada7726a3c4655da4fbfc0e1108a8fd17b448a68554199c47d08ffb10d4b8",
  "receiver": "SYJ1111111111111111111111111111111111111111",
  "sender": "SYJaf533e027d9d6ccc0958c470c26ea9d96a9b76fd",
  "sender_public_key": "79be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798483ada7726a3c4655da4fbfc0e1108a8fd17b448a68554199c47d08ffb10d4b8",
  "signature_generation": "not deterministic; fixed signature fixture is normative for this vector",
  "signature_verifies": true,
  "signing_payload": {
    "amount_base_units": 123456789,
    "receiver": "SYJ1111111111111111111111111111111111111111",
    "sender": "SYJaf533e027d9d6ccc0958c470c26ea9d96a9b76fd",
    "timestamp": 1735689601.25
  },
  "timestamp": 1735689601.25,
  "transaction_hash": "e59bd734b2735119c8acbc01133782aa7b80632c4ddc1252f999a8a4161caef1",
  "transaction_hash_payload": {
    "amount_base_units": 123456789,
    "receiver": "SYJ1111111111111111111111111111111111111111",
    "sender": "SYJaf533e027d9d6ccc0958c470c26ea9d96a9b76fd",
    "sender_public_key": "79be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798483ada7726a3c4655da4fbfc0e1108a8fd17b448a68554199c47d08ffb10d4b8",
    "signature": "e66e9a40bea0e745c354af08235f2d61e119f7bdfc9db8532a8c7f67138190d8197cb130b5a654f0e883fd4c6572d64d80e42e8562bd2a06c78018e3e02994c4",
    "timestamp": 1735689601.25
  },
  "vector_format_version": 1
}

```
V2 source: protocol/test-vectors/v2/primary.json (complete source fixture):
```json
{
  "canonical_signing_payload": "{\"amount_base_units\":123456789,\"network_id\":\"237a1934769295c63fe47771a4996b17c3899e52f6bacf79ed7edefec90eaaf3\",\"nonce\":0,\"receiver\":\"SYJ1111111111111111111111111111111111111111\",\"sender\":\"SYJaf533e027d9d6ccc0958c470c26ea9d96a9b76fd\",\"sender_public_key\":\"79be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798483ada7726a3c4655da4fbfc0e1108a8fd17b448a68554199c47d08ffb10d4b8\",\"timestamp\":1735689601.25,\"version\":2}",
  "effective_network_id": "237a1934769295c63fe47771a4996b17c3899e52f6bacf79ed7edefec90eaaf3",
  "effective_network_id_canonical_json": "{\"consensus_protocol_version\":2,\"genesis_state_commitment\":\"36351980711cd88fe6ff134f0e4e858ee1a4572a9f44b7bde9f57213e7f1eb82\",\"historical_genesis_hash\":\"5c95d2d7b63bde94fbfcfe4c2a95850ca96e0fc649e93e545b8b32f3a9c7cc1b\",\"network_name\":\"sayanjali-syj-phase7-v1\"}",
  "genesis_state_commitment": "36351980711cd88fe6ff134f0e4e858ee1a4572a9f44b7bde9f57213e7f1eb82",
  "historical_genesis_hash": "5c95d2d7b63bde94fbfcfe4c2a95850ca96e0fc649e93e545b8b32f3a9c7cc1b",
  "signature": "c70c07e257a8b5f45091dea4ec0ceee24db186e9fa3eb8ca2ed777b670e082d0540b1604a77a0da1499a5068a01c39314455d42c3d4ad5aa46d7417e6c26a0a9",
  "signature_low_s": true,
  "signature_verifies": true,
  "signing_bytes_utf8_hex": "53594a2d54582d5349474e2d5632007b22616d6f756e745f626173655f756e697473223a3132333435363738392c226e6574776f726b5f6964223a2232333761313933343736393239356336336665343737373161343939366231376333383939653532663662616366373965643765646566656339306561616633222c226e6f6e6365223a302c227265636569766572223a2253594a31313131313131313131313131313131313131313131313131313131313131313131313131313131222c2273656e646572223a2253594a61663533336530323764396436636363303935386334373063323665613964393661396237366664222c2273656e6465725f7075626c69635f6b6579223a223739626536363765663964636262616335356130363239356365383730623037303239626663646232646365323864393539663238313562313666383137393834383361646137373236613363343635356461346662666330653131303861386664313762343438613638353534313939633437643038666662313064346238222c2274696d657374616d70223a313733353638393630312e32352c2276657273696f6e223a327d",
  "signing_digest": "edbfdb74b27736cb4e1d09f9f641b8304d4c2da560e8fa1adc4b767a52574a31",
  "signing_payload": {
    "amount_base_units": 123456789,
    "network_id": "237a1934769295c63fe47771a4996b17c3899e52f6bacf79ed7edefec90eaaf3",
    "nonce": 0,
    "receiver": "SYJ1111111111111111111111111111111111111111",
    "sender": "SYJaf533e027d9d6ccc0958c470c26ea9d96a9b76fd",
    "sender_public_key": "79be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798483ada7726a3c4655da4fbfc0e1108a8fd17b448a68554199c47d08ffb10d4b8",
    "timestamp": 1735689601.25,
    "version": 2
  },
  "transaction": {
    "amount_base_units": 123456789,
    "network_id": "237a1934769295c63fe47771a4996b17c3899e52f6bacf79ed7edefec90eaaf3",
    "nonce": 0,
    "receiver": "SYJ1111111111111111111111111111111111111111",
    "sender": "SYJaf533e027d9d6ccc0958c470c26ea9d96a9b76fd",
    "sender_public_key": "79be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798483ada7726a3c4655da4fbfc0e1108a8fd17b448a68554199c47d08ffb10d4b8",
    "signature": "c70c07e257a8b5f45091dea4ec0ceee24db186e9fa3eb8ca2ed777b670e082d0540b1604a77a0da1499a5068a01c39314455d42c3d4ad5aa46d7417e6c26a0a9",
    "timestamp": 1735689601.25,
    "tx_id": "f2d1b0239244c5c1b70805b15eba42a9e99ca32c764f17e267398136159136ac",
    "version": 2
  },
  "tx_id": "f2d1b0239244c5c1b70805b15eba42a9e99ca32c764f17e267398136159136ac",
  "wire_network_name": "syjnet-v2-237a1934769295c63fe47771a4996b17c3899e52f6bacf79ed7edefec90eaaf3"
}

```

Independent reviewer procedure: construct B from the complete hex above, decode with fixed offsets and big-endian integers, compute both SHA-256 domains, verify ECDSA and sender derivation, then execute each case against fresh stated context. For historical fixtures use their transaction fields and historical canonical signing payloads; assert V3 ingress rejects rather than silently upgrading. Historical fixture timestamp 1735689601.25 is not a V3 integer timestamp. No claim of cross-client execution is made. The proposed error order, context, genesis schema and dispatch contract require founder review; A-23/A-24 remain open, D6.2 provisional, F/M parameterized. No merge or Build 2B authorization.
