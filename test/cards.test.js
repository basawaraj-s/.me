import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { initCards } from '../src/modules/cards.js';

class FakeElement {
  constructor(attrs = {}) {
    this.attrs = { ...attrs };
    this.dataset = {};
    this.listeners = new Map();
    this.classes = new Set();
    this.classList = {
      add: (name) => this.classes.add(name),
      remove: (name) => this.classes.delete(name),
      toggle: (name, force) => {
        if (force !== undefined) {
          force ? this.classes.add(name) : this.classes.delete(name);
          return force;
        }
        if (this.classes.has(name)) {
          this.classes.delete(name);
          return false;
        }
        this.classes.add(name);
        return true;
      },
      contains: (name) => this.classes.has(name),
    };
    this.style = {};
    this.height = 0;
    this.opacity = 0;
    this.y = 0;
    this.rotate = 0;
  }

  getAttribute(name) {
    return this.attrs[name] ?? null;
  }

  setAttribute(name, val) {
    this.attrs[name] = String(val);
  }

  addEventListener(type, listener) {
    this.listeners.set(type, listener);
  }

  querySelector(sel) {
    if (sel === '.scope') return new FakeElement();
    if (sel === '.impact') return new FakeElement();
    if (sel === '.expand-hint') return new FakeElement();
    return null;
  }
}

test('index.html contains Learning section and McKinsey Forward Program card', async () => {
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(html, /id="learning-heading"[\s\S]*?Learning/);
  assert.match(html, /McKinsey Forward Program/);
  assert.match(html, /role="button"/);
  assert.match(html, /aria-expanded="false"/);
});

test('initCards sets up click and keyboard accordion toggle', () => {
  const card = new FakeElement({ 'aria-expanded': 'false' });

  globalThis.document = {
    querySelectorAll: (sel) => (sel === '.card' ? [card] : []),
  };
  globalThis.matchMedia = () => ({ matches: true });

  let toggledCard = null;
  let toggledState = null;

  try {
    const api = initCards({
      onToggle: (c, expanded) => {
        toggledCard = c;
        toggledState = expanded;
      },
    });

    assert.equal(typeof api.toggle, 'function');
    assert.equal(typeof api.setExpanded, 'function');

    // Trigger click listener
    const clickHandler = card.listeners.get('click');
    assert.equal(typeof clickHandler, 'function');
    clickHandler();

    assert.equal(card.classList.contains('is-expanded'), true);
    assert.equal(card.getAttribute('aria-expanded'), 'true');
    assert.equal(toggledCard, card);
    assert.equal(toggledState, true);

    // Trigger Enter keydown
    let prevented = false;
    const keyHandler = card.listeners.get('keydown');
    keyHandler({
      key: 'Enter',
      preventDefault: () => { prevented = true; },
    });

    assert.equal(prevented, true);
    assert.equal(card.classList.contains('is-expanded'), false);
    assert.equal(card.getAttribute('aria-expanded'), 'false');
    assert.equal(toggledState, false);
  } finally {
    delete globalThis.document;
    delete globalThis.matchMedia;
  }
});
