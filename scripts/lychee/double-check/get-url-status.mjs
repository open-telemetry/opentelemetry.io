#!/usr/bin/env node
//
// Browser-grade URL probe: fetch a URL through headless Chrome (Puppeteer)
// with bot-evasion measures, and report an HTTP-like status. Recovered
// (mostly verbatim) from the pre-Lychee double-check tooling removed in
// 89fe70663 (#10911); for the driver that feeds it Lychee failures, see
// ./cli.mjs. Fragment verification, per-host special cases, and synthetic
// statuses (206, 422): see ./README.md.
//
// cSpell:ignore networkidle

import puppeteer from 'puppeteer-core';
import { URL } from 'url';
import { execFileSync } from 'child_process';

const STATUS_OK_BUT_FRAG_NOT_FOUND = 422;
export const STATUS_OK_BY_ANALYSIS = 206; // Partial Content

const NPMJS_URL_REGEX = regexX(String.raw`
  ^https://            # Protocol
  (?:www\.)?             # Optional www subdomain
  npmjs\.com/package/  # Domain and path
  (                    # Start package name capture group
    @?[^#?\/]+         #   Optional @ + scope/package name (no /, #, ?)
    (?:\/[^#?\/]+)?    #   Optional /sub-package-name for scoped packages
  )                    # End package name capture group
  (?:\/|#|\?|$)        # End with /, #, ?, or end of string
`);

// Syntactically valid scoped or unscoped npm package name. Slightly looser
// than npm's rules for new packages (legacy names may contain uppercase),
// but strict enough to exclude shell metacharacters and malformed scopes.
const NPM_PACKAGE_NAME_REGEX = /^(@[a-zA-Z0-9\-._~]+\/)?[a-zA-Z0-9\-._~]+$/;

const cratesIoURL = 'https://crates.io/';

let verbose = false;

async function checkForFragment(url, page, status) {
  const parsedUrl = new URL(url);
  if (parsedUrl.hash) {
    let fragmentID = parsedUrl.hash.substring(1); // Remove the leading '#'
    fragmentID = decodeURIComponent(fragmentID);

    let anchorExists =
      // Element with matching ID
      (await page.evaluate((id) => {
        return !!document.getElementById(id);
      }, fragmentID)) ||
      // Named anchor
      (await page.evaluate((name) => {
        const elt = document.querySelector(`a[name="${name}"]`);
        return !!elt;
      }, fragmentID)) ||
      // Github.com repo special cases
      (url.startsWith('https://github.com/') &&
        (await anchorExistsInGitHub(page, fragmentID)));

    if (!anchorExists) status = STATUS_OK_BUT_FRAG_NOT_FOUND;
  }
  return status;
}

// GitHub line-reference fragment (#L10, #L10-L20, column forms like
// #L10C6-L10C20): returns the highest referenced line number, or null when
// the fragment is not a line reference. Line and column numbers are 1-based;
// zero or leading-zero values are rejected.
export function parseGitHubLineRef(fragmentID) {
  const m = fragmentID.match(
    /^L([1-9]\d*)(?:C[1-9]\d*)?(?:-L([1-9]\d*)(?:C[1-9]\d*)?)?$/,
  );
  return m ? Math.max(+m[1], +(m[2] ?? 0)) : null;
}

// GitHub-specific fragment checks. GitHub renders anchors client-side, so
// what "exists" means depends on the fragment form:
//
// - Line references (see parseGitHubLineRef): no target element ever appears
//   in the DOM; instead, verify that the file has at least that many lines,
//   via the code view's read-only textarea. Columns are accepted but not
//   verified: GitHub clamps out-of-range columns to the line end.
// - Anything else (headings in rendered markdown, repo-landing-page tabs):
//   look for a link to the fragment, accepting GitHub's `-ov-file` tab-anchor
//   suffix.
//
// Both probes are coupled to GitHub UI internals and can rot silently when
// the UI changes: the textarea selector replaced a `div.highlighted-line`
// check that GitHub's React code view stopped rendering. The live smoke
// check (./live-check.mjs) exercises both a valid and an out-of-range line
// reference so such drift is observable.
async function anchorExistsInGitHub(page, fragmentID) {
  const maxLine = parseGitHubLineRef(fragmentID);
  if (maxLine !== null) {
    return await page.evaluate((max) => {
      const ta = document.querySelector('textarea#read-only-cursor-text-area');
      return !!ta && ta.value.split('\n').length >= max;
    }, maxLine);
  }

  return await page.evaluate((name) => {
    const elt = document.querySelector(
      `a[href="#${name}"], a[href="#${name}-ov-file"]`,
    );
    return !!elt;
  }, fragmentID);
}

// Fetch the URL through headless Chrome, trying our best to avoid triggering
// bot-rejection from some servers. Returns the HTTP status code, a synthetic
// status (206, 422), or null when the fetch errored out.
async function getUrlHeadless(url) {
  log(`Fetch ${url} headless ... `);

  let browser;
  try {
    browser = await puppeteer.launch({
      executablePath: getChromePath(),
      headless: 'new',
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--no-zygote',
        '--disable-dev-shm-usage',
        '--disable-gpu',
      ],
    });

    const defaultUA = await browser.userAgent();
    const cleanUA = defaultUA.replace(/Headless(Chrome)?/gi, 'Chrome');

    const page = await browser.newPage();
    await page.setUserAgent({
      userAgent: cleanUA,
      acceptLanguage: 'en-US,en;q=0.9',
    });

    const response = await page.goto(url, {
      waitUntil: 'networkidle2',
      timeout: 10_000,
    });

    if (!response) throw new Error('No response from server.');

    let status = response.status();
    const title = await page.title();
    log(`${status}; page title: '${title}'; checking page content: `);

    if (url.startsWith(cratesIoURL)) {
      // The crates.io server returns 404 for HTML page requests even when the
      // page exists (https://github.com/rust-lang/crates.io/issues/788), so
      // ignore the status and check the body instead.
      const bodyText = await page.content();
      status = /(Page|Crate ["\w\-]+) not found/i.test(bodyText)
        ? 404
        : STATUS_OK_BY_ANALYSIS;
    }

    // npmjs.com can redirect to a signin page for non-existent packages.
    // Confirm that the package name is in the title.
    if (isHttp2XX(status) && NPMJS_URL_REGEX.test(url)) {
      const packageName = npmPackageNameFromUrl(url);
      if (
        !packageName ||
        !title.includes(packageName) ||
        /Sign In/i.test(title)
      ) {
        status = 404;
        log(`not a valid package page; `);
      }
    }

    status = await checkForFragment(url, page, status);
    log(`${status}`);

    return status;
  } catch (error) {
    console.error(`Error: ${error.message}`);
    return null;
  } finally {
    if (browser) await browser.close();
  }
}

async function getUrlInBrowser(url) {
  let browser;

  try {
    browser = await puppeteer.launch({
      executablePath: getChromePath(),
      headless: false,
    });

    const page = await browser.newPage();
    const response = await page.goto(url, {
      waitUntil: 'networkidle2',
      timeout: 30000,
    });

    if (!response) throw new Error('No response from server.');

    let status = response.status();
    const title = await page.title();
    status = await checkForFragment(url, page, status);
    log(`${status}; page title: '${title}'`);

    return status;
  } catch (error) {
    console.error(`Error fetching ${url}:`, error.message);
    return null;
  } finally {
    if (browser) await browser.close();
  }
}

export function isHttp2XX(status) {
  return status && status >= 200 && status < 300;
}

// npmjs.com answers headless clients with 403, or 429 under Cloudflare's rate
// limiting; on a package URL, neither is a verdict on the package.
export function isNpmjsBotWall(status, url) {
  return (status === 403 || status === 429) && NPMJS_URL_REGEX.test(url);
}

export async function getUrlStatus(url, _verbose = false) {
  verbose = _verbose;

  let status = await getUrlHeadless(url);
  if (
    isHttp2XX(status) ||
    status === 404 ||
    status === STATUS_OK_BUT_FRAG_NOT_FOUND
  ) {
    return status;
  }

  // npmjs.com bot walls say nothing about the package; ask the npm CLI instead.
  if (isNpmjsBotWall(status, url)) {
    const _status = checkNpmPackageUrlViaCLI(url);
    if (isHttp2XX(_status)) return _status;
  }

  // Retry in a visible browser (local runs only).
  const isCI = !!process.env.CI || !!process.env.CHROME_PATH;
  if (isCI) return status;

  log(`\n\t retrying in browser ... `);
  status = await getUrlInBrowser(url);
  return status;
}

async function mainCLI() {
  const url = process.argv[2];
  verbose = !process.argv.includes('--quiet') && !process.argv.includes('-q');

  if (!url) {
    console.error(`Usage: ${process.argv[1]} URL`);
    process.exit(1);
  }

  const status = await getUrlStatus(url, verbose);
  console.log({ status });

  process.exit(isHttp2XX(status) ? 0 : 1);
}

if (import.meta.url === `file://${process.argv[1]}`) await mainCLI();

// Extract the package name (@scope/package or package) from an npmjs.com URL.
export function npmPackageNameFromUrl(url) {
  const match = url.match(NPMJS_URL_REGEX);
  if (!match) return null;

  // Group 1 is the full package name (@scope/package or package). Reject
  // anything that isn't a syntactically valid package name: the result is
  // passed to the npm CLI.
  const name = match[1];
  return NPM_PACKAGE_NAME_REGEX.test(name) ? name : null;
}

function checkNpmPackageUrlViaCLI(url) {
  const packageName = npmPackageNameFromUrl(url);

  if (!packageName) {
    log(`Unable to extract package name from: ${url}`);
    return 404;
  }

  try {
    // execFileSync with an argument array: no shell, no interpolation. The
    // output must name the package back: npm exits 0 for things that aren't
    // packages too (`npm view --version name` prints npm's own version).
    const name = execFileSync('npm', ['view', packageName, 'name'], {
      encoding: 'utf-8',
      stdio: ['pipe', 'pipe', 'pipe'],
    }).trim();
    if (name !== packageName) {
      log(`> npm view '${packageName}' returned '${name}': not a package`);
      return 404;
    }
    log(`> npm view '${packageName}' successful: package exists`);
    return STATUS_OK_BY_ANALYSIS;
  } catch (error) {
    log(`> npm view '${packageName}' failed: package not found`);
    return 404;
  }
}

function getChromePath() {
  if (process.env.CHROME_PATH) {
    return process.env.CHROME_PATH;
  }

  // `@stable`: Chrome for Testing's current Stable build rather than the build
  // the locked puppeteer pins, which trails Stable and its security fixes.
  const puppeteerChromeInstallArgs = [
    'exec',
    '--no',
    '--',
    'puppeteer',
    'browsers',
    'install',
    'chrome@stable',
  ];

  try {
    // Install Chrome if not present, or just return the path if already
    // installed.
    const output = execFileSync('npm', puppeteerChromeInstallArgs, {
      encoding: 'utf-8',
      stdio: ['pipe', 'pipe', 'ignore'],
    }).trim();

    // Output is of the form: chrome@<buildID> <path>
    const spaceIndex = output.indexOf(' ');
    if (spaceIndex !== -1) {
      const path = output.substring(spaceIndex + 1);
      return path;
    }
  } catch (error) {
    // Fall through to the throw below
  }

  throw new Error(
    `Chrome not found. Install with: npm ${puppeteerChromeInstallArgs.join(' ')}`,
  );
}

// Returns true iff status is a 404 that we trust: crates.io 404s are
// unreliable (see the body-analysis branch in getUrlHeadless).
export function isStatusNotFound(status, url = '') {
  if (url && url.startsWith(cratesIoURL)) return false;
  return status === 404;
}

export function log(...args) {
  if (!verbose) return;
  const lastArg = args[args.length - 1];
  if (typeof lastArg === 'string' && lastArg.endsWith(' ')) {
    process.stdout.write(args.join(' '));
  } else {
    console.log(...args);
  }
}

// Verbose regex (like Perl's /x flag): whitespace and `#` comments stripped.
function regexX(pattern, flags = '') {
  const cleaned = pattern
    .replace(/\s+#.*$/gm, '') // strip `#` comments
    .replace(/\s+/g, '');
  return new RegExp(cleaned, flags);
}
