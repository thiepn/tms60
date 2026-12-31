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

Account sync now merges against current local state after the pull and defers when scope or active-session state changes. Changes during a remote write trigger a follow-up sync; translation changes are blocked while sync is running. The account client was previously initialized with a fixed translation scope while the shell could replace the in-frame save key. The candidate deliberately cold-boots the frame to rebind account scope; this may be slower than the previous in-place path. Active sessions and unsaved state block the switch. Existing remote API and destructive actions remain untouched. Full signed-in multi-device acceptance is outstanding.

PWA cache is release-pinned. Missing required assets fail the install and leave the old worker/cache intact. Activation waits until old clients close; cached core scripts with query cache busters resolve to the installed release. Existing browser offline/update qualification remains outstanding.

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

The current execution environment lacked a Chromium executable; browser launch was blocked before any UI assertions ran. This means viewport, keyboard, full integration, reload, PWA, and real-account acceptance have not passed. No release authorization. Before release, run existing repository CI/qualification, the browser harness and signed-in isolated fixtures; verify translation switching, language/theme retention, offline update and backup/restore. Do not use production data for qualification. Rollback is to retain the baseline branch/release; no live migration is required.
