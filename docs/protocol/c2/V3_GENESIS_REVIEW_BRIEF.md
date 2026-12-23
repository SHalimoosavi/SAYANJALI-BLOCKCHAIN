# V3 genesis reproduction brief — dummy profile only

Inputs and encoding only. Expected outputs are in [V3_GENESIS_REVIEW_EXPECTED.md](V3_GENESIS_REVIEW_EXPECTED.md). This is not production configuration.

## Inputs

- Version 3; M=10; F=2 (base units).
- Config: ASCII `dummy-config` (12 bytes); network name: ASCII `dummy-v3`.
- Account 1: address `SYJ` followed by 40 ASCII `0` characters; balance 100.
- Account 2: address `SYJ` followed by 40 ASCII `1` characters; balance 200.

Custody descriptors are not inputs. Initial next nonce is zero by rule, not encoded.

## Encoding

Use unsigned fixed-width big-endian u32 and u64; LP(x) = u32 byte length followed by raw x. ASCII strings are literal bytes. No JSON, whitespace, padding or terminators except the explicit domain byte. Reject overflow, malformed or duplicate addresses, unsorted records, balance below M, nonpositive M/F, malformed lengths and trailing bytes. Addresses are SYJ plus 40 lowercase hex characters; sort ascending by ASCII. Config is nonempty opaque dummy bytes, not a production schema.

Payload, in order: u32(version), u64(M), u64(F), LP(config), u32(account count), then each account: LP(address), u64(balance).

G = SHA256(ASCII("SYJ-GENESIS-STATE-V3") || 0x00 || payload).

N = SHA256(ASCII("SYJ-NETWORK-ID-V3") || 0x00 || LP(network name) || G). Use raw 32-byte G, not hex text. Network name is case-sensitive ASCII matching [A-Za-z0-9][A-Za-z0-9._-]{0,63}. Reject all-zero N. Render results as lowercase 64-character hex. Neither G nor N is in the payload; the name is not in G. No runtime state root is computed by this brief.

M and F are immutable for V3. No activation schedule or local override is permitted. Independent reviewer reproduction remains pending.
