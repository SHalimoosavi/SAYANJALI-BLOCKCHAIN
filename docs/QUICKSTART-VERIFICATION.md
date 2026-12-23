# Quickstart verification record

This record covers the commands in [QUICKSTART.md](QUICKSTART.md), in the environment available for this documentation change. It is not a claim that the project tests passed locally.

## Environment

- GitHub repository visibility: public.
- Go module requirement: `go 1.27`; pinned toolchain: `go1.27.5`.
- Local container Go: `go version go1.23.2 linux/amd64`.
- GitHub DNS was unavailable from the execution container, so a fresh clone and local checkout of the exact branch could not be obtained.
- The repository's PR #61 head had successful GitHub Actions runs using Go 1.27.5; those are recorded separately below and are not local quickstart execution.

## Command results

| Command | Result |
|---|---|
| `git clone https://github.com/SHalimoosavi/SAYANJALI-BLOCKCHAIN.git` | **FAILED** — exact stderr: `fatal: unable to access 'https://github.com/SHalimoosavi/SAYANJALI-BLOCKCHAIN.git/': Could not resolve host: github.com` |
| `cd SAYANJALI-BLOCKCHAIN` | **NOT RUN** — clone failed; checkout directory was not created. |
| `go version` | **RAN** — exact output: `go version go1.23.2 linux/amd64`. This is below the repository's Go 1.27 requirement and Go 1.27.5 toolchain pin. |
| `go run ./cmd/syjd help` | **NOT RUN** — no repository checkout with the pinned toolchain. |
| `go test ./...` | **NOT RUN** — no repository checkout with the pinned toolchain. |

A Go test command attempted outside a module directory is not a project test and is not counted as verification.

## Platform coverage

- Android/Termux: **NOT RUN**.
- Windows: **NOT RUN**.
- macOS: **NOT RUN**.
- Linux with Go 1.27.5: **NOT RUN locally**.

## Existing CI evidence on the reused PR #61 head

These runs tested commit `af1c0bc3455681ef93292e5f883f87008e443547`, not the new visual-readme head:

- Build 1 C-1 Verification — run [51448933115](https://github.com/SHalimoosavi/SAYANJALI-BLOCKCHAIN/actions/runs/51448933115): success.
- Production Validation — run [51448933198](https://github.com/SHalimoosavi/SAYANJALI-BLOCKCHAIN/actions/runs/51448933198): success.
- Audit Go Race and Coverage — run [51448933069](https://github.com/SHalimoosavi/SAYANJALI-BLOCKCHAIN/actions/runs/51448933069): success.

These are historical baseline runs and do not verify this branch's documentation or SVG files. New PR checks must run against the new head.
