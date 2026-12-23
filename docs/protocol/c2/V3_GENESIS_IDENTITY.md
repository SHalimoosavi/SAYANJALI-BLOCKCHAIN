# V3 genesis commitment and network identity — proposed contract

**Status: documentation proposal; NOT a production genesis or Build 2B authorization.** D6.2 is locked: new V3 genesis, no migration. V1/V2 identity and serialization remain unchanged. This proposes a new V3-only identity profile, subject to founder approval and independent review. No real allocations, custody, M or F are selected.

## 1. Dependency order

Canonical public inputs -> genesis payload -> genesis commitment G -> network ID N -> transaction signing/identity context. Neither N nor G is an input to G. No transaction, block hash, runtime state root, signature, timestamp, local path, private key, seed or machine state is an input. Network name binds N, not G. No historical genesis anchor or migration is permitted in this profile.

## 2. Primitive encoding

All hashes are SHA-256; concatenation is raw bytes, not hex text. u32 and u64 are unsigned fixed-width big-endian, rejecting overflow. LP(x) = u32(byte length) || x; reject lengths above 2^32-1. Domains below are ASCII bytes with one final 00 byte (not backslash and zero). Display hashes as exactly 64 lowercase hex characters; decode to 32 bytes where required. No JSON serialization is hashed. No optional fields, implicit defaults, padding, floats or trailing bytes. Reject malformed or noncanonical input.

## 3. Genesis payload

In exactly this order:

1. u32(3) protocol version.
2. u64(M), u64(F), in base units; M and F are positive, parameterized, not approved numeric values.
3. LP(config_bytes): exact public consensus-configuration bytes, nonempty. These must bind all other consensus parameters, including monetary ceiling, subsidy schedule, timestamp rules, consensus/activation parameters and any initial module state. The config schema, its versioned canonical encoding and validation are a separate BLOCKING specification; no production genesis may be accepted until that schema is frozen. This field is not a hash or a license to use arbitrary local configuration. The dummy bytes below are not a valid production configuration.
4. u32(account_count).
5. For each account, in ascending ASCII address order: LP(address_ascii) || u64(balance) || u64(next_nonce) || LP(custody_descriptor).

Address is exactly ASCII SYJ followed by 40 lowercase hex digits. Reject duplicates, unsorted records, malformed addresses and any key collision in the state tree. Every genesis balance is >= M, every next_nonce is 0. Sum balances with checked arithmetic; GenesisSupply is that sum, MiningIssued is zero and Supply equals GenesisSupply. Supply and emission constraints must be validated against the approved config. Custody descriptor is public, nonempty opaque bytes, committed verbatim; its schema and approval process must be fixed before production. It is not a private key, a consensus spending condition, or proof of custody. No private material belongs in the artifact. No allocation categories, addresses, custody arrangements or numeric M/F are selected here. An empty account list is not an approved production allocation.

G = SHA256(ASCII("SYJ-GENESIS-STATE-V3") || 00 || payload).

G commits to the complete payload, not to an already computed network ID. It is distinct from the authenticated runtime state root. The root must be derived from the initialized state and committed in the V3 header under D6.1; exact root envelope and header encoding remain open. The config and custody schemas and their relationship to runtime state must be reviewed before implementation.

## 4. Network identity

Network name is ASCII matching [A-Za-z0-9][A-Za-z0-9._-]{0,63}, exact bytes, case sensitive. No trimming or normalization.

N = SHA256(ASCII("SYJ-NETWORK-ID-V3") || 00 || LP(network_name_ascii) || G_raw_32).

N is the 32-byte network ID; display as lowercase hex. Reject all-zero N, malformed fields, mismatched declared G or N, and unsupported version. G and N are derived output fields, not payload inputs. Validate payload and config, recompute G, derive N, compare declared values, then initialize state and verify its root before accepting the genesis. No fallback to V2 identity, historical lineage or local defaults. The V3 transaction draft must bind to this N and G; its field widths need not change.

## 5. Dummy vector — NOT production

Two synthetic addresses, no real custody or allocations. M=10, F=2, config ASCII "dummy-config", network name ASCII "dummy-v3". Account 1 address is SYJ + 40 ASCII zeros, balance 100, nonce 0, descriptor ASCII "dummy-custody-A". Account 2 address is SYJ + 40 ASCII ones, balance 200, nonce 0, descriptor ASCII "dummy-custody-B". Supply 300; MiningIssued 0. Dummy config and descriptors are not approved production schemas.

Payload hex (concatenate the following lines, no whitespace):

```text
00000003000000000000000a00000000000000020000000c64756d6d792d636f6e66696700000002
0000002b53594a30303030303030303030303030303030303030303030303030303030303030303030303030303030000000000000006400000000000000000000000f64756d6d792d637573746f64792d41
0000002b53594a3131313131313131313131313131313131313131313131313131313131313131313131313131313100000000000000c800000000000000000000000f64756d6d792d637573746f64792d42
```

G: `57370e5dea80c4fbcba8e4f5b55206ca0a0a94fb3a7660234a1f469b1430f8c0`

N: `f7b8f7d3f13786b190020478795113c5bc3829b089a183c3a4ab2eee28ea9ba5`

Expected negative cases: swapped records, duplicate address, nonzero genesis nonce, balance below M, F=0, truncated LP, trailing bytes, wrong declared G or N, and altered name without recomputing N must reject. Changing a valid payload input changes G and N; changing only name changes N, not G. Negative cases are specified, not executed consensus tests.

## 6. PR #57 impact

No transaction field, width, signing domain or identity domain is changed by this proposal. The existing dummy transaction vectors must retain their original context and expected bytes; do not silently replace their genesis/network values. Add separate integration vectors using the G and N above and regenerate the signing payload, signature and transaction ID for that context, with independent verification. #57 explicitly leaves identity derivation unselected and treats both 32-byte values as external context. This proposal fills that gap, not its wire layout: bytes 1–32 are N and bytes 33–64 are G, raw. Update #57's Network and genesis binding section to reference this proposal and mark derivation proposed, not approved; replace the 'NOT SELECTED' derivation wording only after review. Add new context-bound signing and ID vectors (and signatures) rather than rewriting the existing dummy vectors. No existing vector or field is changed here. No cross-client verification was performed.

## 7. Remaining gates

Founder approval of this profile; freeze config and custody descriptor schemas, allocation and custody decisions, numeric M/F and resource bounds; specify header/root envelope, genesis artifact transport and validation, independently verify vectors and cross-client behavior. Design remains not frozen. Build 2B is not authorized.
