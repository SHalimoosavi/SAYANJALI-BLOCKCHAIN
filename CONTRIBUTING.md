# Contributing

SAYANJALI BLOCKCHAIN is a Layer-1 blockchain project in active development. It is not yet production-ready or mainnet-ready. Start with the [quickstart](docs/QUICKSTART.md), then use the [documentation index](docs/README.md) to locate the relevant implementation or design record.

## Workflow

1. Check open issues and pull requests before starting. Discuss broad changes with maintainers first.
2. Create a focused branch from the intended base. Do not stack unrelated changes.
3. Follow the conventions in the affected language and package. Add tests for behavior changes.
4. Run relevant checks using the versions pinned by the repository. Record exact commands, outputs and checks not run.
5. Open a pull request with scope, rationale, compatibility implications and verification evidence. Use draft status while work is incomplete.

## Protocol and safety boundaries

Do not silently change consensus, transaction validity, monetary rules, genesis, network identity or protocol encodings. Such changes require explicit owner approval and a documented decision. Do not treat a design proposal, helper package or test fixture as proof of protocol activation.

Never commit private keys, wallet recovery material, credentials, local databases or personal data. Report suspected vulnerabilities through [SECURITY.md](SECURITY.md), not public issues.

## Documentation and diagrams

Documentation must distinguish what is implemented on `main`, what is historical, and what remains proposed/design-only. Diagrams must match current source dependencies and clearly label unimplemented components. Do not use screenshots or badges to imply production readiness, security certification or performance guarantees.

## Review

Keep changes small and auditable. Preserve unrelated files and avoid generated churn. Maintainers determine acceptance and merge timing; opening a pull request does not imply approval.
