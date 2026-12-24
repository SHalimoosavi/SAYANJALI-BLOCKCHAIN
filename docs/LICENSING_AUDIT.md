# Licensing audit — preliminary, owner review required

**Status: incomplete; no licence change authorized.** This is a preliminary assessment, not legal advice or a clearance opinion. Do not relicense until ownership and dependency review is complete. Base: main at 080268eb (verify full SHA in branch history). PR #64 is separate and remains draft.

## Project
SAYANJALI BLOCKCHAIN is an actively developed Layer-1 project with a Go node, Python reference implementation and dashboard. It is not production-ready or mainnet-ready. V3 design proposals are not all implemented. See the version matrix and current code for scope.

## Ownership and history
The root LICENSE identifies SAYANJALI NEXUS PRIVATE LIMITED and limits its MIT grant to MVP source code, excluding names and logos. This is not proof of title to every file. The main-history API returned 392 commits: author names Syed Ali Hasan Moosavi (386), SHalimoosavi (1), MANayab (5). No Co-authored-by trailers were found in those commit messages; this does not prove absence of other contributors. MANayab authored merged PR #17 (SQLite explorer persistence), head 85adf0072683f71744d1ad93852b19e18dda75e1. Obtain the contributor's written authorization for the intended new terms or exclude/retain the original licensing for their contributions after counsel review. Commit identities are not proof of ownership.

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
Who owns pre-incorporation work and has it been assigned? Was MANayab's contribution covered by a signed agreement? Should independent operators and commercial node providers run freely? Is commercial licensing a goal, and for which services? Which jurisdiction and contributor agreement should govern? Review Indian copyright assignment formalities, AI-assisted work, trademark ownership and registration status, patent rights, and historic MIT grants. Do not implement until owner approval and legal clearance.
