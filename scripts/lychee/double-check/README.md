<!-- cSpell:ignore googlechromelabs -->

# Double-check of failing links

A browser-grade second opinion on link failures reported by [Lychee][]: some
sites serve valid pages to browsers but turn away plain HTTP clients. The driver
re-verifies each reported failure through the probe and records resolved URLs in
the committed link cache (`link-cache.jsonc`). For when the site runs this and
how to run it locally, see [Double-check of failing links][docs].

## Files

- `cli.mjs`: driver. Parses a captured `check:links` log and probes each
  reported failure. Run with `--help` for options.
- `index.mjs`: pure logic (report-consistency checks, cache-entry synthesis and
  merging, through the [link-cache][] package's own cache codec).
- `get-url-status.mjs`: the probe; also runnable directly as
  `node scripts/lychee/double-check/get-url-status.mjs URL`.
- `live-check.mjs`: opt-in live smoke check of the probe, run via
  `npm run test:double-check:live`.

Offline unit tests (`*.test.mjs`) run as part of `npm run test:local-tools`.

## Probe behavior

The probe fetches the URL through headless Chrome ([puppeteer-core][]) with
bot-evasion measures (browser user agent, `Accept-Language` header). Beyond the
plain HTTP status, it:

- **Verifies URL fragments** against the rendered page, including GitHub line
  references (all `#L…` forms) and `-ov-file` tab anchors.
- **Special-cases misleading hosts**: crates.io serves 404 for page requests
  even when the page exists, so the page body is analyzed instead; npmjs.com can
  redirect to a signin page for nonexistent packages and bot-wall (403, or 429
  under Cloudflare rate limiting) valid ones, so the page title is checked and
  bot-walled packages fall back to `npm view PACKAGE`.

Synthetic statuses:

- `206` ("OK by analysis"): resolved by inspection rather than HTTP status.
- `422`: page fetched, but the URL fragment was not found.

What the driver writes to `link-cache.jsonc`, for each URL it resolved:

- A `206` entry with provenance `"via": "double-check"`.
- The entry replaces the URL's existing one whole (typically the failure the
  check just recorded); a comment or `expires` on the replaced entry is not
  carried over.

When neither `CI` nor `CHROME_PATH` is set, URLs that remain unresolved are
retried in a visible browser window.

## Chrome

- With `CHROME_PATH` set, the probe launches that Chrome.
- Otherwise it launches the current Stable build of [Chrome for Testing][]:
  - At every launch, it checks online which build that is, and downloads the
    build to Puppeteer's cache unless it is already there.
  - A new Stable release, with its security fixes, is in use from the next run,
    without a `puppeteer` update.
  - Behind a firewall, allow `googlechromelabs.github.io` for that check and
    `storage.googleapis.com` for the download.
  - Nothing falls back to the build that the locked `puppeteer` pins: an attempt
    whose check or download fails reports no status.

<!-- prettier-ignore-start -->
[Chrome for Testing]: https://googlechromelabs.github.io/chrome-for-testing/
[docs]: ../../../content/en/site/build/link-checking.md
[link-cache]: https://github.com/chalin/link-cache#readme
[Lychee]: https://lychee.cli.rs/
[puppeteer-core]: https://pptr.dev/
<!-- prettier-ignore-end -->
