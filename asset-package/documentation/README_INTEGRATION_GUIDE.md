# README integration guide

Paths below are relative to the package root. After copying `assets/` into the repository as `assets/brand/`, replace `assets/` with `assets/brand/`.

## Section order and placement

### 1. Title and warning

```markdown
![SAYANJALI BLOCKCHAIN banner: Layer-1 project in active development, not production-ready](assets/banners/readme-banner.png)
```

### 2. Status

```markdown
![Development status: what is on main, not ready, and not implemented](assets/infographics/development-status.png)
```

### 3. How it works

```markdown
![How the blockchain works: sign, collect, mine, link](assets/infographics/how-it-works.png)
```

### 4. Architecture

```markdown
![Go packages on main; Cosmos SDK and CometBFT shown dashed as design only](assets/diagrams/high-level-architecture.png)
```

### 5. Transaction lifecycle

```markdown
![Conceptual transaction path: sign, submit, mempool, mine, validate, store](assets/diagrams/transaction-lifecycle.png)
```

### 6. Block validation

```markdown
![Block validation checks](assets/diagrams/block-validation.png)
```

### 7. Animation (one only)

```markdown
![Animation of blocks linking into a chain; conceptual](assets/animations/chain-growth.gif)
```

### 8. Testing

```markdown
![Verification steps defined in CI](assets/infographics/testing-verification.png)
```

### 9. Roadmap

```markdown
![Roadmap directions with no dates](assets/infographics/roadmap.png)
```

Then Quickstart, Contributing, Security and License as in the current README.

## Responsive presentation

```html
<p align="center">
  <picture>
    <source media="(max-width: 600px)" srcset="assets/diagrams/architecture-mobile.png">
    <img src="assets/diagrams/high-level-architecture.png" alt="Go node architecture" width="100%">
  </picture>
</p>
```

GitHub may not honour width media queries everywhere; check on a phone.

## Badges

Keep the repository's live GitHub Actions badges. The SVG badges here are static labels only and include no test or build result.

## Mermaid for direct inclusion

```mermaid
%% Conceptual transaction lifecycle
flowchart LR
  A[Sign] --> B[Submit] --> C[Mempool] --> D[Mine] --> E[Validate] --> F[Store and relay]
```

```mermaid
%% Block validation; a failure at any check rejects
flowchart TD
  A[Candidate block] --> B{Index and parent hash}
  B --> C{Timestamp rules}
  C --> D{Issuance remains}
  D --> E{Difficulty and proof of work}
  E --> F{Transactions and state}
  F -->|all pass| G[Persist]
  G --> H{More accumulated work?}
  H -->|yes| I[New active tip]
  H -->|no| J[Kept as side branch]
  F -->|any check fails| X[Reject]
```

```mermaid
%% Proof-of-work mining
flowchart TD
  A[Required difficulty] --> B[Assemble block]
  B --> C[Try a nonce]
  C --> D{Hash meets difficulty?}
  D -->|no| C
  D -->|yes| E[Validate and accept]
```

## Documentation only

Use node, storage, P2P, chain-selection, protocol-version, codebase and developer-workflow graphics under `docs/`, not the main README. Upload the social preview in repository Settings.
