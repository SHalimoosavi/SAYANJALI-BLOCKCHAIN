# Contributing

Start with the [quickstart](docs/QUICKSTART.md) and [documentation index](docs/README.md).

## Workflow

1. Check existing issues and PRs; discuss significant changes with maintainers first.
2. Create a short-lived branch from `main`. Keep changes focused.
3. Follow existing conventions and add tests for behavior changes.
4. Run relevant quickstart checks and report commands, results and checks not run.
5. Open a PR against `main` with a clear summary, verification and linked issue. Use draft status for incomplete work.

## Protocol boundaries

Do not silently change consensus, transaction validity, monetary rules, genesis, network identity or protocol encodings. These require explicit owner approval and a documented decision. Distinguish historical behavior, implemented behavior and proposals.

## Reporting

Use issue templates for ordinary bugs and documentation improvements. For vulnerabilities follow [SECURITY.md](SECURITY.md), not public issues. Follow the [code of conduct](CODE_OF_CONDUCT.md).

## Review

Keep PRs small, explain compatibility implications and provide reproducible evidence. Maintainers decide whether and when to merge. Never include credentials, private keys, local databases or generated secrets.
