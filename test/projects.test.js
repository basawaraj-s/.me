import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { initProjects } from '../src/modules/projects.js';

test('index.html contains EquipLease featured folder, project archive grid, and reader dialog', async () => {
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(html, /id="projFeatured"/);
  assert.match(html, /EquipLease\./);
  assert.match(html, /id="projGrid"/);
  assert.match(html, /id="projectDialog"/);
});

test('projects.js defines NearbyNest, Temple & Festival Ticketing, and Tech_Tribe', async () => {
  const src = await readFile(new URL('../src/modules/projects.js', import.meta.url), 'utf8');
  assert.match(src, /NearbyNest/);
  assert.match(src, /Temple & Festival Ticketing/);
  assert.match(src, /Tech_Tribe — Robo Race Bot/);
});

test('initProjects returns undefined when archive DOM is missing', () => {
  globalThis.document = {
    getElementById: () => null,
  };
  try {
    assert.equal(initProjects(), undefined);
  } finally {
    delete globalThis.document;
  }
});
