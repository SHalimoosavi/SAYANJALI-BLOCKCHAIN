# SAYANJALI BLOCKCHAIN

<p align="center">
  <img src="asset-package/assets/banners/readme-banner.png" alt="SAYANJALI BLOCKCHAIN — Layer-1 project in active development" width="100%">
</p>

SAYANJALI BLOCKCHAIN is a Layer-1 blockchain project in active development, maintained by SAYANJALI NEXUS PRIVATE LIMITED, with a Go node and a Python reference implementation.

[![Production Validation](https://github.com/SHalimoosavi/SAYANJALI-BLOCKCHAIN/actions/workflows/production-validation.yml/badge.svg?branch=main)](https://github.com/SHalimoosavi/SAYANJALI-BLOCKCHAIN/actions/workflows/production-validation.yml)
[![Build 1 C-1 Verification](https://github.com/SHalimoosavi/SAYANJALI-BLOCKCHAIN/actions/workflows/build1-c1-verification.yml/badge.svg?branch=main)](https://github.com/SHalimoosavi/SAYANJALI-BLOCKCHAIN/actions/workflows/build1-c1-verification.yml)
[![Go race and coverage](https://github.com/SHalimoosavi/SAYANJALI-BLOCKCHAIN/actions/workflows/audit-go-coverage.yml/badge.svg?branch=main)](https://github.com/SHalimoosavi/SAYANJALI-BLOCKCHAIN/actions/workflows/audit-go-coverage.yml)
[![BSL 1.1 draft](https://img.shields.io/badge/license-BSL%201.1-blue.svg)](LICENSE)

> **NOT PRODUCTION-READY. NOT MAINNET-READY.**
>
> Test coins have no value. Do not use real funds or expose development services to untrusted networks. This repository is not an investment product or a wallet for real assets.

## Contents

[Status](#project-status) · [Architecture](#architecture) · [Lifecycle](#transaction-lifecycle) · [Versions](#protocol-versions) · [Quickstart](#quickstart) · [Verification](#testing-and-verification) · [Roadmap](#roadmap)

[Quickstart](docs/QUICKSTART.md) · [Documentation](docs/README.md) · [Security](SECURITY.md) · [Contributing](CONTRIBUTING.md)

## Project status

| Category | Scope |
| --- | --- |
| Implemented | Go node CLI, chain validation, proof of work, mempool, peer networking, node API, wallet primitives, genesis tooling and local storage; Python reference implementation. |
| Proposed / design | Cosmos SDK and CometBFT integration; further V3 state and protocol design, subject to owner approval. |
| Not implemented | Deterministic BFT finality, staking and smart contracts. The current V3 constructor does not activate the proposed authenticated state tree or production fee model. |

These are development capabilities, not a readiness assessment. Consult the [version matrix](docs/PROTOCOL_VERSION_MATRIX.md), [known issues](docs/KNOWN_ISSUES.md) and [productionization state](docs/PRODUCTIONIZATION_STATE.md) for scope and limitations.

## How it works

The following is a conceptual overview: a wallet signs a transaction, nodes collect pending transactions, miners perform proof of work, and blocks link to their parents. Validation rules depend on the active protocol version.

![Conceptual flow from signed transactions through the mempool and mining to linked blocks](asset-package/assets/infographics/how-it-works.png)

## Architecture

The Go implementation separates node orchestration, networking, chain validation, consensus, state and storage. The diagram is a simplified component view, not an exact import graph. Cosmos SDK and CometBFT are proposed only; they are not shipped components.

![High-level Go node architecture with proposed Cosmos SDK and CometBFT separated](asset-package/assets/diagrams/high-level-architecture.png)

<details>
<summary>Additional architecture views</summary>

### Node components

![Simplified grouping of node API, networking, mempool, chain and storage](asset-package/assets/diagrams/node-architecture.png)

### Peer-to-peer networking

![Peer message categories for handshake, discovery, synchronization and propagation](asset-package/assets/diagrams/p2p-network.png)

### State and storage

![Local journal, block records, replay and checkpoints; authenticated state trees are design work](asset-package/assets/diagrams/state-storage.png)

### Chain selection

![Validation and accumulated-work chain selection](asset-package/assets/diagrams/chain-selection.png)

</details>

## Transaction lifecycle

The lifecycle below is illustrative. Exact validation and transaction rules vary by protocol version. Acceptance does not imply deterministic finality.

![Conceptual transaction lifecycle from signing through submission, mining, validation and storage](asset-package/assets/diagrams/transaction-lifecycle.png)

### Block validation

Candidate blocks are checked against their parent and the applicable protocol rules. A failed check rejects the block. The diagram summarizes the checks; consult the implementation for exact ordering and version-specific behavior.

![Block checks covering position, timestamp, reward, difficulty, proof of work and transactions](asset-package/assets/diagrams/block-validation.png)

<p align="center">
  <img src="asset-package/assets/animations/chain-growth.gif" alt="Conceptual animation of blocks linking into a chain; not live network data" width="80%">
</p>

*Conceptual animation only; not live network data or a timing representation.*

## Protocol versions

| Version | Current scope |
| --- | --- |
| V1 | Historical compatibility and legacy chain validation. |
| V2 | Explicit network identity, nonce-bearing transactions and V2 mempool/state validation. |
| V3 | C-1 timestamp rules, clock-independent replay tests and opt-in solo/bootstrap mining, disabled by default. Inherits the V2 economic/state model. |

V3 is not the full proposed V3 design. A separate V3 transaction signing format, authenticated state commitment and production fee model are not activated by the current constructor. Versions are not interchangeable. See the [protocol version matrix](docs/PROTOCOL_VERSION_MATRIX.md) and [V3 decisions](docs/protocol/V3_DECISIONS.md).

<details>
<summary>Protocol version visual reference</summary>

![Protocol versions and their current scope](asset-package/assets/infographics/protocol-versions.png)

</details>

## Quickstart

For local development only. Install Git and Go with support for the module's Go 1.27 directive. The repository pins Go 1.27.5; automatic toolchain selection and module downloads may require internet access.

```sh
git clone https://github.com/SHalimoosavi/SAYANJALI-BLOCKCHAIN.git
cd SAYANJALI-BLOCKCHAIN
go version
go run ./cmd/syjd help
go test ./...
```

The help command lists available node commands. The test command runs the Go module tests. See the [developer quickstart](docs/QUICKSTART.md) for prerequisites and scope. The Python reference implementation has a separate dependency lock and test suite.

## Repository layout

| Path | Purpose |
| --- | --- |
| [cmd/](cmd/) | Node CLI, genesis utility and verification commands |
| [internal/](internal/) | Go node, chain, consensus, state, storage, networking and related packages |
| [pkg/protocol/](pkg/protocol/) | Shared protocol constants and types |
| [blockchain/](blockchain/) | Python reference implementation |
| [api/](api/) and [cli/](cli/) | Python reference API and CLI |
| [docs/](docs/) | Documentation, specifications, decisions and verification records |
| [.github/workflows/](.github/workflows/) | Automated verification and project workflows |
| [asset-package/](asset-package/) | Visual assets, editable sources and integration notes |

## Testing and verification

The [Production Validation workflow](.github/workflows/production-validation.yml) defines Go tests, vet, builds, race checks and static analysis, plus Python tests and checks. Other workflows cover C-1 verification and Go race/coverage. The badges above link to **main-branch** workflow results, not a guarantee for this branch or a production certification.

See the [test matrix](docs/TEST_MATRIX.md) and [quickstart verification record](docs/QUICKSTART-VERIFICATION.md) for recorded evidence and scope.

![Testing and verification workflow overview; not a report of passing results](asset-package/assets/infographics/testing-verification.png)

## Roadmap

No dates or release commitments are implied.

- Improve developer documentation and reproducible local verification.
- Continue hardening the Go implementation and its operational boundaries.
- Improve compatibility evidence and distinguish historical, implemented and proposed behavior.
- Review future architecture proposals through documented design and owner-approval gates.

See the [master roadmap](docs/ROADMAP_MASTER.md) and [productionization state](docs/PRODUCTIONIZATION_STATE.md). Historical phase records may describe older plans.

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md) and the [quickstart](docs/QUICKSTART.md). Keep changes focused and provide verification evidence. Consensus, monetary, genesis, network identity and protocol-encoding changes require explicit owner approval and a documented decision.

## Security

Report vulnerabilities privately through [SECURITY.md](SECURITY.md). Do not publish private keys, recovery material, credentials or vulnerability details in public issues or pull requests. Do not expose development services to untrusted networks.

## License and trademarks

The proposed [Business Source License 1.1](LICENSE) is source-available, not open source before conversion. This draft permits independent official SYJ network nodes and provides for conversion to Apache License 2.0. Other production use requires a commercial license. Rights clearance and legal review are pending. Earlier MIT versions remain under MIT. See [license history](LICENSE-HISTORY.md), [third-party notices](THIRD_PARTY_NOTICES.md) and [trademarks](TRADEMARKS.md).

[![Shiphue Discovery Score](https://shiphue.com/api/badge/sayanjali-blockchain.svg)](https://shiphue.com/projects/sayanjali-blockchain?ref=badge)

---

**SAYANJALI NEXUS PRIVATE LIMITED**  
Founder and Managing Director: Syed Ali Hasan Moosavi
