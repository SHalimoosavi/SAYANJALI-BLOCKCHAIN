# Developer quickstart

SAYANJALI BLOCKCHAIN is a Layer-1 blockchain project in active development. It is not yet production-ready or mainnet-ready. **NOT PRODUCTION-READY. NOT MAINNET-READY. Test coins have no value.** Do not use real funds or expose a node/API to the public internet.

## Prerequisites

- Git.
- Go with support for the module's `go 1.27` directive. The repository pins `toolchain go1.27.5` in [go.mod](../go.mod).
- A shell and internet access for a fresh clone, Go toolchain download (if needed) and Go modules.

No native compiler, C toolchain or platform-specific package manager is assumed by this Go quickstart. Go dependencies may still require platform support; the supported environment is determined by the actual source and CI.

## Clone and inspect

Run from the directory where you keep source checkouts:

```sh
git clone https://github.com/SHalimoosavi/SAYANJALI-BLOCKCHAIN.git
cd SAYANJALI-BLOCKCHAIN
go version
```

The Go toolchain should report Go 1.27.5. Go's automatic toolchain selection may download it when the local installation is older. If the download is unavailable, install the pinned toolchain before continuing.

## Run the node CLI help and tests

From the repository root:

```sh
go run ./cmd/syjd help
go test ./...
```

The help output lists the available `syjd` commands. The test command runs the Go module's test suite. It may download modules on first use.

## Python reference implementation

The Python code is a reference/oracle track. This Go quickstart does not install or start the Python API. Use the Python dependency lock file and the repository's Python test suite only when intentionally working on that reference implementation.

## After the quickstart

- Read the [documentation index](README.md).
- Review the [protocol version matrix](PROTOCOL_VERSION_MATRIX.md) before relying on version-specific behavior.
- Read [CONTRIBUTING.md](../CONTRIBUTING.md) before opening a pull request.
- Review [known issues](KNOWN_ISSUES.md) and [security policy](SECURITY.md).

This guide is for local development only. It is not a deployment, validator, public-node or wallet-custody guide.
