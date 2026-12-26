# Third-party notices — draft

Third-party components retain their own licenses; this project does not relicense them. This inventory is incomplete and is not clearance for distribution.

Go direct dependencies: github.com/decred/dcrd/dcrec/secp256k1/v4 v4.4.1; modernc.org/sqlite v1.60.1. See go.mod for indirect dependencies and go.sum for checksums.

Python direct dependencies: see requirements.txt and requirements.lock.txt. The latter is a pinned direct list, not a complete transitive lock. Obtain exact-version license texts, transitive dependency notices and asset provenance before release. Do not remove upstream notices.

## Review status — 26 December 2026

Not a complete bill of materials. Exact-version license texts and bundled notices have not been inspected; no compatibility conclusion is made. Do not replace upstream terms with BSL or Apache terms. Review both the proposed BSL and the eventual Apache 2.0 change license, including any combined distribution and patent obligations.

Go versions declared in go.mod:
- github.com/decred/dcrd/dcrec/secp256k1/v4 v4.4.1
- modernc.org/sqlite v1.60.1
- github.com/dustin/go-humanize v1.0.1
- github.com/google/uuid v1.6.0
- github.com/mattn/go-isatty v0.0.24
- github.com/ncruces/go-strftime v1.0.0
- github.com/remyoudompheng/bigfft v0.0.0-20230129092748-24d4a6f8daec
- golang.org/x/sys v0.48.0
- modernc.org/libc v1.77.1
- modernc.org/mathutil v1.7.1
- modernc.org/memory v1.12.1

These are declared requirements, not a verified complete resolved graph. Inspect go list -m -json all, go.sum and each exact module's LICENSE, NOTICE and bundled third-party files. Python direct pins and uvicorn standard extras are in requirements.txt; resolve platform-specific transitives in a clean environment and inspect each installed distribution's license files and notices. Record license texts, versions, source, obligations and any incompatibilities before distribution. Asset generator dependencies (CairoSVG and Pillow) and their native libraries also require inventory. No license clearance is asserted.
