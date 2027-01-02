# DS04 — Journey and meaningful Scripture engagement (Pack A pilot)

Checkpoint on the existing isolated Daily Scripture branch. No merge, deployment, production migration, live account data access, paid resources or new dependencies.

## Journey

- Five packs of twelve canonical verse cells. Each interactive, minimum 44 CSS px target shows an explicit status symbol plus the canonical verse number; the accessible name and legend identify the reference and wording status. The 60-cell map is responsive and uses the current theme.
- Read-only detail uses the existing engine's `progressStatus` and `isReferenceKnown` rather than interpreting raw manual stage as verified evidence. Manual/legacy unverified wording is distinct from unseen, learning, maintaining and stable. Wording, reference, oral self-assessment, due dates and intervals remain separate. Scripture now also offers the unverified wording filter.
- Actual completed practice days form the weekly view; oral self-check counts are separate from exact scores. A no-evidence exact statistic is shown as unavailable rather than a false zero. Existing review history, errors, forecast, assessments and CSV export are available in expandable diagnostics. No state writes occur from opening or navigating evidence or context.

## Pack A context pilot

Twelve original commentary cards, keyed by canonical IDs 1–12, in English, German and Korean. Each has a larger passage reference, literary context, central teaching, two related references, and one reflection question. They paraphrase rather than distribute new translation-specific Bible text. No copyrighted commentary, audio or additional verse text was fetched or bundled.

The editorial approach follows the roadmap's mainstream evangelical orientation, distinguishing grace from merit and interpretation from Scripture, and respecting each passage's literary setting. Particular attention was given to not treating Joshua 1:8 as a universal prosperity promise, John 15:7 as unrestricted wish fulfillment, Philippians 4:6–7 as denial of real distress, or Matthew 18:20 as an attendance threshold for Christ's presence. This is an editorial self-review, not independent pastoral or specialist theological approval. Validate the 12-card pilot before expanding the remaining 48 cards; no placeholder content or fabricated review sign-off.

The context affordance is optional at a completed session boundary (including eligible review-only sessions) or in an expanded previously studied Scripture item. The commentary never appears during an active or paused protected recall task. Entry points reject active sessions, stale context/evidence dialogs close on session start, and previously mounted library/Journey DOM is cleared until safe navigation is possible. No context interaction changes study counts, scores, schedules, data exports or Account contracts. The app's parent-owned language preference selects the appropriate original prose; the Bible edition remains independently selected. Repeated German/Korean switches reproduced a duplicate-selector race between the parent language fallback and the combined settings card; the fallback and core installer now reuse the existing selector, with a browser regression check.

## Verification

- `node tests/daily-scripture-contracts.cjs .`: 60 canonical IDs, real engine status including spaced exact proof, all 12 contexts in all three UI languages, active-session gate, and prior DS00–03 contracts.
- `node tests/daily-scripture-browser.cjs .`: onboarding, protected practice, translations, persistence and mobile/desktop behavior.
- `node tests/daily-scripture-qualification.cjs .`: existing offline/PWA, Account fixtures, backup, DS02/03 recovery, map touch targets at 320/375/390/412/1280 widths, read-only navigation, optional offline context, language selection and protected recall.
- `--journey-only` runs focused DS04 browser flows.

Limitations: pilot text and translations need independent editorial/theological review before extension or release; exact-study evidence remains based on existing engine contracts, and self-report is not objective proof. Physical phones, physical screen readers, Account backend production acceptance and pilot usage outcomes remain DS05/06 qualification gates. No private notes, extra curriculum, microphone, analytics, theological scoring or backend changes.
