# Engineering Command Center — Phase 10.4

## Product direction

The dashboard is a static, read-only engineering operations view for the public SAYANJALI BLOCKCHAIN repository. It separates repository evidence from live blockchain-node telemetry. It does not imply node connectivity or mainnet readiness.

## Information architecture

1. Overview — overall API state, last verified time, freshness, API allowance and key repository metrics.
2. Repository health — default branch, main commit, observed check runs, branch facts and recent commit activity.
3. Delivery activity — open pull requests and workflow runs, with filters and on-demand detail retrieval.
4. Security evidence — code-scanning and Dependabot alert endpoints, requested only when an operator opens the relevant action.
5. Protocol maturity — repository-backed capability register with explicit implementation states and source links.

The persistent NOT MAINNET-READY warning is retained.

## Brand system

The header and compact overview commit strip use dashboard/sayanjali-logo.png on a white rounded tile. dashboard/favicon.svg uses the same local PNG on a white rounded tile.

The navy, gold and leaf-green design tokens are visually matched to the uploaded brand artwork and centralised in one stylesheet. Red is reserved for warnings and failures. No neon glow, remote fonts, CSS imports or third-party runtime dependencies are used.

## GitHub API request budget

A manual or scheduled dashboard refresh issues no more than eight HTTP requests:

- Repository metadata
- Main branch latest commit
- First page of branches (100)
- First page of open pull requests (30)
- First page of open issues (100)
- First page of workflow runs (12)
- First page of main commits (14)
- Check runs for the latest main commit (only when that commit is returned)

The seven base requests run in parallel; the eighth check-run request is conditional on a known main commit. There are no automatic retries inside a refresh. This keeps the request budget deterministic.

Pull-request checks/reviews/base comparison, workflow jobs, code-scanning alerts and Dependabot alerts are requested only after an operator asks for those details. These on-demand actions are separate from scheduled refreshes.

The default automatic refresh interval is 15 minutes. Operators can choose 30 minutes or disable automatic refresh.

## Caching and rate limits

- ETags and response bodies are persisted in browser localStorage, with an in-memory cache for the current page.
- The last successful dashboard snapshot is persisted separately.
- A snapshot younger than five minutes is restored without issuing a network refresh after reload.
- Conditional requests use If-None-Match; a 304 response validates and advances the snapshot verification timestamp without replacing the stored response body.
- 403/429 rate-limit responses are not retried automatically. Retry-After and X-RateLimit-Reset are used when supplied.
- The last good snapshot is retained after partial failures. Failed sources are shown as unavailable; missing data is not converted to a zero count.
- If browser storage is disabled or full, the dashboard continues with in-memory operation.

No GitHub token, authorization header, backend credential or secret is embedded in the frontend.

## Accessibility and responsive behaviour

- Mobile-first layout with a compact sticky header, collapsible navigation and a 320px minimum viewport width.
- Explicit 360px responsive breakpoint, stacked cards and bounded table/label content.
- Semantic landmarks, skip link, labelled filters, keyboard focus indicators and status/error announcements.
- Reduced-motion preferences disable nonessential transitions.
- Statuses use labels and not colour alone.

## Verification

The dashboard test suite covers the API host/path allowlist, ETag persistence, 304 handling, rate-limit stop behaviour, eight-request refresh budget, on-demand details, snapshot persistence, logo/favicon local paths, design contracts and UI rendering.

Browser screenshots and live visual QA must be recorded separately from automated test results. GitHub Pages deployment remains restricted to main; pull-request workflows validate only and do not deploy.
