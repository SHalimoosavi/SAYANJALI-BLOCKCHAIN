# Phase 9.3 Dependency Security

## Go

- Historical Phase 9.3 baseline: Go 1.23.2 local environment / Go 1.23.x CI; the initial remediation targeted Go 1.27.1.
- Historical maintenance update: Go 1.27.4 was used in November 2026 and passed the then-current security scan. That result does not cover later advisories.
- Current target: Go 1.27.5, released 2026-12-08 with security fixes to `encoding/json`, `mime`, `mime/multipart`, and `net/http`.
- PR #34's 2026-12-16 merge-ref scan on Go 1.27.4 identified reachable standard-library advisories GO-2026-7052, GO-2026-7051, GO-2026-7049, and GO-2026-7038, all fixed in Go 1.27.5. It also reported two package-level findings that require verbose output to identify exactly.
- Required closure evidence: exact-head `govulncheck -show verbose ./...` and successful Production Validation using Go 1.27.5, with no unresolved reachable findings.

## Python

CVE-2024-23342 affected the `ecdsa` Python dependency used by the reference wallet/P2P identity. Phase 9.3 removes the `ecdsa` package from the dependency graph and migrates those Python cryptographic operations to the maintained `cryptography` package. Signatures remain raw R||S secp256k1 values and are normalized to low-S.

No statement of zero vulnerabilities is made until `pip-audit` executes against the locked dependency graph.

## Dependency locking

`requirements.lock.txt` records the tested dependency versions. CI installs this file and runs `pip-audit`. Hash pinning/SBOM publication remains a follow-on supply-chain gate.
