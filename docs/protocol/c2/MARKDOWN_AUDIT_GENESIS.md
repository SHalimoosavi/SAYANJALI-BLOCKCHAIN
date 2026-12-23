# Markdown audit inventory

Baseline: `df4377a60b8d8d251702e4d1981cb4904442a51d` (build2a-c2-design). Recursive tree returned untruncated; 139 Markdown files. Each baseline file was fetched and searched for the targeted stale-decision patterns. This is a targeted wording scan, not a line-by-line proof of all protocol claims. Historical V1/V2 and explicitly superseded material are retained. No non-Markdown files audited.

Search expression (case insensitive):

```text
D6\\.2.*provisional|provisional.*D6\\.2|self.?transfer.*(?:open|specif|TBD)|nonce.*(?:open|specif|TBD)|(?:transaction.?ID|tx.?id).*(?:set|required)
```

Also reviewed the targeted spec, security, status and C-2 documents for context; the expression can miss cross-line or differently worded claims. The security state-root document contained a stale D6.2 statement, fixed here. No V1/V2 rules changed. Checked means fetched and pattern-scanned, not independently verified against implementation. No baseline file was inaccessible in this scan. New files are listed separately.

| File | Status |
|---|---|
| `CHANGELOG.md` | Checked |
| `COMMIT_INSTRUCTIONS.md` | Checked |
| `GITHUB_WORKFLOW.md` | Checked |
| `MANIFEST.md` | Checked |
| `PHASE10_1_MANIFEST.md` | Checked |
| `PHASE10_1_VALIDATION_REPORT.md` | Checked |
| `PHASE10_PROVENANCE.md` | Checked |
| `PHASE3_IMPLEMENTATION_REPORT.md` | Checked |
| `PHASE5.2_P2P_WIRE_PROTOCOL_FREEZE.md` | Checked |
| `PHASE5_GO_CORE.md` | Checked |
| `PHASE5_REMEDIATION_REPORT.md` | Checked |
| `PHASE7A_BUILD_MANIFEST.md` | Checked |
| `PHASE7_ADDRESS_INDEPENDENT_BUILD_MANIFEST.md` | Checked |
| `PHASE9_2_VALIDATION_REPORT.md` | Checked |
| `PHASE9_3_VALIDATION_REPORT.md` | Checked |
| `PHASE9_5_MANIFEST.md` | Checked |
| `PHASE9_5_VALIDATION_REPORT.md` | Checked |
| `PHASE9_VALIDATION_REPORT.md` | Checked |
| `PROJECT_STATUS.md` | Checked |
| `README.md` | Checked |
| `README_PHASE9_3.md` | Checked |
| `REMEDIATION_SUMMARY.md` | Checked |
| `REVIEW_CHECKLIST.md` | Checked |
| `ROADMAP.md` | Checked |
| `SECURITY_STATUS.md` | Checked |
| `SETUP_TERMUX.md` | Checked |
| `TESTING.md` | Checked |
| `TROUBLESHOOTING.md` | Checked |
| `build/CHANGES.md` | Checked |
| `build/EVIDENCE.md` | Checked |
| `docs/ADR/0001-python-reference-go-production.md` | Checked |
| `docs/ADR/0002-protocol-preservation.md` | Checked |
| `docs/ADR/0003-protocol-test-vectors.md` | Checked |
| `docs/ADR/0004-native-syj-monetary-representation.md` | Checked |
| `docs/ADR/0005-maximum-supply-enforcement.md` | Checked |
| `docs/ADR/0006-state-transition-architecture.md` | Checked |
| `docs/ADR/0007-production-p2p-architecture.md` | Checked |
| `docs/ADR/0008-protocol-versioning.md` | Checked |
| `docs/ADR/0009-genesis-governance.md` | Checked |
| `docs/ADR/0010-testnet-strategy.md` | Checked |
| `docs/ADR/0011-production-p2p-wire-protocol.md` | Checked |
| `docs/ARCHITECTURE_BASELINE.md` | Checked |
| `docs/HANDOVER.md` | Checked |
| `docs/KNOWN_ISSUES.md` | Checked |
| `docs/MIGRATION_STRATEGY.md` | Checked |
| `docs/PHASE10_2_DASHBOARD.md` | Checked |
| `docs/PHASE10_4_COMMAND_CENTER.md` | Checked |
| `docs/PRODUCTIONIZATION_STATE.md` | Checked |
| `docs/PRODUCTION_READINESS.md` | Checked |
| `docs/PROTOCOL_BASELINE.md` | Checked |
| `docs/PROTOCOL_GAPS.md` | Checked |
| `docs/PROTOCOL_VERSION_MATRIX.md` | Checked |
| `docs/ROADMAP_MASTER.md` | Checked |
| `docs/SECURITY.md` | Checked |
| `docs/TEST_MATRIX.md` | Checked |
| `docs/adr/ADR-009-state-root.md` | Checked |
| `docs/adr/ADR-010-pos-bft.md` | Checked |
| `docs/adr/ADR-011-validator-lifecycle.md` | Checked |
| `docs/adr/ADR-012-consensus-runtime.md` | Checked |
| `docs/adr/ADR-013-network-identifier.md` | Checked |
| `docs/audit/PHASE2_DOC_DRIFT.md` | Checked |
| `docs/audit/REPOSITORY_TREE_9502979.md` | Checked |
| `docs/consensus/phase10-400-block-regression.md` | Checked |
| `docs/decisions/address-checksum.md` | Checked |
| `docs/decisions/confirmation-policy.md` | Checked |
| `docs/decisions/genesis-package-integration.md` | Checked |
| `docs/decisions/monetary-emission.md` | Checked |
| `docs/decisions/transaction-fees.md` | Checked |
| `docs/decisions/v1-retirement.md` | Checked |
| `docs/decisions/wallet-backup-recovery.md` | Checked |
| `docs/genesis/GENESIS_VERIFICATION.md` | Checked |
| `docs/genesis/PRODUCTION_GENESIS_CONFIGURATION.md` | Checked |
| `docs/genesis/TOKENOMICS.md` | Checked |
| `docs/operations/phase9-launch-gates.md` | Checked |
| `docs/phase6/AUDIT.md` | Checked |
| `docs/phase6/CORRECTIVE_PATCH_01.md` | Checked |
| `docs/phase6/CORRECTIVE_PATCH_02.md` | Checked |
| `docs/phase6/NODE_ARCHITECTURE.md` | Checked |
| `docs/phase6/OPERATIONS.md` | Checked |
| `docs/phase6/RECOVERY.md` | Checked |
| `docs/phase6/SECURITY.md` | Checked |
| `docs/phase6/STATUS.md` | Checked |
| `docs/phase6/STORAGE.md` | Checked |
| `docs/phase6/TESTNET.md` | Checked |
| `docs/phase7/FINAL_ADDRESS_BINDING.md` | Checked |
| `docs/phase7/GENESIS_STATE_INTEGRATION.md` | Checked |
| `docs/phase7/INTEGRATION_STATUS.md` | Checked |
| `docs/phase7/MULTISIG_CUSTODY.md` | Checked |
| `docs/phase7/VESTING_SCHEDULE.md` | Checked |
| `docs/phase8/ADR-008-V2-CONSENSUS.md` | Checked |
| `docs/phase8/NETWORK_ID_SPEC.md` | Checked |
| `docs/phase8/PHASE8.1_IMPLEMENTATION.md` | Checked |
| `docs/phase8/V2_REPLAY_PROTECTION.md` | Checked |
| `docs/phase8/V2_TESTING.md` | Checked |
| `docs/phase8/V2_TRANSACTION_SPEC.md` | Checked |
| `docs/protocol/V3_DECISIONS.md` | Checked |
| `docs/protocol/c2/ACCEPTANCE_MATRIX.md` | Checked |
| `docs/protocol/c2/BUILD2B_CONTRACT.md` | Checked |
| `docs/protocol/c2/BUILD2B_PLAN.md` | Checked |
| `docs/protocol/c2/CONSISTENCY_REPORT.md` | Checked |
| `docs/protocol/c2/DESIGN.md` | Checked |
| `docs/protocol/c2/DESIGN_FREEZE_REPORT.md` | Checked |
| `docs/protocol/c2/FOUNDER_DECISION_RECONCILIATION.md` | Checked |
| `docs/protocol/c2/INSPECTION.md` | Checked |
| `docs/protocol/c2/OWNER_DECISIONS.md` | Checked |
| `docs/protocol/c2/PROTOCOL_AMBIGUITIES.md` | Checked |
| `docs/protocol/c2/TEST_VECTORS.md` | Checked |
| `docs/security/consensus-hardening.md` | Checked |
| `docs/security/dependency-security.md` | Checked |
| `docs/security/external-audit-plan.md` | Checked |
| `docs/security/merkle-protocol-amendment.md` | Checked |
| `docs/security/p2p-authentication-model.md` | Checked |
| `docs/security/phase10-runtime-validation.md` | Checked |
| `docs/security/phase9-3-protocol-amendments-proposed.md` | Checked |
| `docs/security/phase9-3-remediation-matrix.md` | Checked |
| `docs/security/phase9-5-remediation-matrix.md` | Checked |
| `docs/security/phase9-5-runtime-verification.md` | Checked |
| `docs/security/state-root-specification.md` | Fixed |
| `docs/security/state-validation-architecture.md` | Checked |
| `docs/spec/block-spec.md` | Checked |
| `docs/spec/consensus-spec.md` | Checked |
| `docs/spec/fee-spec.md` | Checked |
| `docs/spec/genesis-spec.md` | Checked |
| `docs/spec/governance-spec.md` | Checked |
| `docs/spec/phase10-prototype-contract.md` | Checked |
| `docs/spec/protocol-overview.md` | Checked |
| `docs/spec/staking-spec.md` | Checked |
| `docs/spec/state-transition-spec.md` | Checked |
| `docs/spec/transaction-spec.md` | Checked |
| `docs/spec/validator-spec.md` | Checked |
| `docs/threat-model/phase9-threat-model.md` | Checked |
| `docs/verification/OWNER_VERIFICATION_RUNBOOK.md` | Checked |
| `evidence/phase10_1/400-block-run-a-report.md` | Checked |
| `evidence/phase10_1/README.md` | Checked |
| `evidence/phase9_5/README.md` | Checked |
| `protocol/SYJ_PROTOCOL_SPEC.md` | Checked |
| `protocol/p2p-wire-spec.md` | Checked |
| `protocol/test-vectors/README.md` | Checked |
| `scripts/phase9_5/README.md` | Checked |
| `docs/protocol/c2/V3_GENESIS_IDENTITY.md` | New proposal |
| `docs/protocol/c2/MARKDOWN_AUDIT_GENESIS.md` | New inventory |

## Scope and limits

No claim of exhaustive semantic review, implementation conformance, cross-client execution, or verification of every unchanged match. In particular, broad nonce/ID matches in historical reports and locked-rule summaries are not themselves contradictions. The new genesis proposal requires founder approval and independent review.
