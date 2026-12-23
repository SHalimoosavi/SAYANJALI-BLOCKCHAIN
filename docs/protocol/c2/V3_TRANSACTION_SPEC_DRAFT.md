# V3 ordinary transaction specification — A-23 / A-24

**DRAFT PROPOSAL — NOT FROZEN, NOT IMPLEMENTED, NOT AUTHORIZED FOR BUILD 2B.**
Exact layouts and constants below are proposed, not founder-approved or independently verified. D6.2 (new V3 genesis, no migration) is LOCKED; M and F remain parameters. No network identity, genesis artifact, activation or numerical fee is selected here. A-23/A-24 remain OPEN.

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

ID = lowercase hex SHA256(identity-domain || P). Signature is excluded from ID and signing payload; fee, public key, network, genesis and all other P fields are included. ID is not a hash of the wire transaction. Never use a signing digest as an ID or vice versa. Distinct valid signatures over P have the same ID; consensus replay protection uses sequential nonce, not an ID set.

## Network and genesis binding

The validator obtains both 32-byte values from its locally configured, verified V3 genesis/network configuration; never trust values supplied by a transaction. Require exact byte equality for both. Changing either changes both signing digest and ID. Network identity derivation, the genesis commitment definition, its circularity-free derivation and activation are NOT VERIFIED / NOT SELECTED (D6.2 locks fresh genesis without migration, not its identity derivation); this draft treats them as externally supplied 32-byte commitments, not an approved genesis scheme. The existing V2 effective-network-ID algorithm explicitly requires version 2 and must not silently be reused as V3. Cross-network and cross-genesis replay must fail even when the other field is unchanged.

## Parameterized economics and transition

F > 0 and M are active consensus parameters, not local policy. Numeric values, activation and bounds are NOT VERIFIED / NOT SELECTED. Fee must equal F exactly; no fee bidding. Amount > 0 and within the active supply bound. Every sender must have balance >= amount + F + M, with checked arithmetic; overflow rejects. This applies even to self-transfer. An absent sender is invalid. An absent receiver may be created only if amount >= M. No account deletion or nonce reset. All resulting accounts must retain >= M. Nonce must equal the sender's next expected nonce; increment once with checked arithmetic. **Locked V3 nonce convention:** a newly created account has next_nonce=0; each accepted outgoing transaction (including self-transfer) requires equality and increments it by one. Receiving does not change it. Genesis accounts start at 0. Reject next_nonce=2^64-1 on attempted spend (increment would overflow). This convention is founder-approved; V2 behavior remains unchanged. Transaction timestamp is signed, with no consensus expiry; C-1 block timestamp rules remain separate and unchanged.

For self-transfer, net balance change is -F and nonce increments once; affordability still requires amount + F + M. For distinct accounts debit amount+F and credit amount; check receiver overflow and M. Apply transactions in block order to a private working state; no partial publication on failure. Reject invalid ordinary transactions and repeated or out-of-sequence nonces; reject the whole block. Duplicate protection is sequential nonce only; no consensus transaction-ID set is required. Transaction IDs remain derived identifiers, not a consensus duplicate-history set. Coinbase is separate from this ordinary encoding and is applied last, crediting R + sum(fees) to the miner. Only R increases MiningIssued and Supply. No miner may spend the current block's coinbase early. New miner account requires payout >= M; existing miner balance must remain >= M. Checked arithmetic throughout. After subsidy exhaustion R=0 and at least one valid ordinary transaction is required. A miner may recycle its own fee: F is not a guaranteed spam cost or security budget. Coinbase wire format, ID, reward boundary and resource limits are NOT VERIFIED / outside this draft; do not implement them by inference.

## Proposed deterministic validation order

1. Enforce active V3 context and bounded input length; reject wrong length, version, malformed fields or noncanonical encoding.
2. Compare network and genesis against local verified configuration; reject mismatch.
3. Validate address grammar, public-key point and sender derivation; reject coinbase sender in ordinary path.
4. Check positive amount, supply bound, fee == F and F > 0; validate timestamp/nonce range per active rules.
5. Recompute ID; compare any supplied ID; do not require a consensus ID set; nonce checks enforce replay protection.
6. Verify canonical low-S signature against the signing digest.
7. Check sender existence, expected nonce, checked affordability, receiver creation and overflow; apply to temporary state, increment nonce once.
8. After all ordinary transactions, enforce exhaustion rule, checked coinbase and supply accounting; verify final commitments before atomic publication.

This is a proposed error precedence, not an established implementation. Resource caps and reorg handling of account nonce state need a frozen contract. No wall-clock dependency is introduced by this transaction draft.

## Candidate vectors — regenerated for nonce 0

Synthetic, not production parameters. Test private scalar 1 and ECDSA k=1 are unsafe for real funds. Network = 32 bytes 11; genesis = 32 bytes 22; sender = SYJaf533e027d9d6ccc0958c470c26ea9d96a9b76fd; receiver = SYJ0000000000000000000000000000000000000000. Public key = secp256k1 generator X||Y. Amount 100, timestamp 1700000000, nonce 0. M=1 for this fixture only. With F=7 and sender balance 108, receiver balance 1, and expected nonce 0, accept; sender becomes 1, receiver 101, next nonce 1, fee 7 held for final coinbase.

P is constructed using the field table above; wire = P || signature. All hex below is lowercase. Each fee variant changes only the fee field of P and is re-signed. Domain preimages are the exact ASCII domain including NUL followed by P.

P (F=7):
```
031111111111111111111111111111111111111111111111111111111111111111222222222222222222222222222222222222222222222222222222222222222253594a6166353333653032376439643663636330393538633437306332366561396439366139623736666453594a3030303030303030303030303030303030303030303030303030303030303030303030303079be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798483ada7726a3c4655da4fbfc0e1108a8fd17b448a68554199c47d08ffb10d4b8000000000000000000000000000000640000000000000007000000006553f100
```

F=7: signing digest `aa348979ca3d318d0cb5b1bc5a5eb72325e55b0baccf3f9d2560f52611cc88e3`; ID `e16dc19f61510dae1930c74fb87fa5f1e890b0fba67617408675aecec3ed0e5f`; signature `79be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f8179823f2eff8c419ed396256145228e5c22b6dd27b002b54c83abf8117f4588e5f3a`. Candidate accept in stated state.

F=6: signing digest `52eafe51d628df5e25fef6e33a6d2069d4d1ebc4ee85eb8b6b553b8eb14596a5`; ID `d38af02485ca44ff585057737267a2e2ddfa8231de0668aafcef063dd15a1442`; signature `79be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f8179833569b2f2ffa64f58460a686f70bd48de340f44692f48bd6fa8aa1a307f89304`. Reject fee mismatch when active F=7.

F=8: signing digest `07e53cf57176563b2dcdadd3ab4cc4793fc7a6fff22644d23345b0677c72689f`; ID `7b84f9f0c951517d491424b274ff83917e5ec01d412cc084f745196853b59d29`; signature `79be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f817987e5c5c8b94acee187c91ef96862c307e784b390b8f543290329a2cca3ccbc10a`. Reject fee mismatch when active F=7.

Independent Python SHA-256 construction and OpenSSL-backed ECDSA verification were performed for these three signatures; cross-client execution remains unverified. For fee 6/8 replace bytes [231:239] with the corresponding uint64, then append its signature. No consensus ID set is used. A repeated transaction is rejected by nonce after the first succeeds. Nonce mismatch, overflow, insufficient balance, malformed encoding, invalid signature, wrong context and invalid fee must reject atomically. Self-transfer requires amount+F+M and changes balance by -F, nonce by +1. Transaction timestamp has no consensus expiry. Further boundary and cross-client vectors remain open.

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

Independent reviewer procedure: construct P from the complete hex above and append the selected signature to form B; decode with fixed offsets and big-endian integers, compute both SHA-256 domains, verify ECDSA and sender derivation, then execute each case against fresh stated context. For historical fixtures use their transaction fields and historical canonical signing payloads; assert V3 ingress rejects rather than silently upgrading. Historical fixture timestamp 1735689601.25 is not a V3 integer timestamp. No claim of cross-client execution is made. The proposed error order, context, genesis schema and dispatch contract require founder review; A-23/A-24 remain open, D6.2 locked, F/M parameterized. No merge or Build 2B authorization.
