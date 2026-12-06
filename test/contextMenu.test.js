import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { initContextMenu } from '../src/modules/contextMenu.js';

class FakeElement {
  constructor(dataset = {}) {
    this.dataset = dataset;
    this.listeners = new Map();
    this.classes = new Set();
    this.classList = {
      add: (name) => this.classes.add(name),
      remove: (name) => this.classes.delete(name),
      toggle: (name, enabled) => enabled ? this.classes.add(name) : this.classes.delete(name),
      contains: (name) => this.classes.has(name),
    };
    this.style = {
      setProperty() {},
    };
  }

  addEventListener(type, listener) {
    this.listeners.set(type, listener);
  }

  querySelectorAll(selector) {
    return selector === '.ctx-item' ? [refreshItem] : [];
  }

  getBoundingClientRect() {
    return { width: 240, height: 300 };
  }

  focus() {}

  remove() {
    this.removed = true;
  }
}

const refreshItem = new FakeElement({ action: 'refresh' });
const ctxMenu = new FakeElement();
let documentListeners;
let windowListeners;
let reloadCount;
let backdrop;

test('right-click menu exposes Refresh page and reloads when selected', async () => {
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(html, /data-action="refresh"[\s\S]*?Refresh page/);

  documentListeners = new Map();
  windowListeners = new Map();
  reloadCount = 0;
  backdrop = null;

  globalThis.window = {
    __portfolioReady: true,
    innerWidth: 1280,
    innerHeight: 720,
    location: { reload: () => reloadCount++ },
    addEventListener: (type, listener) => windowListeners.set(type, listener),
  };
  globalThis.document = {
    body: { appendChild: (element) => { backdrop = element; } },
    getElementById: (id) => id === 'ctxMenu' ? ctxMenu : null,
    querySelector: () => null,
    createElement: () => new FakeElement(),
    addEventListener: (type, listener) => documentListeners.set(type, listener),
  };
  globalThis.requestAnimationFrame = (callback) => callback();

  try {
    initContextMenu();

    let prevented = false;
    documentListeners.get('contextmenu')({
      clientX: 10,
      clientY: 10,
      preventDefault: () => { prevented = true; },
    });

    assert.equal(prevented, true);
    assert.equal(ctxMenu.classList.contains('is-open'), true);

    ctxMenu.listeners.get('click')({
      target: { closest: () => refreshItem },
    });

    assert.equal(reloadCount, 1);
    assert.equal(ctxMenu.classList.contains('is-open'), false);
    assert.equal(backdrop.removed, true);
  } finally {
    delete globalThis.window;
    delete globalThis.document;
    delete globalThis.requestAnimationFrame;
  }
});
