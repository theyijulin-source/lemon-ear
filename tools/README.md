# Test site and real site

- Real site: https://theyijulin-source.github.io/lemon-ear/ (files at the repo root)
- Test site: https://theyijulin-source.github.io/lemon-ear/beta/ (files in `beta/`)

New work goes into `beta/` first. The test site keeps its own storage (`elb.` keys, its own IndexedDB and cache), so testing never changes the real lessons; Settings on the test site has a button that copies the real site's data over.

When a change is approved, run `tools/promote.sh`, then commit and push.

## Promoting only some features

Beta-only features are switched by `FEAT` flags in `beta/js/app1.js` (`files`, `sync`, `dialog`, `asr2`, `drive`), each `BETA` = on only on the test site.
To put one feature on the real site: set its flag to `true` (or remove the check), remove its `BTAG` mark and its line in `BETA_ONLY`, bump the version, then run `promote.sh`.
