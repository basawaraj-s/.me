import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { initGlitchGrid } from '../src/modules/glitchGrid.js';

test('index.html includes #glitchCanvas background inside #stage', async () => {
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(html, /id="stage"[\s\S]*?id="glitchCanvas"/);
  assert.match(html, /class="glitch-bg"/);
});

test('initGlitchGrid returns undefined when canvas is missing or reduced motion is enabled', () => {
  globalThis.document = {
    getElementById: () => null,
  };
  try {
    assert.equal(initGlitchGrid(), undefined);
  } finally {
    delete globalThis.document;
  }

  globalThis.document = {
    getElementById: () => ({}),
  };
  globalThis.window = {
    matchMedia: () => ({ matches: true }),
  };
  try {
    assert.equal(initGlitchGrid(), undefined);
  } finally {
    delete globalThis.document;
    delete globalThis.window;
  }
});
