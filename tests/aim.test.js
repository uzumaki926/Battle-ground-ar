import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getCameraPose,
  normalizeDegrees,
  projectTarget,
  radarPosition,
  shortestAngleDelta,
} from '../src/aim.js';

const target = {
  id: 'drone-a',
  type: 'drone',
  bearing: 120,
  elevation: 4,
  range: 6,
  fallbackX: 60,
  fallbackY: 40,
};

test('normalizes headings and chooses the short turn across north', () => {
  assert.equal(normalizeDegrees(-10), 350);
  assert.equal(normalizeDegrees(730), 10);
  assert.equal(shortestAngleDelta(2, 358), 4);
  assert.equal(shortestAngleDelta(358, 2), -4);
});

test('calibrated portrait device pose points level when beta is 90 degrees', () => {
  const pose = getCameraPose({ alpha: 0, beta: 90, gamma: 0 }, 0);
  assert.ok(pose);
  assert.ok(Math.abs(shortestAngleDelta(pose.yaw, 0)) < 0.01);
  assert.ok(Math.abs(pose.pitch) < 0.01);
});

test('ignores incomplete orientation events instead of inventing a zero heading', () => {
  assert.equal(getCameraPose({ alpha: null, beta: null, gamma: null }), null);
  assert.equal(getCameraPose({ alpha: 10, beta: 90, gamma: Number.NaN }), null);
});

test('orientation heading follows a phone turn and keeps pitch separate', () => {
  const pose = getCameraPose({ alpha: 35, beta: 90, gamma: 0 }, 0);
  assert.ok(pose);
  assert.ok(Math.abs(Math.abs(shortestAngleDelta(pose.yaw, 0)) - 35) < 0.01);
  assert.ok(Math.abs(pose.pitch) < 0.01);
});

test('a world-bearing target leaves view, then reprojects to the reticle after a turn', () => {
  const facingForward = projectTarget(target, { yaw: 0, pitch: 0 }, { seconds: 0 });
  assert.equal(facingForward.visible, false);

  const facingTarget = projectTarget(target, { yaw: 120, pitch: 4 }, { seconds: 0 });
  assert.equal(facingTarget.visible, true);
  assert.ok(Math.abs(facingTarget.screenX - 50) < 0.01);
  assert.ok(Math.abs(facingTarget.screenY - 51) < 0.01);
});

test('radar keeps off-screen world targets around the compass ring', () => {
  const position = radarPosition(target, 0, 0);
  assert.ok(position.left > 50);
  assert.ok(position.top > 50);
  assert.notDeepEqual(radarPosition(target, 120, 0), position);
});

test('sensor fallback provides an on-screen tappable target position', () => {
  const fallback = projectTarget(target, { yaw: 0, pitch: 0 }, { sensorReady: false });
  assert.equal(fallback.visible, true);
  assert.equal(fallback.screenX, 60);
  assert.equal(fallback.screenY, 40);
});
