# Licensing audit — preliminary, owner review required

**Status: incomplete; no licence change authorized.** This is a preliminary assessment, not legal advice or a clearance opinion. Do not relicense until ownership and dependency review is complete. Base: main at 080268eb (verify full SHA in branch history). PR #64 has since merged into main at b4f8944a7ae194ea68185501810e9770e91578b0.

## Project
SAYANJALI BLOCKCHAIN is an actively developed Layer-1 project with a Go node, Python reference implementation and dashboard. It is not production-ready or mainnet-ready. V3 design proposals are not all implemented. See the version matrix and current code for scope.

## Ownership and history
The root LICENSE identifies SAYANJALI NEXUS PRIVATE LIMITED and limits its MIT grant to MVP source code, excluding names and logos. This is not proof of title to every file. The main-history API returned 392 commits: author names Syed Ali Hasan Moosavi (386), SHalimoosavi (1), MANayab (5). No Co-authored-by trailers were found in those commit messages; this does not prove absence of other contributors. MANayab authored merged PR #17 (SQLite explorer persistence), head 85adf0072683f71744d1ad93852b19e18dda75e1. Signed authorization confirmed by the repository owner on 26 December 2026. The document is held by the owner and has not been inspected by the AI assistant. Scope and authority remain subject to legal verification before merge. Commit identities are not proof of ownership.

Prefer the company as holder of rights it actually owns, with founder credit separately. Obtain signed founder-to-company assignment covering existing works, rights, territory, duration, consideration and future work as appropriate under applicable law; verify employment, contractor and contributor agreements and board authority. Do not assert company ownership of unassigned work. Review AI-generated material, tool terms, human authorship and third-party provenance with counsel. No assumption that AI output is exclusively owned.

## Existing MIT grants
The repository has been publicly offered under MIT. A future change cannot withdraw MIT rights already granted for copies of previously licensed versions; recipients can continue to use, modify, distribute and fork them subject to the MIT conditions. Determine the exact last MIT commit at the actual transition. Inventory releases, tags, forks, packages and external copies before changing terms. Public GitHub visibility also permits viewing and forking under GitHub's terms; a new licence does not erase existing forks.

## Options (subject to counsel)
- Proprietary: reserve rights not expressly granted; commercial use, node operation and redistribution require permission where applicable. Not open source; poor default for independent node adoption. Public visibility is not secrecy.
- BSL 1.1: source-available, not open source; non-production use and modification/redistribution permitted under its terms, with additional production grants possible. Commercial use outside the grant needs a separate licence. Eventual GPL-compatible open-source conversion. Restrictions can deter operators.
- PolyForm: source-available, not OSI open source. Noncommercial limits commercial use; Small Business permits qualifying organizations; Shield restricts competition with the provider. Forking, redistribution and node operation depend on the specific grant. Definitions can be difficult for decentralized networks.
- AGPL-3.0: open source, commercial use and forks allowed; strong copyleft including applicable network interaction with modified versions. Optional commercial licensing requires sufficient rights in contributions. Can discourage proprietary integrations; not a ban on commercial nodes.
- Apache-2.0: open source, permissive commercial use, forks and nodes, with express patent grant and notice obligations. Good adoption, limited exclusivity.
- MIT: open source, permissive commercial use, forks and nodes with notice preservation; simple adoption but no express patent grant or commercial-use control.

Official texts: https://mariadb.com/bsl11/ ; https://polyformproject.org/licenses ; https://www.gnu.org/licenses/agpl-3.0.html ; https://www.apache.org/licenses/LICENSE-2.0 ; https://opensource.org/license/mit . BSL parameters and transition: https://mariadb.com/bsl-faq-adopting/ .

## Provisional recommendation
If independent node adoption is the priority, prefer AGPL-3.0 with an optional separately negotiated commercial licence, subject to title clearance. It permits commercial node operation and forks; copyleft is not a ban on competitors. Network obligations depend on how software is modified and used. Commercial dual licensing needs rights to all relevant contributions. Runner-up Apache-2.0 for lower adoption friction, with patent grant and no copyleft; staying MIT is also defensible. If commercial exclusivity is more important, consider BSL instead, but explicitly grant independent public-network node operation. Proposed BSL parameters for legal review only: Additional Use Grant allowing public-network node operation and associated non-custodial validation, with commercial hosted offerings separately licensed; Change Date four years after first public distribution of each version; Change License GPL-3.0-only. Define boundaries with counsel before adoption. BSL converts no later than its four-year rule; it cannot provide permanent exclusivity.

## Dependency and asset review — incomplete
go.mod directly lists secp256k1/v4 v4.4.1 and modernc.org/sqlite v1.60.1; indirect modules include go-humanize, uuid, go-isatty, go-strftime, bigfft, x/sys, modernc libc, mathutil and memory. Python requirements list FastAPI, Starlette, Uvicorn, Pydantic, SQLAlchemy, cryptography, requests, Typer, Rich, pytest and httpx. requirements.lock.txt repeats direct pins, not a full transitive lock. Dashboard package.json has no declared dependencies. This is NOT a dependency licence clearance: inspect each resolved version's own licence and bundled notices, Python extras and transitive wheels, Go module graph, build tools and generated distributions before choosing. Preserve all third-party licences; copyleft compatibility and patent terms require review. Do not assume root MIT overrides dependencies.

Asset package includes original logo JPG, generated SVG/PNG/GIF, Mermaid sources and generator. Verify logo ownership and source, AI generation terms, font embedding or external font use, stock assets and any copied code or images. No complete provenance clearance yet. Root licence expressly excludes brand rights.

## Outstanding audit
Full per-file source/header and copied-code review, dependency licence texts at exact resolved versions, all history refs and merged outside PRs, fork/tag/release/package inventory, and asset provenance remain to be completed. No assertion of zero forks, releases or third-party code. Main-history author counts are not an all-refs audit.

## Questions for owner and counsel
Who owns pre-incorporation work and has it been assigned? Counsel to confirm that the signed MANayab authorization's signatory, scope and date cover all MANayab contributions. Should independent operators and commercial node providers run freely? Is commercial licensing a goal, and for which services? Which jurisdiction and contributor agreement should govern? Review Indian copyright assignment formalities, AI-assisted work, trademark ownership and registration status, patent rights, and historic MIT grants. Do not implement until owner approval and legal clearance.


## Owner direction and audit progress

Owner requests BSL 1.1 for future production control, company as licensor subject to signed assignments, and founder attribution. No assignment or contributor permission is presumed. Do not change the licence until the outstanding audit is complete and counsel clears it.

### MANayab commit inventory (GitHub author search; main-indexed results)

- 9b1141b5e566cc2c38acfc95acd18d141f2f7fa9 — initial SQLite persistence; go.mod, go.sum, internal/explorer/model/model.go, internal/explorer/repository/repository.go, internal/explorer/repository/repository_test.go, internal/explorer/schema/001_initial.sql, internal/explorer/schema/migrations.go.
- be601b62e5bec425dc80756d8c90f7d0f9239326 — internal/explorer/repository/repository.go (remove impossible length checks).
- db42e7e7dd1b784c47c88f6bc37bfb0c8b1fab47 — internal/explorer/repository/repository.go (affected address lookup).
- 87b42368dae504148b2ac72593600592a339621b — internal/explorer/repository/repository_test.go.
- 85adf0072683f71744d1ad93852b19e18dda75e1 — internal/explorer/repository/repository_test.go.

The initial commit created all five listed internal/explorer files. Subsequent commits modify repository and test files. These are provenance candidates, not a line-by-line attribution of the current tree. Later edits, copied lines, all-ref author identities and surviving lines require blame/diff verification. Do not infer permission from a merge or from GitHub author metadata.

### BSL 1.1 legal parameters (proposal only)

MariaDB's official text and adopting FAQ permit an additional use grant that expands rights, and a GPL-compatible change licence. Apache License 2.0 is GPLv3-compatible (not GPLv2-compatible); confirm exact choice with counsel. The BSL text must otherwise remain unchanged. Conversion occurs on the earlier of the Change Date and the fourth anniversary of first publicly available distribution under BSL of that version. Maintain a version publication register. This is source-available, not open source before conversion. Existing MIT grants remain effective for previously distributed MIT copies.

Sources: https://mariadb.com/bsl11/ and https://mariadb.com/bsl-faq-adopting/ .

### Additional Use Grant alternatives — legal review required

A: You may use the Licensed Work for development, testing, evaluation and operation of non-production nodes. Production use requires a separate commercial license from the Licensor.

B: You may use the Licensed Work for development, testing, evaluation and operation of non-production nodes, and independently operate nodes on the official SYJ network, including validation and propagation. Other production use requires a separate commercial license from the Licensor.

These are proposals, not operative grants. Define official network, hosted services, paid RPC, custodial services, network identification and forks with counsel. B intentionally permits commercial operators to run qualifying nodes; do not imply all commercial node operation requires payment.

### Draft contributor permission request — counsel review, not executed

Dear contributor, SAYANJALI NEXUS PRIVATE LIMITED is reviewing the licensing of SAYANJALI BLOCKCHAIN. Please identify the contributions you own and any employer or third-party rights. We request a signed agreement permitting the company to reproduce, modify, distribute and license the identified contributions under BSL 1.1 and separately negotiated commercial terms, with attribution and existing MIT grants preserved. Please confirm whether you are authorized to grant these rights. No permission is assumed until a written agreement is signed. Counsel will prepare the final instrument.

### Draft founder assignment — counsel review, not executed

I, Syed Ali Hasan Moosavi, assign to SAYANJALI NEXUS PRIVATE LIMITED the copyright and associated rights that I own in the works specifically identified in the attached schedule, including rights to reproduce, adapt, distribute, communicate and license those works, worldwide for the full copyright term, subject to existing third-party rights and prior MIT grants. The parties shall specify consideration, effective date, identified works and any future-work arrangements in the executed instrument. Founder and author attribution is to be preserved where agreed. This draft does not transfer rights not owned by the assignor. Counsel must review applicable law, including Indian assignment formalities, consideration, duration, territory and non-exercise provisions, and company authorization before signature.

### Remaining clearance

All refs, tags, releases, forks, package distribution, exact surviving lines, third-party source and asset provenance, and exact dependency licence texts remain unverified. No license change has been made. Last MIT commit must be recorded at actual transition, not guessed. Block merge pending founder assignment, counsel review of the signed authorization, third-party permissions, grant approval and legal review.


## Owner decision and draft transition

Owner selects BSL 1.1, Option B, company licensor, four years per version, Apache 2.0. Signed authorization confirmed by the repository owner on 26 December 2026. The document is held by the owner and has not been inspected by the AI assistant. Counsel must verify scope and authority before merge. No document was inspected. Do not assume third-party rights are covered.

Draft LICENSE and notices are prepared for review, not an authorization to relicense third-party material. No program logic changed. The historical MIT license is preserved in docs/licenses/MIT-historical.txt. The final MIT commit remains to be determined at transition.

## Distribution inventory (GitHub API)

At the original inventory, main was 080268eb2ad7baaf2d6f019366e9d8f8d5237d47; PR #64 subsequently merged at b4f8944a7ae194ea68185501810e9770e91578b0. Inventory is historical and must be refreshed before transition. The tags endpoint returned these refs (object SHAs, not necessarily peeled commits):
- v0.1.0-mvp df0a7f3c11b1ae34cc35cb1e7b909f314c102ad0
- v0.2.0 d2af9ceab63d51bbf7d4700a46ed91d05a8244d6
- v0.2.1 cb59b002cc7c668769cfbdecd7bb373760623917
- v0.3.0 842986cbf8d076be2da2a86cfbe2a688f416f02a
- v0.3.1 a14b7e69830759776eec906cdf1dc039892c9907
- v0.4.0 74fbc5d95a751c3d11b6fc4bdbb1fec82c02de9d
- v0.9.3-security-remediation 0f288d4a8582089df2bd89103ca1bd733ee7cd32
- v0.9.5-security-state-hardening 4271a2bdc2e8252584a7551b2b94f3d40e1260bc
- v0.9.6-build1-c1 48643aca7d5b09814d5cf7c5c765136b3bd81c94
- v0.9.6-build1.1-c1 c3b61d9a0a249633a98ea9c04e143e9eecd3006a

Release list returned nine releases, no attached assets in returned records. GitHub source archives may still be distributed. Repository metadata reported two forks; fork listing was unavailable. Tags and releases require per-version license verification; branch listing was retrieved but full all-ref history and fork contents have not been audited. Do not interpret this inventory as proof that every historical artifact was MIT.

## Dependency audit progress

Go direct: secp256k1/v4 v4.4.1 (ISC, upstream module listing); modernc.org/sqlite v1.60.1 (upstream project reports BSD-3-Clause; verify exact version and bundled notices). SQLite upstream also reports embedded third-party material; inspect its version-specific LICENSE-3RD-PARTY and SBOM, not just the top-level license. Sources: https://pkg.go.dev/github.com/decred/dcrd/dcrec/secp256k1/v4@v4.4.1 and https://pkg.go.dev/modernc.org/sqlite@v1.60.1 .

Go indirect modules in go.mod: go-humanize, uuid, go-isatty, go-strftime, bigfft, x/sys, modernc libc, mathutil and memory. Python direct pins are in requirements.txt; requirements.lock.txt repeats these pins and is not a complete transitive lock. Exact-version license texts, Python transitives, bundled notices, asset provenance and historical dependency graphs remain to be verified. This is not a completed audit.

## Grant scope

Option B permits independent official-network node operation, including validation and propagation, even where that operation is production use. Other production uses require a commercial license. Counsel should define official network, hosted RPC, custodial services, forks and mixed-use deployments before publication. No network is represented as production-ready by this grant.

## Post-PR #64 reconciliation

PR #64 is merged. Its visual asset package is now part of the main baseline. The new assets, generator, fonts and source materials require provenance review; the merge does not establish ownership or permission to relicense them. The README visual layout and readiness warnings are retained in this draft. No legal clearance is implied. The historical MIT grant remains effective for previously distributed copies. Record the last MIT and first BSL publication only at an approved transition.

### Merge blocker — contributor authorization

Signed authorization confirmed by the repository owner on 26 December 2026. The document is held by the owner and has not been inspected by the AI assistant. Do not merge until counsel verifies scope and authority or approves a documented alternative. Historical MIT rights remain intact.

## 26 December 2026 — review record

Signed authorization confirmed by the repository owner on 26 December 2026. The document is held by the owner and has not been inspected by the AI assistant. No signature, personal details or document is included. Open item: counsel to confirm that its signatory, scope and date cover all MANayab contributions, including the five candidate hashes, BSL and commercial licensing rights, company beneficiary and any third-party claims. Owner confirmation is not independent verification.

### Proposed Additional Use Grant definition — not operative; counsel review
“Official SYJ Network” means the network identified by the pair of network ID and genesis identity in a versioned public registry published by SAYANJALI NEXUS PRIVATE LIMITED through its designated official repository. The registry must identify the encoding and derivation rules, exact identifiers, network class and effective version; no identifier is fixed by this draft. The company may publish or amend the registry only through its documented authorized approval process, with a dated, auditable release; changes apply prospectively and do not revoke rights already granted. A node qualifies only when configured to validate the registered production genesis and network ID and follow that network's published consensus rules. Independent operators, including commercial operators, may run qualifying nodes for validation and propagation. This grant does not itself authorize other production uses such as paid hosted RPC, custodial services, exchange or wallet products; separate permission is required to the extent those uses are not otherwise licensed. Non-production testnets are covered by the non-production grant, not by the production registry. Forks with a different genesis, network ID or consensus rules do not qualify under this grant; the BSL's other rights and existing MIT grants remain unaffected. An exchange or wallet operator may separately operate a qualifying node, but that does not extend the grant to its other services. Counsel must settle mixed-use boundaries and registry governance before adoption. No production identifier or V3 genesis value is approved here.

### Founder assignment — draft for counsel, not signed
Assignor: Syed Ali Hasan Moosavi. Assignee: SAYANJALI NEXUS PRIVATE LIMITED, acting through an authorized representative. Schedule each owned work by repository, commit, file and authorship; identify exclusions, pre-existing MIT grants and third-party material. Subject to verified title, assign the scheduled copyright and rights to reproduce, adapt, distribute, communicate, sublicense and commercially license worldwide for the full copyright term, subject to existing grants. Counsel to specify consideration, effective date, applicable law, non-exercise treatment, further assurances, attribution and any separately agreed future-work terms. No transfer of third-party rights or unowned material is implied. Obtain company authorization and signatures separately; this is not an executed assignment.

### Reproduction and outstanding evidence
The connector exposes file and history metadata but not git blame or a full local checkout. Owner to run the commands below in a clean clone of chore/relicense; counsel must review results. The five hashes above are author-search candidates, not proof of ownership or surviving lines.
```sh
git fetch origin --tags
git switch chore/relicense
git pull --ff-only
git log --all --format='%H %an <%ae>' --author=MANayab
git log --all --format='%H %an <%ae>' --author=MANayab --name-only
for f in internal/explorer/model/model.go internal/explorer/repository/repository.go internal/explorer/repository/repository_test.go internal/explorer/schema/001_initial.sql internal/explorer/schema/migrations.go go.mod go.sum; do
  git blame --line-porcelain HEAD -- "$f" > "/tmp/$(echo "$f" | tr / _).blame"
done
git tag -l
gh release list --repo SHalimoosavi/SAYANJALI-BLOCKCHAIN --limit 1000
gh api --paginate repos/SHalimoosavi/SAYANJALI-BLOCKCHAIN/forks
go list -m -json all > /tmp/syj-go-modules.json
python -m pip freeze --all > /tmp/syj-python-environment.txt
python -m pip inspect > /tmp/syj-python-inspect.json
```
Use a clean environment matching the project's supported Python version and install requirements first; pip output describes that environment, not necessarily every historical distribution. For each resolved Go module inspect its downloaded version's LICENSE and NOTICE and bundled third-party files; for each Python distribution inspect the exact wheel's dist-info licenses and notices, including uvicorn standard extras and platform markers. Record versions, hashes, license text, obligations and compatibility in THIRD_PARTY_NOTICES.md; do not infer compatibility from package names. Check historical release artifacts and external packages separately. Asset owner must supply source files, creation records, font licenses and any stock/AI tool terms for logo, images and copied code. No provenance or dependency clearance is asserted without that evidence.

## 26 December 2026 — scope and verification update

Main at fce2e441929c42b02b47360df385e856f8744e5b was already merged into this branch; no new merge needed. README retains the Shiphue badge. No program logic changed.

PR #60 (draft, docs/v3-genesis-identity-audit, d688b74957e1adfbcb2bc2be913b53c78fb7f986) proposes V3 genesis commitment and derived network identity; it is not an approved production genesis. The proposed registry depends on a finalized identity scheme (including #60 if V3 is adopted), not on that draft being merged today. No mainnet exists. Before any production designation, publish the canonical genesis bytes or artifact, hash algorithm and expected hash, network ID derivation, consensus version and activation, and signed registry release in the official repository. Verify the node's computed genesis hash and network ID against the release and its consensus rules. Company-authorized maintainers publish; company approval and an auditable, dated release are required for prospective changes. A changed genesis or ID requires a new registry entry, not silent replacement. Counsel and owner must approve governance, signing authority, mixed-use boundaries and wording; no grant change is authorized by this proposal.

Proposed treatment: non-production testnets under the non-production grant; commercial operators may independently validate and propagate on the registered official network. Paid hosted RPC, exchange, wallet and custody services are not automatically granted by node permission; separately license production services where required. Operators may run a qualifying node without extending that permission to their other products. Forks with different identity or consensus rules do not qualify for the official-network grant; other BSL rights and prior MIT grants remain intact. Whether incidental RPC, monitoring, third-party access or a compatible fork counts as a separate production service remains open for counsel and owner.

The founder assignment above is an unsigned lawyer-review draft, not an executed transfer. Schedule and consideration remain to be completed by the parties and counsel. No private authorization document is attached.

### Additional verification commands
Run on a full clone; these commands are instructions, not completed checks:
```sh
git fetch origin --tags
git switch chore/relicense
git pull --ff-only
git log --all --format='%H %an <%ae>' --author=MANayab
for c in 9b1141b5e566cc2c38acfc95acd18d141f2f7fa9 be601b62e5bec425dc80756d8c90f7d0f9239326 db42e7e7dd1b784c47c88f6bc37bfb0c8b1fab47 87b42368dae504148b2ac72593600592a339621b 85adf0072683f71744d1ad93852b19e18dda75e1; do git show --format=fuller --stat "$c"; done
git tag -l
gh release list --limit 1000
gh api --paginate repos/SHalimoosavi/SAYANJALI-BLOCKCHAIN/forks
go list -m -json all > /tmp/syj-go-modules.json
python -m pip inspect > /tmp/syj-python-inspect.json
go test ./...; go vet ./...; go build ./...
python -m pytest -q
python asset-package/source/build.py
\# Inspect exact dependency LICENSE/NOTICE files, release archives, package registries and asset source records separately.
```

## Founder copyright assignment — final draft for counsel (UNSIGNED)

**Assignor:** Syed Ali Hasan Moosavi. **Assignee:** SAYANJALI NEXUS PRIVATE LIMITED, by its duly authorized representative. Effective date and consideration: to be completed by counsel before execution.

Subject to the completed and signed Schedule A, the Assignor assigns to the Assignee all copyright owned by the Assignor in the scheduled works, including the exclusive rights to reproduce, adapt, translate, distribute, communicate to the public and license or sublicense those works, in all media, worldwide, for the full remaining copyright term, subject to existing licences and third-party rights. The Assignee may enforce assigned rights to the extent permitted by law. No right not owned by the Assignor is transferred. Prior MIT grants remain unaffected. No trademark, patent, third-party or future-work rights are assigned unless expressly identified and agreed in writing.

The parties will execute reasonable further instruments to give effect to this assignment. Attribution and any moral rights are subject to applicable law and the terms agreed by the parties. Counsel must settle consideration, non-exercise provisions, applicable law, execution formalities, authority and any required stamping before signature. No warranty of title beyond rights actually owned is implied by this draft.

**Schedule A (to be completed before execution):** identify each work, repository, commit or file range, authorship and evidence of ownership; exclude third-party material and identify prior grants. Do not sign with an empty schedule.

Assignor signature/date: __________________

For the company, authorized representative / authority / signature / date: __________________

**Status: unsigned; not an executed assignment.** Counsel and the parties must complete the schedule and legal terms before execution.


## External verification record — 26 December 2026

See [LICENSING_VERIFICATION.md](LICENSING_VERIFICATION.md) for results reported by another assistant against commit `67773a7`, not independently rerun here. The Go checks used a temporary reduced go.mod and excluded the explorer repository; the race detector was not run. Link checks excluded package-relative documentation paths. Dependency detection was automated and requires human review. All items under **Still open** in that report remain open; this record is not legal clearance or a full test pass of the repository. No grant change is authorized.

### Verification evidence scope

The linked [verification report](LICENSING_VERIFICATION.md) was supplied by the owner and records another assistant's checks at `67773a7` on 26 December 2026, not checks rerun by this assistant. Its Go results used a temporary reduced go.mod; the explorer repository was not built or tested. The reported blame counts and MIT tags are historical evidence, not legal clearance. The report's **Still open** items remain open: five Go module licences, explorer build/test, full licence and notice texts, counsel review of certifi MPL-2.0 obligations, asset provenance, forks and published packages. No item is closed by attaching the report.

## Supplied verification report — evidence status

[LICENSING_VERIFICATION.md](LICENSING_VERIFICATION.md) records another assistant's results on commit `67773a7`, not checks rerun in this update. The Go checks used a reduced temporary module and excluded `internal/explorer/repository`; the race detector was not run. Link checks excluded package-relative documentation paths. Licence detection is automated and requires human review. The report's **Still open** items all remain open: five Go module licences, explorer build/test, full licence and notice texts, counsel review of certifi MPL-2.0 obligations, asset provenance, forks and published packages. No legal clearance is asserted.
