# SAYANJALI BLOCKCHAIN

**Experimental research and development — not production- or mainnet-ready.**

An independent Layer-1 blockchain project by SAYANJALI NEXUS PRIVATE LIMITED, built around the native SYJ asset. The Go node is the production-track implementation; Python is the reference/oracle for compatibility and regression work, not a production network API.

## Start here

- [Developer quickstart](docs/QUICKSTART.md)
- [Documentation index](docs/README.md)
- [Contributing](CONTRIBUTING.md)
- [Security reporting](SECURITY.md)
- [Code of conduct](CODE_OF_CONDUCT.md)

## Repository map

- `cmd/syjd`, `internal/`: Go node and implementation.
- `cmd/syj-genesis`: genesis tooling.
- `blockchain/`, `api/`, `cli/`: Python reference implementation.
- `docs/`: specifications, decisions, operations and verification records.
- `.github/workflows/`: automated validation.

## Current scope

The current PoW track is experimental and transitional. V1 is historical compatibility behavior; V2 provides a protocol foundation; V3 activates only a subset of the proposed design. Consult the [version matrix](docs/PROTOCOL_VERSION_MATRIX.md) before assuming a feature is active. Proposed designs are not shipped features.

See [known issues](docs/KNOWN_ISSUES.md), [productionization state](docs/PRODUCTIONIZATION_STATE.md) and the [test matrix](docs/TEST_MATRIX.md) for baseline-specific evidence. Do not use this software with real funds or production infrastructure. Consensus, genesis, monetary and protocol changes require explicit owner approval.

## License

See the existing [LICENSE](LICENSE) for terms and scope, including its trademark notice.
