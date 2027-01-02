# DS02 — Adaptive Daily Sessions
Development checkpoint; no production migration, deployment or merge.

## Behaviour
- Today offers 1, 5 (default), and 15 minute profiles with locally remembered preference, estimated duration, and remaining due-task count.
- A fixed plan prioritizes overdue wording/reference, relearning, lapses and weak recall. It alternates similarly urgent dimensions and avoids adjacent sibling tasks when feasible. Existing active learning and daily new-verse quota follow reviews. Catch-up defers new introductions while due work remains. All-current users can choose optional practice but are not assigned synthetic extra tasks.
- Times use conservative heuristic costs, not a hard timer; a single urgent/indivisible task can exceed a short budget, explicitly shown. Unselected tasks keep their original schedules.
- Pause/resume and local reload preserve task IDs/order, cursor, draft and results. The checkpoint is embedded only in local storage alongside canonical state; canonical schema, backup/export and account sync contracts remain unchanged. Drafts are separately stored and tied to task position. Failed completion writes roll back in-memory modifications; retry is allowed. Edition/account/state epoch and progress checks guard stale checkpoints. Completed review-only flashcards remain non-scoring.
- Background elapsed time is excluded on visibility return; restoration starts paused. Completion offers Today and an optional further session.

## Verification
Run from the repo root:
- node tests/daily-scripture-contracts.cjs .
- With Chromium and Playwright installed, run tests/daily-scripture-browser.cjs and tests/daily-scripture-qualification.cjs against the repo root (CHROMIUM_PATH and NODE_PATH if needed).
- Contracts cover all profiles, due remainder, no forced extras and new-introduction quota, as well as DS00/01 regressions.
- Browser qualification uses synthetic local learner data and simulated Account endpoints: offline reload/edition switch, interrupted PWA updates, delayed account pull, identity guards, backup recovery, partial draft reload, checked answer restore, storage failure rollback, single credit, pause/resume and discard.
- No live account or physical phone was used. Local checkpoint is device/browser scoped, not cross-device sync. Storage events and precommit checks guard sequential cross-tab conflicts; exact simultaneous writes are not guaranteed atomic across tabs. Timing estimates are not personalized telemetry.

DS03+ remains outside this checkpoint.
