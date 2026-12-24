# SAYANJALI BLOCKCHAIN

SAYANJALI BLOCKCHAIN is a Layer-1 blockchain project in active development. It is not yet production-ready or mainnet-ready. The project is maintained by SAYANJALI NEXUS PRIVATE LIMITED and includes a Go node and a Python reference implementation.

**NOT PRODUCTION-READY. NOT MAINNET-READY. Test coins have no value. Do not use real funds.**

![SAYANJALI BLOCKCHAIN — Layer-1 blockchain project](assets/readme/banner.svg)

[![Production Validation](https://github.com/SHalimoosavi/SAYANJALI-BLOCKCHAIN/actions/workflows/production-validation.yml/badge.svg?branch=main)](https://github.com/SHalimoosavi/SAYANJALI-BLOCKCHAIN/actions/workflows/production-validation.yml)
[![Build 1 C-1 Verification](https://github.com/SHalimoosavi/SAYANJALI-BLOCKCHAIN/actions/workflows/build1-c1-verification.yml/badge.svg?branch=main)](https://github.com/SHalimoosavi/SAYANJALI-BLOCKCHAIN/actions/workflows/build1-c1-verification.yml)
[![Go race and coverage](https://github.com/SHalimoosavi/SAYANJALI-BLOCKCHAIN/actions/workflows/audit-go-coverage.yml/badge.svg?branch=main)](https://github.com/SHalimoosavi/SAYANJALI-BLOCKCHAIN/actions/workflows/audit-go-coverage.yml)
[![BSL 1.1 draft](https://img.shields.io/badge/license-BSL%201.1-blue.svg)](LICENSE)

> **NOT PRODUCTION-READY. NOT MAINNET-READY. Test coins have no value.** This repository is not a wallet for real assets, a production network, or an investment product.

## Start here

- **[Quickstart](docs/QUICKSTART.md)** — build and test locally.
- [Documentation index](docs/README.md) — architecture, protocol notes, operations and verification records.
- [Contributing](CONTRIBUTING.md) — workflow and review expectations.
- [Security reporting](SECURITY.md) — report vulnerabilities privately.

## Vision and Principles

### Vision

The repository describes the long-term objective as a production-grade independent Layer-1 network supporting native transfers, staking, smart contract execution and interoperability with external chains. These are stated objectives, not claims that those capabilities are currently implemented or ready for production.

### Principles

- **Security:** signature verification, hash-chained blocks and authenticated difficulty are identified as core security mechanisms.
- **Transparency:** deterministic, auditable state transitions and an open codebase.
- **Modularity:** consensus, storage, validation and networking are separated behind interfaces.
- **Open architecture:** use of standard cryptographic primitives and avoidance of proprietary formats.

These principles summarize the repository's existing project overview and core-principles statements; they do not certify that every listed property is complete or production-ready.

## What is implemented on main

The following describes code present on the `main` branch; it is not a claim of production readiness or complete protocol activation.

- A Go node command at `cmd/syjd` with initialization, start, stop, status, peer listing and mining commands.
- Go implementation packages for blocks, transactions, chain validation, proof-of-work, mempool, peer-to-peer networking, node API, wallet primitives, genesis handling and local storage.
- A Go genesis operator utility at `cmd/syj-genesis`.
- A Python reference implementation with blockchain, transaction, wallet, mining, networking, API and CLI modules.
- Protocol-version-specific code and tests. The V1/V2/V3 labels do not mean every design feature is activated; consult the [protocol version matrix](docs/PROTOCOL_VERSION_MATRIX.md) and the source at the exact commit you are evaluating.

## Proposed or design-only work

- **Cosmos SDK + CometBFT is proposed, not shipped.** It is not the current node architecture.
- C-2 architecture and V3 design decisions remain subject to their documented review and approval gates. Design documents, helper packages or test material must not be interpreted as a final protocol decision or proof that the complete design is active.
- Further consensus, state architecture and production-readiness work is not promised by this README.

## Architecture at a glance

The diagram follows package imports in the Go implementation. The dashed Cosmos SDK + CometBFT box is proposed design only, not a dependency or shipped component.

![Go package architecture on main; dashed box is design only](assets/readme/architecture.svg)

## Illustrative chain flow

This is a conceptual illustration, not live network data, a protocol timing diagram or a claim about current peers.

![Illustrative block chain animation; not live network data](assets/readme/blockchain-animation.svg)

## Development quickstart

From a shell with Git and Go available:

```sh
git clone https://github.com/SHalimoosavi/SAYANJALI-BLOCKCHAIN.git
cd SAYANJALI-BLOCKCHAIN
go version
go run ./cmd/syjd help
go test ./...
```

The module requires Go 1.27 and pins toolchain Go 1.27.5 in `go.mod`. With Go's normal toolchain selection, it may download the pinned toolchain and dependencies. The exact local verification attempted for this documentation change is recorded in [QUICKSTART-VERIFICATION.md](docs/QUICKSTART-VERIFICATION.md). Android/Termux was not tested as part of this change.

## Roadmap

No dates or release commitments are implied.

- Improve developer documentation and reproducible local verification.
- Continue hardening the existing Go implementation and its operational boundaries.
- Improve compatibility evidence and clearly label historical, implemented and proposed behavior.
- Review future architecture proposals through explicit design and owner-approval gates.

## Contributing

Start with the [quickstart](docs/QUICKSTART.md), read [CONTRIBUTING.md](CONTRIBUTING.md), and open a focused pull request. Do not introduce consensus, monetary, genesis or protocol-encoding changes without explicit owner approval and a documented decision.

## Security

Do not publish vulnerabilities, credentials, private keys or wallet recovery material in public issues. Follow [SECURITY.md](SECURITY.md) for private reporting.

## License

The proposed [Business Source License 1.1](LICENSE) is source-available. This draft permits independent official SYJ network nodes and provides for conversion to Apache License 2.0. Other production use requires a commercial license. Rights clearance and legal review are pending. Earlier MIT versions remain under MIT. See [license history](LICENSE-HISTORY.md), [third-party notices](THIRD_PARTY_NOTICES.md) and [trademarks](TRADEMARKS.md).
