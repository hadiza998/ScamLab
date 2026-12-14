# ScamLab 2.0

ScamLab is a bilingual, browser-local cybersecurity awareness lab. Its fictional scenarios let learners practice independent verification, safer choices and reporting. It needs no account, backend or runtime CDN.

## Run locally

Use Node.js 20+ for the tests. Use a static HTTP server for the application.

```sh
npm run check
python3 -m http.server 8080
```

Open http://localhost:8080/#dashboard. GitHub Pages serves the same files under the repository base path. Hash routes do not require server rewrites. The optional Chrome smoke suite takes Playwright from an existing installation.

```sh
SCAMLAB_PLAYWRIGHT_MODULE=/path/to/playwright \
SCAMLAB_CHROME=/path/to/chrome \
node scripts/browser-check.cjs
```

## Training and scoring

Learning gives decision explanations and hints. Challenge withholds them until debrief. Investigation scores evidence classifications, explicitly tracking false positives and missed warnings. Assessment runs the three original scenarios as a series. The Workplace collection is a catalog filter. The 18 scenarios include the original branching graphs and 15 short, fictional defensive exercises.

Scoring v2.0 divides total raw risk points by the maximum reachable path risk for the scenario, multiplies by 100, and caps the result at 100. Explicit unsafe outcomes receive a minimum normalized score of 41. Bands are low through 15, elevated above 15 through 40, and high above 40. Zero-denominator results show as unavailable. Investigation accuracy is correct classifications over total presented items. Warning-sign recall is reported separately. Zero-risk decisions are counted without inventing a weighted decision-quality score. Raw legacy scores remain separate.

Results store start and completion timestamps. Duration is frozen at completion and measures elapsed wall time, including any pause. These educational scores and badges describe the application’s exercises.

## Storage and privacy

- `scamlab_v2` contains schema version, preserved legacy aggregates and unique completed sessions. Normalized analytics are derived at display time.
- `scamlab_v2_active` holds one resumable local run. `scamlab_v2_settings` holds theme, language and reduced-motion preferences.
- `cybersense_stats_v1` is read on first use. Valid aggregate counts, raw metrics, missed flags and per-scenario totals are copied as legacy data. The original key is retained as backup. No synthetic history is created.
- Reset removes v2 progress from the interface and suppresses re-import of the legacy backup. It keeps display preferences and unrelated keys.
- Exports are text files and printable reports. Scenario choices contain no credential inputs or executable simulated links. Progress is local to the browser and origin.

## Assets and references

The local WebP is copied byte-for-byte from [the official portfolio logo](https://github.com/hadiza998/My-Portfolio/blob/main/assets/scamlab-logo.webp). UI icons are inline vector paths. Defensive lesson references include [CISA Secure Our World](https://www.cisa.gov/sites/default/files/2024-09/Secure-Our-World-4-Easy-Ways-Stay-Safe-Online-Tip-Sheet.pdf) and [FTC phishing guidance](https://consumer.ftc.gov/all-scams/phishing-scams). No affiliation is implied.

## Changelog

- 2.0 development branch: responsive shell, catalog, bilingual content, safe legacy migration, deterministic branching run engine, four training modes, debriefs, achievements, analytics, learning modules and portable reports.
- The original three scenario graphs, decision weights and terminal routes are retained; the text is localized and an assessment answer cue was removed.
