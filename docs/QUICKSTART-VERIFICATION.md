# Quickstart verification

Baseline: `1a39892e5610e07f4c837c258479eea515dcd9ee`. Linux container without GitHub DNS access. This is a limited environment check, not a successful test of main.

| Quickstart command | Result |
|---|---|
| `git clone https://github.com/SHalimoosavi/SAYANJALI-BLOCKCHAIN.git` | Failed: could not resolve host: github.com |
| `cd SAYANJALI-BLOCKCHAIN` | Not run: clone failed |
| `git status --short` | Not run: no checkout |
| `go version` | Ran: `go version go1.23.2 linux/amd64` (below required version) |
| `go run ./cmd/syjd help` | Not run against main: no checkout or required toolchain |
| `go test ./...` | Not run against main: no checkout or required toolchain |
| `python3.12 -m venv .venv` | Not run: no checkout; Python 3.12 availability not verified |
| `. .venv/bin/activate` | Not run: no environment |
| `python -m pip install -r requirements.lock.txt` | Not run: no checkout |
| `python -m pytest -q` | Not run: no checkout |

Default Python reports `Python 3.13.5`; Git reports `git version 2.47.3`. A separate `go test ./...` attempt outside the repository returned `pattern ./...: directory prefix . does not contain main module or its selected dependencies`; this is not a project test result.

Run the quickstart on a connected checkout with the pinned toolchain before treating it as verified. [TEST_MATRIX.md](TEST_MATRIX.md) records historical CI evidence, not a substitute for this check.
