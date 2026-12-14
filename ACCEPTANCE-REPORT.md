# ScamLab 2.0 development acceptance report

Baseline: `120da6d` on `hadiza998/ScamLab` main. Branch: `codex/scamlab-2`. No production deployment was performed.

## Phase evidence

| Phase | Work and validation |
| --- | --- |
| 0 | Fetched and checked the existing main, inspected the static files and scenario graphs, captured the baseline Game and Analytics views, and compared the exact portfolio WebP to the local asset. |
| 1 | Introduced a deterministic branching state machine and legacy storage adapter. Seven engine/storage tests passed at the foundation gate. |
| 2 | Added the responsive shell, game and investigation views, cancelable loading, pause/resume and terminal debrief, then reran the seven tests. |
| 3 | Added 15 short defensive scenarios, including legitimate and ambiguous cases, a curated workplace filter and multi-scenario assessment. Twenty-two tests passed, including every reachable path. |
| 4 | Added session-derived analytics, learning material, achievements and exports. Twenty-three checks passed including CSV formula protection. |
| 5 | Localized original scenario text, audited both palettes, ran the final test suite and captured screenshots. Chromium smoke test served the actual files at a simulated HTTPS `/ScamLab/` base path rather than staging a production build. |

## P0 — Foundation

| Criterion | Status | Evidence |
| --- | --- | --- |
| Exact local portfolio WebP | PASS | Byte comparison against My-Portfolio and SHA-256 `a6adf118e4f1078a264751c878f20d87c63f45d2bf987dc834f1bcef567960da`. |
| ScamLab branding | PASS | Shell, Dashboard, About, metadata and Markdown/print reports use ScamLab. The legacy key spelling remains internal. |
| Three original scenarios load and terminate | PASS | Every original and additional path enumerated in `tests/engine.test.js`. |
| Pending load cannot corrupt later state | PASS | Browser smoke leaves a pending request and immediately opens a different scenario. Engine applies a choice to the loaded immutable scenario and has no delayed mutation timer. |
| Loaded scenario identity | PASS | Engine replay checks scenario ID and version; browser test verifies persisted ID after a canceled load. |
| One completion per run | PASS | Unit test rejects duplicate IDs; browser refresh preserves exactly one completion. |
| Clean Run only after completed zero-risk run | PASS | Gallery is derived from terminal records and engine test checks zero-risk predicate. |
| Versioned risk and boundaries | PASS | Debrief and Markdown use v2 normalized risk, raw risk is separate, 15/40 thresholds covered. |
| Legacy aggregates preserved without invented sessions | PASS | Browser seeds seven legacy completions, verifies zero v2 runs and preserves the original key. |
| Unavailable, malformed, quota and reset | PASS | Storage fault unit cases and browser reset that preserves unrelated data. |
| Dashboard and catalog empty states | PASS | No prior v2 records and no-results searches both exercised. |

## P1 — Training

| Criterion | Status | Evidence |
| --- | --- | --- |
| Learning immediate feedback, Challenge delayed review | PASS | Browser exercises both modes. |
| Neutral sender presentation | PASS | Channel labels, inert message surfaces and no pre-debrief status badges in Challenge. |
| Inert links and attachments | PASS | Scenarios render data as text; browser run logged no outbound requests. |
| No real credential, identifier or outbound collection | PASS | Choice and evidence controls only. |
| Investigation accuracy, misses and false positives | PASS | Two of four classifications, one miss and one false positive verified from the saved result. |
| Legitimate and ambiguous cases | PASS | Routine workplace and unclear account scenarios have proportionate choices and feedback. All reviewer decisions remain fictional and inert. |
| Pause, resume, confirmation and retry | PASS | Pause/reload, resume and cancel/confirm exercised. Retry uses the same validated start path. |
| Scenario validation and load recovery | PASS | Each graph validated for reachable terminal nodes; missing references and cycles rejected; failed request has a route back to the library. |
| Debrief decision history and recommendations | PASS | Decision review, explanations, defensive advice and retry/next controls rendered from completed records. |

## P2 — Data, learning and UI

| Criterion | Status | Evidence |
| --- | --- | --- |
| Filterable history and chart reconciliation | PASS | Mode-filtered CSV matches the selected investigation; category and trend values derive from the filtered v2 rows. |
| No invented analytics or achievements | PASS | Dashboard and analytics use terminal sessions. Legacy totals are labeled separately; screenshots use isolated fixture and test-run data. |
| Full-precision averages, version separation | PASS | Raw legacy values are separate from v2 averages computed on demand. |
| Markdown, clipboard, print/PDF, CSV and JSON | NOT TESTED | Downloads, print button, PDF generation and clipboard rejection exercised. Successful OS clipboard write was not verified. |
| Stable duration and formula injection | PASS | Consecutive report downloads matched byte-for-byte; escaped CSV cells unit-tested. |
| Persistent achievement predicates | PASS | Derived from persisted runs and explained in gallery; original legacy counts do not grant new badges. |
| Verified learning sources | PASS | Twelve bilingual modules use CISA and FTC guidance and link to related exercises. |
| English/French content and exports | PASS | Original and new scenario text, feedback, UI, reports, dates and numbers use the active locale. French assessment completed in browser. |
| Light/dark, icons and readability | PASS | Both themes rendered; inspected desktop/mobile views and exact logo. |
| Focus, dialogs, keyboard, reduced motion, chart alternatives | PASS | Keyboard Escape and focus/navigation paths exercised; reduced motion enabled in browser fixture; text accompanies native progress charts. Full assistive-technology and formal WCAG conformance audits remain outside this verification. |
| No horizontal overflow at 320/390/768/1440 px | PASS | Seven routes and active branching simulation measured; mobile drawer exercised. |
| GitHub Pages base path, refresh, hash routes, assets | PASS | Simulated HTTPS repository path; saved run and debrief reopened after refresh; no missing resources reported for exercised routes. |
| No unexpected tracking or API dependency | PASS | Isolated browser requests stayed on the application origin. Official reference links are explicit outbound reading links. |

## Scope and limits

- Channel views share the same accessible message renderer with channel-specific styling. They are not separate full inbox, handset and browser mockups.
- Investigation uses short topic-based evidence boards. The added branching labs are deliberately concise and do not reproduce real scam messages.
- Existing choices do not have independent, consistent quality weights, so results show zero-risk decision counts instead of a weighted quality percentage.
- Successful native clipboard access, Safari, Firefox, formal accessibility conformance and live production behavior remain unverified. Optional sound and a shield favicon were not added.
- Aggregate-only legacy data cannot reconstruct dates or individual runs. Progress is local and should be exported before clearing a browser profile.

## Reproduction

`npm run check` and `node scripts/browser-check.cjs` with the Playwright and Chrome paths documented in README. Final browser is desktop Chrome in headless mode, with responsive coverage at 320, 390, 768 and 1440 CSS pixels. Screenshot evidence includes baseline, Dashboard, Library, active simulation, Investigation, debrief, Analytics, Achievements, Settings, drawer and a printable PDF.
