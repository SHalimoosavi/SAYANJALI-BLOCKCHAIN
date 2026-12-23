# Developer quickstart

Experimental local development only. Install Git and the Go toolchain pinned in [go.mod](../go.mod) (Go 1.27.5). A fresh checkout needs internet access for toolchain and module downloads.

## Get the source

```sh
git clone https://github.com/SHalimoosavi/SAYANJALI-BLOCKCHAIN.git
cd SAYANJALI-BLOCKCHAIN
git status --short
go version
```

A clean checkout normally has no status output. Confirm the Go version meets the module requirements.

## Inspect and test

```sh
go run ./cmd/syjd help
go test ./...
```

The help command lists node subcommands. Tests may take time and download dependencies. See [test matrix](TEST_MATRIX.md) for historical CI evidence, not a guarantee for your checkout.

## Optional Python reference checks

Use Python 3.12 and an isolated environment. On POSIX shells:

```sh
python3.12 -m venv .venv
. .venv/bin/activate
python -m pip install -r requirements.lock.txt
python -m pytest -q
```

On Windows, activate using the shell-appropriate script in `.venv\Scripts\`. Python is the reference/oracle, not the production node API.

## Next steps

Read the [documentation index](README.md), [version matrix](PROTOCOL_VERSION_MATRIX.md) and [contribution guide](../CONTRIBUTING.md). For node operations see [Phase 6 operations](phase6/OPERATIONS.md); check applicable version and limitations first. Do not use real funds or publish credentials.

See [quickstart verification](QUICKSTART-VERIFICATION.md) for the checks attempted during onboarding documentation work.
