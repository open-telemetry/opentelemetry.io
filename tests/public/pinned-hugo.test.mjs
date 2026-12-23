// Fails when the built site's generator isn't the Hugo version that
// `config.hugo` pins:
// https://opentelemetry.io/site/build/dependencies/#hugo-update
// Without a root `index.html`, the check skips.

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
const indexPath = path.join(repoRoot, 'public', 'index.html');

if (!fs.existsSync(indexPath)) {
  test(
    'pinned Hugo (skipped: no build)',
    { skip: 'run `npm run build` first' },
    () => {},
  );
} else {
  test('guard: the pinned Hugo built the site', () => {
    const { hugo } = JSON.parse(
      fs.readFileSync(path.join(repoRoot, 'package.json'), 'utf8'),
    ).config;
    const generator = fs
      .readFileSync(indexPath, 'utf8')
      .match(/<meta name="?generator"? content="([^"]*)"/)?.[1];
    assert.strictEqual(
      generator,
      `Hugo ${hugo}`,
      'home page generator is the pinned Hugo',
    );
  });
}
