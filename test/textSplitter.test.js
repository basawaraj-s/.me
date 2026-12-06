import assert from 'node:assert/strict';
import test from 'node:test';
import { splitText } from '../src/modules/textSplitter.js';

class FakeElement {
  constructor(text = '') {
    this.textContent = text;
    this.children = [];
    this.attributes = {};
  }

  append(...elements) {
    this.children.push(...elements);
  }

  appendChild(element) {
    this.children.push(element);
  }

  setAttribute(name, value) {
    this.attributes[name] = value;
  }
}

test('splits text once while keeping the full heading available to assistive tech', () => {
  const originalDocument = globalThis.document;
  globalThis.document = {
    createElement: () => new FakeElement(),
    createTextNode: (text) => ({ textContent: text }),
  };

  try {
    const title = new FakeElement('  Be   curious  ');
    const result = splitText(title, 'words', true);
    assert.deepEqual(result.units.map((unit) => unit.textContent), ['Be', 'curious']);
    assert.equal(title.children[0].className, 'sr-only');
    assert.equal(title.children[0].textContent, 'Be curious');
    assert.equal(title.children[1].attributes['aria-hidden'], 'true');
    assert.strictEqual(splitText(title, 'words', true), result);
    assert.equal(title.children.length, 2);
  } finally {
    globalThis.document = originalDocument;
  }
});

test('splits individual characters and leaves a null element empty', () => {
  const originalDocument = globalThis.document;
  globalThis.document = {
    createElement: () => new FakeElement(),
    createTextNode: (text) => ({ textContent: text }),
  };

  try {
    const label = new FakeElement('A B');
    assert.deepEqual(splitText(label, 'chars', false).units.map((unit) => unit.textContent), ['A', '\u00A0', 'B']);
    assert.deepEqual(splitText(null, 'words', true), { units: [] });
  } finally {
    globalThis.document = originalDocument;
  }
});
