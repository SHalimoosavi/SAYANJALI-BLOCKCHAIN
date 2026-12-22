# Owner Verification Runbook

This runbook exists so that anyone can reproduce the owner verification required before PR #33 can leave draft.

## Scope

This procedure verifies build integrity and consensus determinism only. It is not a security audit or a production-readiness certification.

## Toolchain

| Source | Declared version |
|---|---|
| go.mod | go 1.27, toolchain go1.27.5 |
| PR #33 description | Go 1.27.4, Linux/arm64 |
| docs/consensus/phase10-400-block-regression.md | go1.27.1 |

Use Go 1.27.4 for PR #33 owner-verification evidence and Go 1.27.5 for baseline verification. Never substitute one for the other. Check the actual selected toolchain before each run; automatic toolchain selection may otherwise change it.

## Procedure

Run in a clean checkout of the exact commit under verification. Capture literal output and exit codes for every command. Run the build and test steps separately for each required toolchain.

1. Record the operating system and kernel.

```sh
uname -a
```

2. Record the architecture; the PR #33 owner run requires Linux/arm64.

```sh
uname -m
```

3. Record the selected Go toolchain version.

```sh
go version
```

4. Record the exact commit under test.

```sh
git rev-parse HEAD
```

5. Record working-tree status.

```sh
git status --short
```

6. Record the full build result.

```sh
go build ./...
```

7. Record the vet result.

```sh
go vet ./...
```

8. Record the CLI package test result.

```sh
go test ./cmd/syjd
```

9. Record the chain package test result.

```sh
go test ./internal/chain
```

10. Record the node package test result.

```sh
go test ./internal/node
```

11. Record the P2P package test result.

```sh
go test ./internal/p2pnode
```

12. Record the storage package test result.

```sh
go test ./internal/storage
```

13. Record the repeated race-enabled concurrency test result.

```sh
go test -race -count=20 ./internal/node -run '^TestConcurrentMineCannotCommitAfterFatalFlip$'
```

## Determinism comparison

Run the Phase 10.1 harness twice independently on the same commit and configuration, using separate disposable output directories. The runner deletes its output directory before running; use only dedicated disposable paths, never a directory containing other data.

```sh
bash scripts/phase10_1/run_400_block.sh /tmp/syj-l02-run-a
bash scripts/phase10_1/run_400_block.sh /tmp/syj-l02-run-b
```

Compare the deterministic consensus fields between the two blocks.jsonl files: block hashes, timestamps, difficulty, cumulative work, state roots and Merkle roots. Exclude mining, validation and other timing measurements. Retain both JSONL files and both report.md files, along with the comparison result and exit codes. See docs/consensus/phase10-400-block-regression.md for the recorded reproducibility criteria.

## Required evidence package

- [ ] Commit SHA
- [ ] OS
- [ ] Architecture
- [ ] Go version
- [ ] Build log
- [ ] Vet log
- [ ] Per-package test logs
- [ ] Race log
- [ ] Both 400-block reports
- [ ] Both JSONL files
- [ ] Comparison result
- [ ] All exit codes

## Reporting rule

Mark a step PASS only when its literal command output and exit code are attached. Record any step not executed as NOT VERIFIED with the reason.

Nothing in this runbook authorizes a merge.
