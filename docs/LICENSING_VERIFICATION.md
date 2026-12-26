# Licensing verification results

Run on 26 December 2026 against commit `67773a7` of `chore/relicense`, on Linux, Python 3.12.3 and Go 1.27.5.
This is an engineering check, not legal advice.

## Tests and checks

| Check | Result |
|---|---|
| `python -m pytest -q` (from `requirements.lock.txt`) | 262 passed, 2 warnings |
| `go test`, 31 package directories | 24 packages passed, 7 reported no test files |
| `go build`, `go vet`, same directories | No errors (build noted test-only directories) |
| `internal/explorer/repository` | **Not built or tested**: `modernc.org` and `golang.org` were unreachable |
| Race detector | Not run |
| `python asset-package/source/build.py` | Completed; output in a temporary directory |
| Relative Markdown links and image paths | 103 checked, 0 broken (package-relative paths in `asset-package/documentation/` excluded) |

The Go run used a temporary copy whose `go.mod` listed only `secp256k1`; the repository was not changed.
The pytest run left an untracked `database/*.db-journal` file behind.

## Surviving lines attributed to MANayab (`git blame`)

| File | Lines |
|---|---|
| `internal/explorer/repository/repository.go` | 1466 |
| `internal/explorer/repository/repository_test.go` | 1177 |
| `internal/explorer/schema/001_initial.sql` | 99 |
| `internal/explorer/model/model.go` | 76 |
| `internal/explorer/schema/migrations.go` | 53 |
| `go.sum` | 50 |
| `go.mod` | 16 |

## Tags carrying the MIT `LICENSE`

`v0.1.0-mvp`, `v0.2.0`, `v0.2.1`, `v0.3.0`, `v0.3.1`, `v0.4.0`, `v0.9.3-security-remediation`,
`v0.9.5-security-state-hardening`, `v0.9.6-build1-c1`, `v0.9.6-build1.1-c1`.
GitHub release assets, forks and published packages were not checked.

## Dependency licences

"Detected" is an automated text match on the installed licence files and needs human review.

| Ecosystem | Package | Version | Declared | Detected |
|---|---|---|---|---|
| Python | annotated-doc | 0.0.7 | MIT | MIT |
| Python | annotated-types | 0.8.0 | MIT | MIT |
| Python | anyio | 4.16.0 | MIT | MIT |
| Python | certifi | 2026.11.20 | Mozilla Public License 2.0 (MPL 2.0) | MPL-2.0 |
| Python | cffi | 2.1.1 | MIT-0 | MIT |
| Python | charset-normalizer | 3.5.3 | MIT | MIT |
| Python | click | 8.5.1 | BSD-3-Clause | BSD |
| Python | cryptography | 50.0.0 | Apache-2.0 OR BSD-3-Clause | Apache-2.0, BSD, unrecognised |
| Python | fastapi | 0.141.1 | MIT | MIT |
| Python | greenlet | 3.5.6 | MIT AND PSF-2.0 | MIT, PSF-2.0 |
| Python | h11 | 0.16.0 | MIT License | MIT |
| Python | httpcore | 1.0.9 | BSD-3-Clause | BSD |
| Python | httptools | 0.9.0 | MIT | MIT |
| Python | httpx | 0.28.1 | BSD License | BSD |
| Python | idna | 3.22 | BSD-3-Clause | BSD |
| Python | iniconfig | 2.3.1 | MIT | MIT |
| Python | markdown-it-py | 4.4.0 | MIT License | MIT |
| Python | mdurl | 0.1.2 | MIT License | MIT |
| Python | packaging | 26.4 | Apache-2.0 OR BSD-2-Clause | Apache-2.0, BSD, unrecognised |
| Python | pluggy | 1.7.0 | MIT License | MIT |
| Python | pycparser | 3.12 | BSD-3-Clause | BSD |
| Python | pydantic | 2.13.4 | MIT | MIT |
| Python | pydantic_core | 2.46.4 | MIT | MIT |
| Python | Pygments | 2.21.1 | BSD-2-Clause | BSD |
| Python | pytest | 9.0.3 | MIT | MIT |
| Python | python-dotenv | 1.2.5 | BSD-3-Clause | BSD |
| Python | PyYAML | 6.0.5 | MIT License | MIT |
| Python | requests | 2.33.0 | Apache Software License | Apache-2.0 |
| Python | rich | 15.0.0 | MIT License | MIT |
| Python | shellingham | 1.5.4 | ISC License (ISCL) | ISC |
| Python | SQLAlchemy | 2.0.50 | MIT | MIT |
| Python | starlette | 1.3.1 | BSD-3-Clause | BSD |
| Python | typer | 0.26.3 | MIT | MIT |
| Python | typing-inspection | 0.4.5 | MIT | MIT |
| Python | typing_extensions | 4.16.0 | PSF-2.0 | PSF-2.0 (matcher also hit "GPL" wording inside the PSF text) |
| Python | urllib3 | 2.8.1 | MIT | MIT |
| Python | uvicorn | 0.48.0 | BSD-3-Clause | BSD |
| Python | uvloop | 0.24.0 | Apache Software License | Apache-2.0, MIT |
| Python | watchfiles | 1.3.0 | MIT License | MIT |
| Python | websockets | 17.4 | BSD-3-Clause | BSD |
| Go | github.com/decred/dcrd/dcrec/secp256k1/v4 | v4.4.1 | - | ISC |
| Go | github.com/dustin/go-humanize | v1.0.1 | - | MIT |
| Go | github.com/google/uuid | v1.6.0 | - | BSD |
| Go | github.com/mattn/go-isatty | v0.0.24 | - | MIT |
| Go | github.com/ncruces/go-strftime | v1.0.0 | - | MIT |
| Go | github.com/remyoudompheng/bigfft | v0.0.0-20230129092748-24d4a6f8daec | - | BSD |
| Go | golang.org/x/sys | v0.48.0 | - | NOT CHECKED (source unreachable) |
| Go | modernc.org/sqlite | v1.60.1 | - | NOT CHECKED (source unreachable) |
| Go | modernc.org/libc | v1.77.1 | - | NOT CHECKED (source unreachable) |
| Go | modernc.org/mathutil | v1.7.1 | - | NOT CHECKED (source unreachable) |
| Go | modernc.org/memory | v1.12.1 | - | NOT CHECKED (source unreachable) |

## Still open

- Licences of `golang.org/x/sys` and the four `modernc.org` modules. Run `go mod download -json <module>@<version>` and read the `LICENSE` in the reported directory.
- Build and test `internal/explorer/repository` with network access.
- Full licence and notice texts in `THIRD_PARTY_NOTICES.md`.
- `certifi` is MPL-2.0; counsel should confirm the notice obligations.
- Asset provenance, forks and published packages.
