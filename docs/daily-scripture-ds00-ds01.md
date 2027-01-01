# TMS60 2.0 — Daily Scripture / DS00–DS01

## Scope and evidence

Baseline: main `c084fe6406b26d1a701a787014a66a915f3fa848`. This isolated candidate changes UI and protects existing persistence/enrollment boundaries. No save schema, verse text, canonical ID, edition save key, database schema, remote rows, or production deployment is changed. No paid service or new runtime dependency.

### DS00 regression and defect ledger

| Contract | Baseline | Candidate |
|---|---|---|
| 60 canonical verse identities, five packs | Pass | Pass |
| Exact/wrong text and reference scoring | Pass | Pass |
| Guided queue including 120-task overdue fixture | Pass | Pass |
| Manual known cannot fabricate objective proof | Pass | Pass |
| Synthetic event/progress merge convergence | Pass | Pass |
| Future schema save byte preservation | Pass | Pass |
| Malformed save byte preservation | Pass | Pass |
| Seven translation storage keys and exact Hub routes | Pass | Pass |
| Local event added during remote pull | Reproduced loss | Pass |
| Required asset missing during worker install | Reproduced incomplete activation | Pass |
| Reference exercise gives its own answer in placeholder | Reproduced leak | Pass |
| Today primary action (generated markup) | Not checked | Pass |

Account sync now merges against current local state after the pull and defers when scope or active-session state changes. Changes during a remote write trigger a follow-up sync; translation changes are blocked while sync is running. The account client was previously initialized with a fixed translation scope while the shell could replace the in-frame save key. The candidate deliberately cold-boots the frame to rebind account scope; this may be slower than the previous in-place path. Active sessions and unsaved state block the switch. Existing remote API and destructive actions remain untouched. Signed-in isolated account fixtures now pass; live multi-device acceptance remains outstanding.

PWA cache is release-pinned. Missing required assets fail the install and leave the old worker/cache intact. Activation waits until old clients close; cached core scripts with query cache busters resolve to the installed release. Real Chromium offline and failed/successful update qualification now passes.

### DS01 product changes

- Today: one primary session action, genuine queue estimate and task mix, weekly activity, verified memorization progress.
- Four destinations: Today, Practice, Scripture, Journey; Settings is a utility action. Existing manual modes, placement and pack assessments, full library, history, settings, import/export, and account functionality remain available.
- One-screen first-run setup; returning users with existing saves or onboarding markers skip it. Theme customizations remain in Settings. 
- Mobile study: focus on the exercise, visible task progress, accessible controls, simplified assisted familiarization action, retained end-session and star controls. Reference exercises do not show the answer through the reference heading or example placeholder.
- Existing scheduler, evidence model, verse identity and review rules are unchanged. No time budget, durable session snapshot, oral assessment, 60-cell Journey or new content yet (DS02–DS04).

### Reproduction

Run with Node 20+ from the repository root:

```sh
node tests/daily-scripture-contracts.cjs
# Compare with an unmodified baseline checkout:
node tests/daily-scripture-contracts.cjs /path/to/baseline --baseline
```

Eight baseline contracts passed; three baseline defects reproduced. Twelve candidate contracts passed. All non-vendored JavaScript and inline JavaScript parsed successfully. These are deterministic VM tests using actual runtime functions and isolated local/remote doubles, not a signed-in production test.

Browser harness uses Playwright and a local static server, denies nonlocal network requests, and uses an anonymous isolated context. Install the free Playwright package and Chromium in a disposable test environment, then run:

```sh
node tests/daily-scripture-browser.cjs
# Or set CHROMIUM_PATH=/path/to/chromium for a system browser.
```

## Focused qualification — 2027-01-01

Recovered Chromium 158 from an existing free local runtime. All 12 deterministic candidate contracts, 14 browser checks (including keyboard focus, one-action entry and 320/375/390/412/1280 px layouts) and 10 isolated qualification checks passed. No external account or production backend was used.

```sh
node tests/daily-scripture-contracts.cjs
node tests/daily-scripture-browser.cjs
node tests/daily-scripture-qualification.cjs
# Set CHROMIUM_PATH if using an installed Chromium executable.
```

The qualification harness starts an ephemeral local static server; nonlocal requests are blocked. It uses a Supabase-shaped in-memory fixture with deterministic delayed pulls, edition-scoped rows and account bindings. Exercised actual app code for upload, concurrent local progress and incoming remote star, blocked edition switch during sync, separate ESV/NIV account scopes, wrong-account refusal, cross-edition import rejection and same-edition restore with pre-restore snapshot. Real Chromium service-worker tests boot offline, reload cached edition data, reject a deliberately incomplete update without destroying the previous installed cache, and activate a complete update after existing clients close.

### Regression corrections
- Cold edition changes restore Settings controls immediately and preserve the parent-selected document language. The iframe retains the existing English-source localization guard while exposing the correct document language for accessibility. DS01 strings now enter the parent German/Korean dictionary.
- Legacy release gates now locate Settings in its top-bar utility position, verify Scripture text in the library instead of the removed Today preview, reattach their export capture after the now-intentional cold edition boot, and assert atomic/PWA release pinning and fresh account scope rather than the superseded partial install / same-document switching contracts.
- Local legacy tests passed for session/version and reset guards, stale translation caches, theme sync, UI defaults, recall QoL, guided backlog, Settings bridge scope, worker strategy and resilient installation, seven-edition account scope and localization, seven-edition backup identity, and intercepted OAuth redirect/PKCE construction.

**Decision:** focused DS00–DS01 gate passes for continuing development. Not a production release GO: the physical Android/iOS device matrix, actual Google login, live Supabase/RLS and full release CI (including external licensed translation provider availability) remain unqualified. No production data, database rules, deployment or main-branch changes. No new dependencies in the app.
