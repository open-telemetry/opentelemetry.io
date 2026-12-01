// Checks the Ecosystem-section rules in the generated Netlify `_redirects`
// file. Netlify applies the first matching rule, and only a forced rule
// overrides a published page, so presence isn't enough: each rule must be
// forced, and the Demo and distributions rules must precede the catch-all.
//
// It reads the built site, so it skips when `public/` is absent.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
  '..',
);
const publicDir = path.join(repoRoot, 'public');
const redirectsPath = path.join(publicDir, '_redirects');

const DEFAULT_LANG = 'en';
const EXPLORER = 'https://explorer.opentelemetry.io/';
const IN_SITE_TARGETS = {
  demo: '/docs/demo/',
  distributions: '/docs/collector/distributions/',
};

if (!fs.existsSync(redirectsPath)) {
  test(
    'ecosystem redirects (skipped: no build)',
    { skip: 'run `npm run build` first' },
    () => {},
  );
} else {
  const rules = fs
    .readFileSync(redirectsPath, 'utf8')
    .split('\n')
    .map((line) => line.trim().split(/\s+/))
    .filter(([from]) => from && !from.startsWith('#'));
  const indexOfRule = (from) => rules.findIndex(([f]) => f === from);

  const locales = fs
    .readdirSync(path.join(repoRoot, 'content'), { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && entry.name !== DEFAULT_LANG)
    .map((entry) => entry.name);
  const sitePrefixes = ['', ...locales.map((lang) => `/${lang}`)];

  test('every site is covered', () => {
    assert.ok(locales.length > 0, 'locales are discovered under content/');
  });

  for (const prefix of sitePrefixes) {
    const section = `${prefix}/ecosystem`;
    const expected = [[section, EXPLORER]];
    for (const [page, target] of Object.entries(IN_SITE_TARGETS)) {
      expected.push([`${section}/${page}`, `${prefix}${target}`]);
    }

    test(`${section} paths are redirected by forced rules`, () => {
      for (const [from, to] of expected) {
        for (const pattern of [from, `${from}/*`]) {
          assert.deepStrictEqual(
            rules[indexOfRule(pattern)],
            [pattern, to, '302!'],
            `${pattern} is redirected to ${to}`,
          );
        }
      }
    });

    test(`${section} page rules precede the catch-all`, () => {
      const catchAll = indexOfRule(`${section}/*`);
      for (const page of Object.keys(IN_SITE_TARGETS)) {
        const pageRule = indexOfRule(`${section}/${page}/*`);
        assert.ok(
          pageRule >= 0 && pageRule < catchAll,
          `${section}/${page}/* precedes ${section}/*`,
        );
      }
    });

    test(`${section} in-site targets are published`, () => {
      for (const target of Object.values(IN_SITE_TARGETS)) {
        assert.ok(
          fs.existsSync(path.join(publicDir, prefix, target, 'index.html')),
          `${prefix}${target} is published`,
        );
      }
    });
  }
}
