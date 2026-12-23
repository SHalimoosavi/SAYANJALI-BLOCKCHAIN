# V3 genesis commitment and network identity — proposed contract

**Status: founder decisions incorporated; remaining schema gates open. NOT a production genesis or Build 2B authorization.** D6.2 is locked: new V3 genesis, no migration. V1/V2 identity and serialization remain unchanged. This proposes a new V3-only identity profile, subject to founder approval and independent review. No real allocations, custody, M or F are selected.

## 1. Dependency order

Canonical public inputs -> genesis payload -> genesis commitment G -> network ID N -> transaction signing/identity context. Neither N nor G is an input to G. No transaction, block hash, runtime state root, signature, timestamp, local path, private key, seed or machine state is an input. Network name binds N, not G. Founder decision: keep network name; exclude custody descriptors and initial nonce from G. M and F are immutable for V3. No historical genesis anchor or migration is permitted in this profile.

## 2. Primitive encoding

All hashes are SHA-256; concatenation is raw bytes, not hex text. u32 and u64 are unsigned fixed-width big-endian, rejecting overflow. LP(x) = u32(byte length) || x; reject lengths above 2^32-1. Domains below are ASCII bytes with one final 00 byte (not backslash and zero). Display hashes as exactly 64 lowercase hex characters; decode to 32 bytes where required. No JSON serialization is hashed. No optional fields, implicit defaults, padding, floats or trailing bytes. Reject malformed or noncanonical input.

## 3. Genesis payload

In exactly this order:

1. u32(3) protocol version.
2. u64(M), u64(F), in base units; M and F are positive, parameterized, not approved numeric values. Both are immutable for the lifetime of V3; no activation schedule or local override is permitted.
3. LP(config_bytes): exact public consensus-configuration bytes, nonempty. These must bind all other consensus parameters, including monetary ceiling, subsidy schedule, timestamp rules, consensus/activation parameters and any initial module state. The config schema, its versioned canonical encoding and validation are a separate BLOCKING specification; no production genesis may be accepted until that schema is frozen. This field is not a hash or a license to use arbitrary local configuration. The dummy bytes below are not a valid production configuration.
4. u32(account_count).
5. For each account, in ascending ASCII address order: LP(address_ascii) || u64(balance).

Address is exactly ASCII SYJ followed by 40 lowercase hex digits. Reject duplicates, unsorted records, malformed addresses and any key collision in the state tree. Every genesis balance is >= M, every account is initialized with next_nonce = 0 by rule, not by an encoded field. Sum balances with checked arithmetic; GenesisSupply is that sum, MiningIssued is zero and Supply equals GenesisSupply. Supply and emission constraints must be validated against the approved config. Custody descriptors are excluded from the commitment and are not consensus inputs. Any custody records are maintained separately; they do not affect G or N and are not proof of custody. No private material belongs in the artifact. No allocation categories, addresses, custody arrangements or numeric M/F are selected here. An empty account list is not an approved production allocation.

G = SHA256(ASCII("SYJ-GENESIS-STATE-V3") || 00 || payload).

G commits to the complete payload, not to an already computed network ID. It is distinct from the authenticated runtime state root. The root must be derived from the initialized state and committed in the V3 header under D6.1; exact root envelope and header encoding remain open. The config schema and its relationship to runtime state must be reviewed before implementation.

## 4. Network identity

Network name is ASCII matching [A-Za-z0-9][A-Za-z0-9._-]{0,63}, exact bytes, case sensitive. No trimming or normalization.

N = SHA256(ASCII("SYJ-NETWORK-ID-V3") || 00 || LP(network_name_ascii) || G_raw_32).

N is the 32-byte network ID; display as lowercase hex. Reject all-zero N, malformed fields, mismatched declared G or N, and unsupported version. G and N are derived output fields, not payload inputs. Validate payload and config, recompute G, derive N, compare declared values, then initialize state and verify its root before accepting the genesis. No fallback to V2 identity, historical lineage or local defaults. The V3 transaction draft must bind to this N and G; its field widths need not change.

## 5. Dummy vector — NOT production

Two synthetic addresses, no real custody or allocations. M=10, F=2, config ASCII "dummy-config", network name ASCII "dummy-v3". Account 1 address is SYJ + 40 ASCII zeros, balance 100; account 2 address is SYJ + 40 ASCII ones, balance 200. Both nonces initialize to 0. Supply 300; MiningIssued 0. Dummy config is not an approved production schema. No custody descriptors or nonce bytes are encoded.

Payload hex (concatenate the following lines, no whitespace):

```text
00000003000000000000000a00000000000000020000000c64756d6d792d636f6e666967000000020000002b53594a3030303030303030303030303030303030303030303030303030303030303030303030303030303000000000000000640000002b53594a3131313131313131313131313131313131313131313131313131313131313131313131313131313100000000000000c8
```

G: `4d80e929836309d92ec132b9b6be815bfe8685d4215f6b19d6f841ab7371641c`

N: `80e885033ea565d16501e87e1bd8dc93ea3607dce408495349ee2777d1bda90e`

Expected negative cases: swapped records, duplicate address, balance below M, F=0, truncated LP, trailing bytes, wrong declared G or N, and altered name without recomputing N must reject. Changing a valid payload input changes G and N; changing only name changes N, not G. Negative cases are specified, not executed consensus tests.

## 6. PR #57 impact

No transaction field, width, signing domain or identity domain is changed by this proposal. The existing dummy transaction vectors must retain their original context and expected bytes; do not silently replace their genesis/network values. Add separate integration vectors using the G and N above and regenerate the signing payload, signature and transaction ID for that context, with independent verification. #57 explicitly leaves identity derivation unselected and treats both 32-byte values as external context. This proposal fills that gap, not its wire layout: bytes 1–32 are N and bytes 33–64 are G, raw. Update #57's Network and genesis binding section to reference this proposal and mark derivation proposed, not approved; replace the 'NOT SELECTED' derivation wording only after review. Add new context-bound signing and ID vectors (and signatures) rather than rewriting the existing dummy vectors. No existing vector or field is changed here. No cross-client verification was performed.

## 7. Remaining gates

Founder approval of this profile; freeze config schema, allocation and custody decisions, numeric M/F and resource bounds; specify header/root envelope, genesis artifact transport and validation, independently verify vectors and cross-client behavior. Design remains not frozen. Build 2B is not authorized.


## 8. Founder decision record

Custody descriptors and initial nonce are excluded from G. Genesis initializes each account's next nonce to zero by consensus rule. Network name remains a case-sensitive input to N only. M and F are immutable for V3; there is no in-version activation rule or operator override. A future protocol change requires a separately approved versioned upgrade, not a V3 parameter change. Numeric M and F remain unapproved.

The dummy vector above supersedes the earlier descriptor/nonce-inclusive proposal. No production configuration or independent verification is claimed. Custody metadata may be kept separately but is not authenticated by G or N.
