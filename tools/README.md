# Test site and real site

- Real site: https://theyijulin-source.github.io/lemon-ear/ (files at the repo root)
- Test site: https://theyijulin-source.github.io/lemon-ear/beta/ (files in `beta/`)

New work goes into `beta/` first. The test site keeps its own storage (`elb.` keys, its own IndexedDB and cache), so testing never changes the real lessons; Settings on the test site has a button that copies the real site's data over.

When a change is approved, run `tools/promote.sh`, then commit and push.
