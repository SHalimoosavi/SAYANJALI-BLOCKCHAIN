# V3 genesis reproduction brief — dummy profile only

Inputs and encoding only. This reproduces the current proposal, not the pending removal recommendations. No production allocations or parameters are approved. Expected outputs are in [V3_GENESIS_REVIEW_EXPECTED.md](V3_GENESIS_REVIEW_EXPECTED.md); keep that file separate from the reviewer inputs.

## Inputs

- Version: 3; M: 10; F: 2 (base units).
- Config: ASCII `dummy-config` (12 bytes); network name: ASCII `dummy-v3`.
- Account 1: address `SYJ` followed by 40 ASCII `0` characters; balance 100; next nonce 0; descriptor ASCII `dummy-custody-A`.
- Account 2: address `SYJ` followed by 40 ASCII `1` characters; balance 200; next nonce 0; descriptor ASCII `dummy-custody-B`.

## Encoding

Use unsigned fixed-width big-endian u32 and u64; LP(x) = u32 byte length followed by raw x. No JSON, whitespace, padding or terminators except the explicit domain byte. ASCII strings are literal bytes. Reject overflow, malformed or duplicate addresses, unsorted accounts, nonzero genesis nonce, balance below M, nonpositive M/F, malformed lengths and trailing bytes. Addresses are SYJ plus 40 lowercase hex characters; sort ascending by ASCII. Config and descriptors are nonempty opaque dummy bytes, not production schemas.

Payload, in order: u32(version), u64(M), u64(F), LP(config), u32(account count), then each account: LP(address), u64(balance), u64(next nonce), LP(descriptor).

G = SHA256(ASCII("SYJ-GENESIS-STATE-V3") || 0x00 || payload).

N = SHA256(ASCII("SYJ-NETWORK-ID-V3") || 0x00 || LP(network name) || G). Use the raw 32-byte G, not its hex text. Network name is case-sensitive ASCII matching [A-Za-z0-9][A-Za-z0-9._-]{0,63}. Reject all-zero N. Render results as lowercase 64-character hex. Neither G nor N is in the payload; the name is not in G. No runtime state root is computed by this brief.

Independently implement from these inputs and compare against the separate expected file. No production or cross-client verification is claimed.
