# SAYANJALI BLOCKCHAIN test matrix

## Evidence baseline

Repository: `SHalimoosavi/SAYANJALI-BLOCKCHAIN`

Commit: `9502979638e48a43519360a3215eca2cb84e6ce9`

Recorded GitHub Actions runs:
- [Production Validation run 36946492832](https://github.com/SHalimoosavi/SAYANJALI-BLOCKCHAIN/actions/runs/36946492832)
- [Build 1 C-1 Verification run 36946492867](https://github.com/SHalimoosavi/SAYANJALI-BLOCKCHAIN/actions/runs/36946492867)

## Go production-track suite

Runner: Ubuntu 24.04, Linux amd64. Toolchain: Go 1.27.1.

| Check | Result | Evidence |
|---|---|---|
| Exact Go toolchain | PASS | Job prints `go version go1.27.1 linux/amd64` |
| `gofmt` | PASS | Build 1 C-1 workflow |
| `go vet ./...` | PASS | Production Validation |
| `go build ./...` | PASS | Production Validation |
| `go test ./...` | PASS | 18 test-bearing packages report `ok` |
| `go test -race ./...` | PASS | 18 test-bearing packages report `ok` |
| `govulncheck ./...` | PASS at baseline run date | Output: No vulnerabilities found |
| `staticcheck ./...` | PASS at baseline run date | Production Validation job completed |
| `gosec ./...` | PASS | 51 files, 9,560 lines, 22 `nosec` annotations, 0 issues |
| Go coverage | NOT PRODUCED | Baseline workflows did not generate a coverage profile |

The standard Go test output did not record an aggregate individual-test count. This matrix reports package outcomes and does not invent a test-case count.

The race detector ran on the GitHub-hosted Linux amd64 runner. The earlier Android/ARM64 limitation does not apply to this CI run.

## Python reference suite

Runner: Ubuntu 24.04, Python 3.12.

| Check | Result | Evidence |
|---|---|---|
| Dependency installation | PASS | `pip install -r requirements.lock.txt` |
| `pytest -q` | PASS | 262 passed, 2 warnings |
| `compileall` | PASS | `python -m compileall -q .` |
| `pip-audit` | PASS | No known vulnerabilities found |
| Bandit | PASS WITH WARNINGS | Two B104 `nosec` annotations in `config/settings.py`; no failed findings |

## Dependency clarification: ecdsa

The current GitHub baseline does not import the Python `ecdsa` package. `blockchain/wallet.py` uses `cryptography` for SECP256K1. Neither current requirements manifest declares `ecdsa`, and the Phase 9.3 remediation record documents its removal and migration to `cryptography`.

Adding `ecdsa` would reintroduce a dependency intentionally removed by the project. The missing-`ecdsa` failure from the earlier audit came from a separately uploaded older Python archive, not this GitHub baseline. No dependency change is appropriate.

## Historical counts and drift

Older README and TESTING.md values (195, 231, 244 and 262) refer to different repository snapshots or execution contexts. They must not be presented as interchangeable counts.

The current baseline Python result is 262 passed, 2 warnings. The Go result is reported by package because the CI output did not emit an aggregate test-case count.

## Coverage workflow

The audit coverage workflow was first executed on Go 1.27.1 as required for this audit. After the vulnerability recheck at that time, its configuration was moved to Go 1.27.4. That setting was later superseded by the December 2026 Go 1.27.5 security update. It executes:

- `go test -race -coverprofile=coverage.out ./...`
- `go tool cover -func=coverage.out`
- upload the coverage profile as a workflow artifact.

The first coverage run completed successfully; its 52.6% aggregate result and artifact are recorded above.

## Subsequent Go vulnerability recheck (2026-11-12)

A later Go 1.27.1 PR validation run failed at `govulncheck ./...`:

- [Production Validation run 43134361620](https://github.com/SHalimoosavi/SAYANJALI-BLOCKCHAIN/actions/runs/43134361620)
- Go job: `130905980200`
- Result: 11 Go standard-library vulnerability findings, plus 2 package and 2 module findings for which the scanner did not identify a call path from this code.
- Fixed toolchain versions reported include Go 1.27.2, 1.27.3 and 1.27.4; GO-2026-6859 requires Go 1.27.4.

The earlier 2026-10-02 clean scan is historical evidence, not the current security status. PR #26 proposes moving the pinned toolchain and exact CI checks to Go 1.27.4. The upgrade is not considered verified until its CI run passes.

## Go coverage result

The first exact Go 1.27.1 race+coverage run completed successfully:

- [Audit Go Race and Coverage run 43134996150](https://github.com/SHalimoosavi/SAYANJALI-BLOCKCHAIN/actions/runs/43134996150)
- [Coverage artifact](https://github.com/SHalimoosavi/SAYANJALI-BLOCKCHAIN/actions/runs/43134996150/artifacts/13906812432)
- Exact runtime: `go version go1.27.1 linux/amd64`
- `go test -race -coverprofile=coverage.out ./...`: PASS
- Aggregate statement coverage: **52.6%**

Notable package coverage from that run: chain 64.3%, node 57.9%, P2P 75.4%, P2P node 62.3%, security 75.6%, state commitment 97.0%, storage 59.6%, tokenomics 60.2%, transaction 31.2%, consensus 15.8%, block 38.9%.

At that time, the workflow was updated to Go 1.27.4 for future runs after the Go 1.27.1 scan found standard-library vulnerabilities. The Go 1.27.1 result above remains the exact requested baseline measurement; the later Go 1.27.5 remediation is documented below.

## Historical Go 1.27.4 security maintenance verification (2026-11)

PR #26 completed successfully:

- [Production Validation run 43135610714](https://github.com/SHalimoosavi/SAYANJALI-BLOCKCHAIN/actions/runs/43135610714)
- [Build 1 C-1 Verification run 43135610683](https://github.com/SHalimoosavi/SAYANJALI-BLOCKCHAIN/actions/runs/43135610683)

On Go 1.27.4, the following all passed: `go test ./...`, `go vet ./...`, `go build ./...`, `go test -race ./...`, `govulncheck ./...`, `staticcheck ./...` and `gosec ./...`.

The gosec directory-permission warning was addressed with a narrowly scoped, justified G302 annotation: the identity directory is deliberately owner-only mode 0700; directories require owner execute permission, so 0600 is not a valid secure directory mode.

The Go 1.27.4 update is verified on its PR branch but is not yet merged into main. Other audit PRs based on main may continue to show a govulncheck failure until this toolchain PR is merged and their merge refs use the patched toolchain.

A second run using the updated Go 1.27.4 workflow also passed:

- [Go 1.27.4 race+coverage run 43135467742](https://github.com/SHalimoosavi/SAYANJALI-BLOCKCHAIN/actions/runs/43135467742)
- [Coverage artifact](https://github.com/SHalimoosavi/SAYANJALI-BLOCKCHAIN/actions/runs/43135467742/artifacts/13906434142)
- Exact runtime: `go version go1.27.4 linux/amd64`
- Race+coverage: PASS
- Aggregate statement coverage: **51.6%**

The two successful runs reported 52.6% (Go 1.27.1) and 51.6% (Go 1.27.4). The cause of the difference has not been isolated; do not treat coverage as a deterministic release metric until this variance is investigated. In the Go 1.27.4 run, package coverage included: chain 63.3%, consensus 17.0%, node 57.6%, transaction 30.3%, tokenomics 60.2%, storage 59.6%, state commitment 94.4%, and P2P 75.4%. Several packages including wallet, protocol and genesisconfig reported 0.0% statement coverage.


## Current Go 1.27.5 security remediation (2026-12)

The latest PR #34 merge-ref Production Validation run used Go 1.27.4 and failed at `govulncheck ./...` (run 49883185890). The scanner identified four reachable standard-library advisories: GO-2026-7052, GO-2026-7051, GO-2026-7049, and GO-2026-7038. Each advisory's fixed version is Go 1.27.5. The same scan reported two additional package-level findings without identifying them in the default summary; the updated CI scan uses `govulncheck -show verbose ./...` so their package paths and advisory IDs can be reviewed rather than inferred.

The official Go 1.27.5 release (2026-12-08) includes security fixes to `encoding/json`, `encoding/json/v2`, `mime`, `mime/multipart`, and `net/http`. The repository keeps the Go module language directive at `go 1.27` and pins the toolchain at `go1.27.5`. The three Go workflows and `build/VALIDATE.sh` are aligned to that toolchain. No dependency upgrade is planned: the module has one direct dependency and the reported scan summary lists zero vulnerable required modules.

Verification status for this remediation must be taken from the exact-head GitHub Actions runs linked in PR #34. A passing local or dashboard-only test is not evidence that the Go security gate passed. Historical Go 1.27.4 results above remain historical and do not establish the current security state.
