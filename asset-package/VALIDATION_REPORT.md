# Validation report

## Totals

Files: 153. gif: 4, jpg: 1, md: 7, mmd: 14, png: 27, py: 1, svg: 99.
SVG count includes editable copies in `source/svg/`.

## Results

- Missing catalog targets: 0.
- Broken image paths in integration guide: 0.
- Byte-identical duplicate PNG/GIF files: 0.
- Logo copy identical to the upload: True.
- Mermaid: 7 of 7 files rendered with mermaid-cli 11.16.0. GitHub's renderer version may differ.
- SVG: 99 parsed as XML and rendered; 0 failures.

### PNG and GIF

| File | Size | KB | Frames | Loop |
|---|---|---|---|---|
| assets/animations/block-assembly-static.png | 800×300 | 34 | 1 | - |
| assets/animations/chain-growth-static.png | 800×260 | 23 | 1 | - |
| assets/animations/hero-chain-static.png | 800×270 | 34 | 1 | - |
| assets/animations/transaction-propagation-static.png | 800×280 | 34 | 1 | - |
| assets/banners/logo-lockup.png | 640×160 | 34 | 1 | - |
| assets/banners/project-identity-wide.png | 1280×240 | 64 | 1 | - |
| assets/banners/project-overview.png | 1200×440 | 47 | 1 | - |
| assets/banners/readme-banner.png | 1280×360 | 86 | 1 | - |
| assets/diagrams/architecture-mobile.png | 432×782 | 43 | 1 | - |
| assets/diagrams/block-structure.png | 816×782 | 61 | 1 | - |
| assets/diagrams/block-validation.png | 1200×462 | 59 | 1 | - |
| assets/diagrams/chain-selection.png | 816×462 | 55 | 1 | - |
| assets/diagrams/consensus-mining.png | 816×462 | 53 | 1 | - |
| assets/diagrams/developer-workflow.png | 1200×462 | 57 | 1 | - |
| assets/diagrams/high-level-architecture.png | 1200×462 | 64 | 1 | - |
| assets/diagrams/node-architecture.png | 1200×462 | 58 | 1 | - |
| assets/diagrams/p2p-network.png | 1200×462 | 64 | 1 | - |
| assets/diagrams/state-storage.png | 816×462 | 52 | 1 | - |
| assets/diagrams/transaction-lifecycle.png | 1200×462 | 64 | 1 | - |
| assets/infographics/codebase-overview.png | 1200×462 | 54 | 1 | - |
| assets/infographics/development-status.png | 1200×302 | 42 | 1 | - |
| assets/infographics/how-it-works.png | 816×462 | 48 | 1 | - |
| assets/infographics/protocol-versions.png | 1200×302 | 42 | 1 | - |
| assets/infographics/roadmap.png | 816×462 | 57 | 1 | - |
| assets/infographics/testing-verification.png | 1200×462 | 62 | 1 | - |
| assets/social-preview/github-social-preview.png | 1280×640 | 109 | 1 | - |
| assets/social-preview/project-identity-card.png | 600×340 | 56 | 1 | - |
| assets/animations/block-assembly.gif | 800×300 | 44 | 23 | infinite |
| assets/animations/chain-growth.gif | 800×260 | 14 | 5 | infinite |
| assets/animations/hero-chain.gif | 800×270 | 47 | 36 | infinite |
| assets/animations/transaction-propagation.gif | 800×280 | 56 | 36 | infinite |

## Known limitations

- The supplied logo is a 100×100 JPEG with a white background. A vector or high-resolution transparent original would improve the banners and social preview.
- SVG text uses system fonts, so widths vary slightly; PNGs were rendered with Inter.
- Wide diagrams have small text on phones; use `architecture-mobile`.
- Not tested on GitHub itself. Project tests were not run, so no test status is claimed.
- Banners embed the logo as base64 raster data.

## README integration review (PR #64)

- Checked the new root README's relative file and directory references against the branch's recursive Git tree: all 41 resolved (excluding in-page anchors and external URLs).
- Reviewed the README against the protocol version matrix, Go block header, V3 constructor and validation code, protocol constants, quickstart, license and workflow definitions. Diagrams remain simplified illustrations, not executable specifications.
- The generator now reads the checked-in logo and writes to a fresh temporary directory. Its execution and regenerated output have not been verified in this review environment.
- GitHub light/dark and phone-width rendering, GIF motion and Mermaid rendering on GitHub remain unverified. Earlier validation results above are from the original package generator, not rerun in this review.
- CI results are per commit; see PR checks for current status. No passing result is asserted here.
