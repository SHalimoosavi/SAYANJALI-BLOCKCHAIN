# Historical README material and migration notes

> **Status:** Historical documentation only. This file preserves useful context removed from the top-level README during the visual README update. It is not an implementation guide, current protocol specification, deployment guide, or source of consensus parameters.
>
> **SAYANJALI BLOCKCHAIN is a Layer-1 blockchain project in active development. It is not yet production-ready or mainnet-ready. NOT PRODUCTION-READY. NOT MAINNET-READY. Test coins have no value.**

## How to use this archive

The former README combined current project introduction, older Python-node instructions, phase-specific implementation descriptions, operational caveats, and protocol design history. Those subjects now belong in versioned documentation close to the relevant implementation.

Use the current [documentation index](README.md), [protocol version matrix](PROTOCOL_VERSION_MATRIX.md), [test matrix](TEST_MATRIX.md), and the phase-specific documents as the authoritative navigation points. Verify every implementation claim against the source at the commit being reviewed.

## Architecture rationale retained from the former README

The former README recorded several design rationales that remain useful as historical context:

- **Pluggable consensus:** consensus behavior was placed behind an engine boundary so alternative algorithms could be evaluated without coupling all client interfaces to one implementation.
- **Storage abstraction:** persistence was separated from chain orchestration to avoid making the chain's validation rules dependent on one database driver.
- **Single authoritative chain path:** API, CLI and peer-facing operations were intended to reuse the same validation and chain-state logic rather than maintain separate rule implementations.
- **Header commitments:** compact block-header fields and a transaction Merkle commitment were used to keep proof-of-work hashing separate from full transaction payload serialization.
- **Work-based chain selection:** the earlier design used accumulated proof-of-work rather than block count as its chain-selection measure.
- **Networking boundary:** the original Python networking track used known-peer HTTP request/response and reused local validation. That historical design was not a claim of a production gossip network.

These are summaries of the former README's design rationale, not guarantees that every detail remains true of the current Go implementation. Consult current Go package documentation and protocol specifications before relying on any specific behavior.

## Historical Python reference track

The former README documented a Python implementation with a FastAPI interface, CLI, SQLite-backed persistence, wallet utilities, and HTTP peer synchronization. It also included old commands for creating wallets, mining, starting the API and querying local endpoints.

Those commands and package paths are retained here only as historical context. The current project quickstart is [QUICKSTART.md](QUICKSTART.md), which describes the Go node. The Python code is a reference/oracle track; do not infer that the old Python API commands are supported current node operations.

The old README also described local multi-node test setups using separate ports and databases, peer registration, peer-list exchange, bounded retries and accumulated-work synchronization. Current behavior and safety boundaries must be checked against the Go source and the relevant phase documentation. Do not expose development services to the public internet based on historical instructions.

## Security and operations caveats preserved

The former README called out several operational concerns that remain important when assessing historical deployments:

- Peer-supplied blocks, transactions and chains must be independently validated; remote input must not be trusted because it came from a known peer.
- Historical HTTP peer synchronization was not equivalent to a full gossip or anti-entropy protocol.
- Historical Python API guidance did not establish a hardened public API, production TLS termination, production authentication, or safe public CORS policy.
- Rate limiting, peer authentication, replay protection and transport security must be assessed in the exact implementation and configuration being deployed.
- Private keys, identity-encryption keys, wallet recovery material and credentials must never be committed or placed in repository configuration.
- A production deployment requires controlled secrets, TLS/certificate operations, observability, incident response, independent security review and explicit production genesis/custody approval.

This archive is not an operational checklist. Follow the current [security reporting policy](SECURITY.md), phase operations documents and launch gates.

## Historical phase and verification references

The former README contained phase-specific summaries and local validation statements for earlier Python, Go and protocol work. These statements are not carried forward as current test results.

For current evidence, use:

- [Test matrix](TEST_MATRIX.md) for recorded CI and platform coverage.
- [Phase 6 status and testnet documentation](phase6/STATUS.md) and [Phase 6 testnet guide](phase6/TESTNET.md) for Go-node boundaries and local testnet operations.
- [Phase 8 documentation](phase8/) for V2 transaction and network-identity records.
- [Phase 9 specifications](spec/) and [launch gates](operations/phase9-launch-gates.md) for protocol requirements and production prerequisites.
- [Productionization state](PRODUCTIONIZATION_STATE.md) and [known issues](KNOWN_ISSUES.md) for current gaps.
- [Quickstart verification](QUICKSTART-VERIFICATION.md) for the exact local commands attempted for the current developer guide.

Old test counts, environment descriptions, phase labels and pass/fail statements must be treated as dated evidence tied to their original commit, not as present-day verification.

## Historical monetary and network-identity material

The former README included Phase 7 supply/allocation figures, a Phase 7 network label, and a V2 private-testnet network identifier. They are intentionally not reproduced as current parameters here. They are historical, phase-scoped values and must not be used to infer current allocations, custody, genesis state, public network identity, tokenomics or mainnet configuration.

For any monetary or network-identity question, use the current approved protocol documents and exact genesis/network test vectors. If the governing decision is not explicit, treat it as unresolved rather than importing a value from an older README.

## Supersession rule

If this archive conflicts with the current README, protocol version matrix, an approved decision record, or source code at the target commit, the current approved record and source take precedence. This archive exists to preserve context and explain where older README material went; it does not restore obsolete setup instructions or historical protocol values as current guidance.
