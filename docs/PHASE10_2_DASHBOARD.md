# SAYANJALI BLOCKCHAIN — Engineering Dashboard (Phases 10.2–10.3)

## Scope and deployment model

The dashboard is a dependency-free static browser application in `dashboard/`. It reads public repository metadata from the GitHub REST API and is intentionally not a node API, wallet, block explorer, consensus control surface, or production-readiness certificate. No backend, credential, GitHub token, write permission, database, or browser storage is required.

Open `dashboard/index.html` from a static HTTP server or publish the `dashboard/` directory through an approved static host. A `file://` origin may restrict module loading and fetch behavior; use a local static server for development. The Pages settings endpoint could not be independently read through the connected GitHub API integration. The deployment workflow is therefore configured separately, and no public deployment is claimed until a successful Pages deployment and HTTP verification are observed.

## Architecture

- `index.html`: semantic page structure and accessible controls.
- `styles.css`: responsive layout, contrast, focus states, and reduced-motion behavior.
- `github-api.js`: fixed-origin/fixed-repository REST client, timeouts, bounded retries, ETag cache, rate-limit metadata, bounded pagination, and stale in-memory data retention.
- `status.js`: status normalization, conservative aggregation, freshness, counts, and explainable readiness.
- `protocol-status.js`: capability register with direct repository evidence links.
- `app.js`: rendering, filters, refresh scheduling, and error presentation.
- `tests/`: Node built-in tests; no third-party runtime or test dependencies.

## Data sources and definitions

- Repository, branch list, open PRs, open issues, recent workflow runs, recent commits, open and closed PRs, check runs, combined commit status, PR reviews, PR base comparison, and failed workflow jobs are read from `api.github.com` for `SHalimoosavi/SAYANJALI-BLOCKCHAIN` only.
- Open issue count excludes pull-request records returned by GitHub's issues endpoint.
- Branch count is the number of branch records retrieved; the UI marks the count with `+` when the 100-record page size indicates more pages may exist.
- Workflow duration is computed from GitHub-provided start and update timestamps and is omitted when either timestamp is unavailable. The page retrieves the latest 30 runs and job details for up to the latest 8 runs.
- PR check runs are retrieved for up to 30 open PRs; reviews and base comparisons are retrieved for up to 20 open PRs. Older/remaining PRs stay UNKNOWN where those details were not fetched. Collection pagination is bounded to five pages per endpoint.
- Check status and combined commit status are displayed separately. Empty, missing, skipped, unsupported, or inaccessible results are not converted to PASSING.
- PR readiness is not a numeric score. `BLOCKED` requires a known blocker; `READY FOR HUMAN REVIEW` requires successful observed checks, clean mergeability, current base, fresh evidence, and known required-check policy. Where branch protection / required-check policy is not available, the conservative result remains `REVIEW REQUIRED`.
- Priority labels are not inferred from titles. No priority classification is currently implemented because no explicit repository policy was verified.

## Security controls

- All API requests use a hard-coded HTTPS origin and repository path. The client rejects arbitrary hosts and repository paths.
- Requests are GET-only, send no credentials, reject redirects, and use bounded timeouts/retries.
- No token, secret, backend proxy, or privileged browser credential is present.
- API error messages are normalized; response payloads and potentially sensitive details are not rendered.
- User-controlled text from GitHub is escaped before insertion into HTML. Outbound links are restricted to HTTPS `github.com` destinations.
- ETags and the last successful response are held in memory only. No localStorage/sessionStorage persistence is used.
- Rate-limit headers are displayed when available. Refresh is manual or at a user-selectable two-, five-, or ten-minute interval while the page is visible; automatic refresh can be disabled.

## Security and quality limitations

GitHub code-scanning and Dependabot alert endpoints may require authentication or additional repository permissions. A 403/404 or inaccessible endpoint is displayed as UNKNOWN, not zero findings. Scanner workflow conclusions are evidence about those runs only; they are not a vulnerability-free claim. Scanner findings require human triage and are not automatically treated as confirmed exploits.

## Blockchain maturity policy

Capability labels describe inspected repository evidence only. The dashboard explicitly keeps the documented PoW path transitional, synchronization gaps visible, and PoS/BFT/validator/staking/governance/smart-contract architecture separate from shipped implementation. A source link is supplied for each row. These labels are not an independent protocol audit.

The repository's `README.md`, `PROJECT_STATUS.md`, `SECURITY_STATUS.md`, `PHASE10_1_VALIDATION_REPORT.md`, and `docs/PROTOCOL_GAPS.md` remain authoritative for maturity and launch-gate statements. Current project status remains **NOT PRODUCTION-READY / NOT MAINNET-READY**.

## Verification

From the repository root:

```sh
cd dashboard
npm test
npm run check
```

The static dashboard has no bundler or production compilation step. GitHub Actions runs the Node tests and JavaScript syntax checks on dashboard-related changes. This validates the dashboard code, not the Go blockchain or its production readiness.


## GitHub Pages deployment (Phase 10.2.1)

The dedicated workflow is \`.github/workflows/dashboard-pages.yml\`. It publishes only the contents of \`dashboard/\` as a GitHub Pages artifact; it never publishes the repository root.

- Pull requests targeting \`main\` run validation only: dashboard tests, JavaScript syntax checks, YAML parsing, and static-asset/path checks. Pull-request code is never packaged or deployed.
- Automatic deployment trigger: a push to \`main\` that changes \`dashboard/**\` or this workflow.
- Manual trigger: \`workflow_dispatch\`. A guard rejects every ref other than \`refs/heads/main\`.
- The package and deploy jobs are gated to \`refs/heads/main\` and are skipped for pull-request events.
- Deployment uses the official \`actions/configure-pages\`, \`actions/upload-pages-artifact\`, and \`actions/deploy-pages\` actions, pinned to the verified release versions recorded in the workflow.
- Permissions: validation receives \`contents: read\`; only the packaging job receives \`pages: write\`; only the deployment job receives \`pages: write\` and \`id-token: write\`. No repository secrets or personal access token are used.
- Concurrency: deployments share the \`github-pages\` group and do not cancel an in-progress deployment.

Before the first deployment, the repository owner must open **Repository → Settings → Pages → Build and deployment → Source → GitHub Actions** and save that source selection. The connected API integration could not verify or change this repository setting. A successful pull-request validation run is not a Pages deployment.

Expected project-site URL after a successful deployment:

\`https://shalimoosavi.github.io/SAYANJALI-BLOCKCHAIN/\`

The HTML uses relative \`./styles.css\` and \`./app.js\` references, so these assets resolve beneath the project-site path. The dashboard makes public HTTPS requests directly to the fixed GitHub REST API; it contains no browser-side credential.


## Phase 10.3 — Premium engineering command center

The dashboard presentation adds a responsive navigation shell, an evidence-led command-center hero, an executive metric overview, a live PR #34 decision panel, refined workflow and capability surfaces, and a restrained motion system. The implementation remains plain HTML, CSS, and browser ES modules with no runtime dependencies or build pipeline.

### Navigation, accessibility and motion

- Desktop section rail and keyboard-operable mobile navigation target the nine semantic dashboard sections.
- The active section is tracked with IntersectionObserver; section reveals use the same observer and do not rely on scroll handlers.
- Numeric metric transitions animate only values returned by the API. Missing or unknown values remain text states, not zero.
- Initial API loading uses compact CSS skeleton placeholders; the reduced-motion mode removes their shimmer.
- CSS entrance, hover, and running-state motion is decorative only. Reduced-motion preferences disable animation and reveal transitions.
- Visible focus styles, skip navigation, status announcements, and responsive layouts remain available without motion.

### Evidence boundaries

The hero explicitly describes the connection as GitHub REST API read-only observability. It does not imply a blockchain node connection. The PR #34 readiness panel uses the existing conservative readiness classifier and displays unknown policy/security evidence as unknown or requiring human review. Protocol capability rows continue to use protocol-status.js evidence links. The command center remains NOT MAINNET-READY and does not fabricate blocks, TPS, validators, staking, token prices, hash rate, peers, or uptime.

### Phase 10.3 verification

From the repository root:

```sh
cd dashboard
npm test
npm run check
```

Tests assert navigation targets, critical DOM contracts, static relative asset paths, reduced-motion handling, absence of external runtime dependencies, and preservation of API error/unknown-state behavior. No real-browser screenshot review is claimed unless an actual browser session is run.
