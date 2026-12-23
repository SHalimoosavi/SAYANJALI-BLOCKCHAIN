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
