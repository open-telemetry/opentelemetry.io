/**
 * Live redirect checks for site-level routing behavior. These are not tied to a
 * particular Edge Function and should stay focused on externally visible
 * redirect semantics.
 */

import assert from 'node:assert/strict';
import test from 'node:test';

import { absUrl, baseRef } from '../lib/live-check-base.mjs';

const htmlRedirectPath = '/docs.html';
const regularAliasPath = '/site/testing/tests/regular-alias/';
const noMarkdownAliasPath = '/site/testing/tests/no-md-alias/';
const GROUPED_LIVE_CHECK_ENV = 'SITE_LIVE_CHECK_GROUPED';

// The Ecosystem section's pages are still published, so a redirect from one of
// them also shows that its rule is forced.
const explorerUrl = 'https://explorer.opentelemetry.io/';
const ecosystemRedirects = [
  ['/ecosystem/', explorerUrl],
  ['/ecosystem/registry/adding/', explorerUrl],
  ['/ecosystem/registry/no-such-entry', explorerUrl],
  ['/ecosystem/demo/', '/docs/demo/'],
  ['/ecosystem/distributions/', '/docs/collector/distributions/'],
  ['/ja/ecosystem/registry/', explorerUrl],
  ['/ja/ecosystem/demo/', '/ja/docs/demo/'],
];

async function fetchRedirect(path, method = 'GET', accept = 'text/html') {
  const ref = baseRef();
  const url = absUrl(path, ref);
  const res = await fetch(url, {
    method,
    headers: { accept },
    redirect: 'manual',
  });

  return { ref, res, url };
}

export function registerLiveChecks(registerTest = test) {
  registerTest('GET /docs.html → redirect toward /docs/', async () => {
    const { res, url } = await fetchRedirect(htmlRedirectPath);

    assert.match(String(res.status), /^3\d\d$/, 'HTTP status');

    const loc = res.headers.get('location');
    assert.ok(loc, 'Location');
    const target = new URL(loc, url);
    assert.match(target.pathname, /^\/docs\/?$/, 'Location');
  });

  registerTest('HEAD /docs.html → redirect toward /docs/', async () => {
    const { res, url } = await fetchRedirect(htmlRedirectPath, 'HEAD');
    const buf = await res.arrayBuffer();

    assert.match(String(res.status), /^3\d\d$/, 'HTTP status');

    const loc = res.headers.get('location');
    assert.ok(loc, 'Location');
    const target = new URL(loc, url);
    assert.match(target.pathname, /^\/docs\/?$/, 'Location');
    assert.strictEqual(buf.byteLength, 0, 'Response body');
  });

  registerTest(
    'GET /site/testing/tests/regular-alias/ → redirect toward canonical page',
    async () => {
      const { res, url } = await fetchRedirect(regularAliasPath);

      assert.match(String(res.status), /^3\d\d$/, 'HTTP status');

      const loc = res.headers.get('location');
      assert.ok(loc, 'Location');
      const target = new URL(loc, url);
      assert.strictEqual(
        target.pathname,
        '/site/testing/tests/regular/',
        'Location',
      );
    },
  );

  registerTest(
    'GET /site/testing/tests/no-md-alias/ → redirect toward canonical page',
    async () => {
      const { res, url } = await fetchRedirect(noMarkdownAliasPath);

      assert.match(String(res.status), /^3\d\d$/, 'HTTP status');

      const loc = res.headers.get('location');
      assert.ok(loc, 'Location');
      const target = new URL(loc, url);
      assert.strictEqual(
        target.pathname,
        '/site/testing/tests/no-md/',
        'Location',
      );
    },
  );

  for (const [path, target] of ecosystemRedirects) {
    for (const accept of ['text/html', 'text/markdown']) {
      registerTest(
        `GET ${path} (${accept}) → redirect to ${target}`,
        async () => {
          const { res, url } = await fetchRedirect(path, 'GET', accept);

          assert.strictEqual(res.status, 302, 'HTTP status');

          const loc = res.headers.get('location');
          assert.ok(loc, 'Location');
          assert.strictEqual(
            new URL(loc, url).href,
            new URL(target, url).href,
            'Location',
          );
        },
      );
    }
  }
}

if (process.env[GROUPED_LIVE_CHECK_ENV] !== '1') {
  registerLiveChecks();
}
