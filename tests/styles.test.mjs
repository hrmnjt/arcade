import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { test } from 'node:test';

const PUBLIC = new URL('../public/', import.meta.url);
const BASE = join('shared', 'base.css');

// The custom properties a stylesheet sets, such as "--paper".
function defined(css) {
  const rules = css.replace(/\/\*[\s\S]*?\*\//g, '');
  return new Set([...rules.matchAll(/(--[\w-]+)\s*:/g)].map((match) => match[1]));
}

const read = (file) => readFile(new URL(file, PUBLIC), 'utf8');

test('no stylesheet reuses a name from the shared palette for something else', async () => {
  // A page that sets its own --card, say for a size, quietly loses the shared
  // colour everywhere below: var(--card) is then not a colour and paints nothing.
  const shared = defined(await read(BASE));
  for (const name of ['--paper', '--card', '--ink', '--muted', '--hue-1', '--font']) {
    assert.ok(shared.has(name), `base.css should set ${name}`);
  }
  const files = (await readdir(PUBLIC, { recursive: true }))
    .filter((file) => file.endsWith('.css') && file !== BASE);
  assert.ok(files.length >= 4, `only found ${files.join(', ')}`);
  for (const file of files) {
    for (const name of defined(await read(file))) {
      assert.ok(!shared.has(name), `${file} sets ${name}, which belongs to shared/base.css`);
    }
  }
});
