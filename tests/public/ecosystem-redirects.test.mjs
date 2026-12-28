// This suite checks the Ecosystem redirect rules in the built site's
// `_redirects` file. For the rules' rationale, see
// `layouts/_partials/redirects/ecosystem.txt`.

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

if (!fs.existsSync(path.join(publicDir, 'index.html'))) {
  test(
    'ecosystem redirects (skipped: no build)',
    { skip: 'run `npm run build` first' },
    () => {},
  );
} else {
  const redirects = fs.existsSync(redirectsPath)
    ? fs.readFileSync(redirectsPath, 'utf8')
    : '';
  const rules = redirects
    .split('\n')
    .map((line) => line.trim().split(/\s+/))
    .filter(([from]) => from && !from.startsWith('#'));
  const indexOfRule = (from) => rules.findIndex(([f]) => f === from);

  const locales = fs
    .readdirSync(path.join(repoRoot, 'content'), { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && entry.name !== DEFAULT_LANG)
    .map((entry) => entry.name);
  const sitePrefixes = ['', ...locales.map((lang) => `/${lang}`)];

  test('rules and locales are found', () => {
    assert.ok(rules.length > 0, '_redirects has rules');
    assert.ok(locales.length > 0, 'locales are discovered under content/');
  });

  for (const prefix of sitePrefixes) {
    const section = `${prefix}/ecosystem`;
    const catchAll = `${section}/*`;
    const pageRules = Object.entries(IN_SITE_TARGETS).map(([page, target]) => [
      `${section}/${page}/*`,
      `${prefix}${target}`,
    ]);

    test(`${section} has forced redirect rules`, () => {
      for (const [from, to] of [...pageRules, [catchAll, EXPLORER]]) {
        assert.deepStrictEqual(
          rules[indexOfRule(from)],
          [from, to, '302!'],
          `${from} rule`,
        );
      }
    });

    test(`${section} page rules precede the catch-all`, () => {
      for (const [from] of pageRules) {
        const pageRule = indexOfRule(from);
        assert.ok(
          pageRule >= 0 && pageRule < indexOfRule(catchAll),
          `${from} precedes ${catchAll}`,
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
