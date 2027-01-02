# DS03 — Oral-first recall and phrase repair

Development checkpoint on the existing Daily Scripture branch. No merge, deployment, production migration, user-data access, microphone or paid API.

## Daily flow

- Due wording reviews begin with recall aloud, without recording or network access, when there has not been an oral check since the preceding exact review. The next eligible plan offers exact typing rather than repeatedly substituting oral recall for proof. Stage-five acquisition proof, reference review, placement and pack assessments retain their existing objective exercises.
- Planned oral work estimates 55 seconds. Choosing **Verify wording** before a reveal or hint switches the same task to the existing exact-typing exercise (which may take longer). The choice persists before any typing interaction. Task IDs, order and denominator remain fixed; optional repair stays within the current task.
- The answer stays hidden until reveal. A user can mark Forgot, Partial or Recalled. A prompted recall cannot be marked as unaided recalled. Choose an individual phrase after Forgot/Partial, read it aloud, hide it, recite it, compare, then finish. Repair is optional.
- Practice includes an explicit Oral recall mode, without replacing legacy graded flashcard practice or review-only flashcards.
- Spoken recall and repair do not clear verified due dates or advance acquisition or mastery. A plan's due remainder reports tasks not included, not a guarantee of verified clearance.

## Evidence / persistence

Uses the existing schema, canonical verse IDs, oral counters and flashcard history event shape. New provenance values are `oral-self`, `oral-hint`, `oral-repair`; dimension is oral, score null, objective/exact false. Assisted and hint flags are separate. No objective accuracy credit is assigned. Oral attempts contribute to daily activity and oral evidence only. Verified schedules, existing scores, weak-word statistics and proof counts are not modified by new oral completion. The oral timestamp matches the appended event timestamp for idempotent sync merge.

The DS02 local checkpoint stores the oral mode, reveal, self-rating, selected phrase, hide/reveal stage and the pre-reveal proof choice. Completion uses the same atomic state/cursor write and rollback strategy as DS02. The checkpoint stays local (not in exported or synced canonical data). No new schema or external data provider.

## Verification

- `node tests/daily-scripture-contracts.cjs .` — existing contracts plus oral planner eligibility and hidden-answer/proof controls.
- `node tests/daily-scripture-browser.cjs .` — unchanged onboarding, protected recall, identity and mobile/desktop widths.
- `node tests/daily-scripture-qualification.cjs .` — offline PWA, account fixtures, backup/reload, DS02 recovery plus oral-first/reveal reload, offline interaction, hint/repair, hidden-phrase recovery, quota rollback, exact proof, unseen oral practice and legacy review-only flashcards.
- `--oral-only` isolates DS03 browser flows. Use installed Playwright/Chromium; CHROMIUM_PATH and NODE_PATH may be supplied.

Limitations: self-assessment is not pronunciation recognition or independent proof. Timing estimates are heuristics; repair and optional exact checks may exceed the estimate. Phrase selection is manual and does not claim automatic error diagnosis. Oral practice and session draft are device-local until canonical oral evidence syncs through the existing account path; physical Android/iOS and simultaneous cross-tab conflict qualification remain release gates. Existing DS02 checkpoints remain readable; a downgrade during an active oral-only task must not treat revealed wording as a typed proof, and complete downgrade/resume handling remains for DS05/06. No new content, devotional cards or speech recognition (DS04/DS07).
