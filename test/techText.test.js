import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { initTechText } from '../src/modules/techText.js';

test('index.html keeps QuoteDockBlock in .me-bottom and mounts #ldock standalone in #stage', async () => {
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(html, /class="me-bottom"[\s\S]*?class="quote-dock"[\s\S]*?id="tech-text"[\s\S]*?id="techTextCanvas"/);
  assert.doesNotMatch(html, /id="ldockSlot"/);
  assert.match(html, /id="stage"[\s\S]*?id="ldock"[\s\S]*?id="ldRail"[\s\S]*?class="ld-tabs"[\s\S]*?class="ld-sep"[\s\S]*?class="ld-actions"[\s\S]*?aria-label="GitHub"[\s\S]*?aria-label="LinkedIn"[\s\S]*?aria-label="Email"[\s\S]*?id="resumeBtn"/);
});

test('index.html preloads ./portrait-sketch.png instead of unused /photo.webp', async () => {
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(html, /rel="preload"[^>]*href="\.\/portrait-sketch\.png"/);
  assert.doesNotMatch(html, /rel="preload"[^>]*href="\/photo\.webp"/);
});

test('index.html uses icon-only #ldock nav buttons with accessible labels', async () => {
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  assert.doesNotMatch(html, /class="ld-label"/);
  assert.match(html, /id="tab-me"[\s\S]*?aria-label="Me"[\s\S]*?data-lucide="user"/);
  assert.match(html, /id="tab-projects"[\s\S]*?aria-label="Projects"[\s\S]*?data-lucide="folder"/);
  assert.match(html, /id="tab-experience"[\s\S]*?aria-label="Experience"[\s\S]*?data-lucide="briefcase"/);
  assert.match(html, /id="resumeBtn"[\s\S]*?aria-label="Download resume \(coming soon\)"[\s\S]*?data-lucide="download"/);
});

test('initTechText returns undefined when #tech-text DOM is missing', () => {
  globalThis.document = {
    getElementById: () => null,
    createElement: () => ({}),
  };
  try {
    assert.equal(initTechText(), undefined);
  } finally {
    delete globalThis.document;
  }
});
