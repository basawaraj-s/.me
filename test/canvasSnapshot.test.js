import assert from 'node:assert/strict';
import test from 'node:test';
import { copyCanvasSnapshots } from '../src/modules/canvasSnapshot.js';

/** @param {string} id - ID of the test canvas. */
function fakeCanvas(id) {
  const calls = [];
  return {
    id,
    width: 100,
    height: 50,
    calls,
    getContext: () => ({ drawImage: (...args) => calls.push(args) }),
  };
}

/** @param {Array<ReturnType<typeof fakeCanvas>>} canvases - Children to expose. */
function root(canvases) {
  return { querySelectorAll: () => canvases };
}

test('copies every named canvas to its matching split-stage clone', () => {
  const portrait = fakeCanvas('art');
  const second = fakeCanvas('graph');
  second.width = 320;
  const copiedPortrait = fakeCanvas('split-clone-art');
  const copiedSecond = fakeCanvas('split-clone-graph');

  assert.equal(
    copyCanvasSnapshots(root([portrait, second]), root([copiedSecond, copiedPortrait])),
    2,
  );
  assert.equal(copiedSecond.width, 320);
  assert.deepEqual(copiedSecond.calls[0], [second, 0, 0]);
  assert.deepEqual(copiedPortrait.calls[0], [portrait, 0, 0]);
});

test('ignores canvases that have no corresponding source or 2D context', () => {
  const source = fakeCanvas('art');
  const absent = fakeCanvas('split-clone-other');
  const unsupported = fakeCanvas('split-clone-art');
  unsupported.getContext = () => null;

  assert.equal(copyCanvasSnapshots(root([source]), root([absent, unsupported])), 0);
  assert.equal(absent.calls.length, 0);
});
