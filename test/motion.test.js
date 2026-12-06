import test from 'node:test';
import assert from 'node:assert/strict';
import { cubicBezier, tokens } from '../src/modules/motion.js';

test('cubicBezier generates valid easing functions with boundary constraints', () => {
  const customEase = cubicBezier(0.215, 0.61, 0.355, 1);
  assert.equal(customEase(0), 0);
  assert.equal(customEase(1), 1);
  assert.ok(customEase(0.5) > 0.5, 'easeSoft is an ease-out curve, value at 0.5 must be > 0.5');
});

test('Animate UI motion tokens follow design specifications', () => {
  assert.equal(tokens.duration.disclosure, 0.35, 'Disclosure duration is 0.35s');
  assert.equal(tokens.duration.menu, 0.22, 'Menu duration is 0.22s');
  assert.equal(tokens.duration.dismiss, 0.2, 'Dismiss duration is 0.2s');
  assert.equal(tokens.scale.press, 0.97, 'scale.press is 0.97');
  assert.equal(tokens.scale.choice, 0.985, 'scale.choice is 0.985');
  assert.equal(tokens.scale.menu, 0.9, 'scale.menu is 0.9');
  assert.equal(tokens.scale.toast, 0.96, 'scale.toast is 0.96');
});

