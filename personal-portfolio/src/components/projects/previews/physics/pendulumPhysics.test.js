import test from 'node:test';
import assert from 'node:assert/strict';
import {
  advance, approximatePeriod, defaults, dragAngle, gravityPresets, pivot, point,
  radians, releaseState, timestep, visualLength,
} from './pendulumPhysics.js';
import { change, experiment, frame } from './experiment.js';
import { watchFrames } from './watchFrames.js';

function near(actual, expected, tolerance = 1e-9) {
  assert.ok(Math.abs(actual - expected) < tolerance, actual + ' vs ' + expected);
}

function simulate(settings, seconds, hz = 60) {
  const motion = releaseState(settings);
  for (let i = 0; i < seconds * hz; i++) advance(motion, settings, 1 / hz);
  return motion;
}

for (const [length, gravity, expected] of [
  [1, 9.81, 2.006], [2, 9.81, 2.837], [.5, 9.81, 1.419],
  [1, 1.62, 4.937], [1, 3.71, 3.262],
]) {
  test('small-angle period for ' + length + ' m at ' + gravity + ' m/s²', () => {
    const settings = { length, gravity, release: 1 };
    near(approximatePeriod(settings), expected, .0005);
    near(simulate(settings, 10).measured, approximatePeriod(settings), .00011);
  });
}

test('measurement requires a full cycle between like-direction crossings', () => {
  for (const release of [-60, 60]) {
    const settings = { ...defaults, release };
    const motion = simulate(settings, 2);
    assert.ok(motion.lastCrossing);
    assert.equal(motion.measured, null);
    const measured = simulate(settings, 3).measured;
    assert.ok(measured > approximatePeriod(settings));
    near(measured, 2.153, .001);
  }
});

test('length slows and gravity speeds the nonlinear pendulum', () => {
  const earth = simulate(defaults, 5).measured;
  assert.ok(simulate({ ...defaults, length: 2 }, 5).measured > earth);
  assert.ok(simulate({ ...defaults, gravity: gravityPresets.Jupiter }, 5).measured < earth);
});

test('fixed steps agree at different refresh rates and cap a long frame', () => {
  const reference = simulate(defaults, 10);
  for (const fps of [30, 75, 90, 120, 144]) {
    const other = simulate(defaults, 10, fps);
    near(other.theta, reference.theta);
    near(other.omega, reference.omega);
    near(other.measured, reference.measured);
  }
  advance(reference, defaults, 300);
  near(reference.time, 10.1);
});

test('mechanical energy stays within 0.01% for 120 seconds at maximum g/L', () => {
  const settings = { length: .5, gravity: gravityPresets.Jupiter, release: 60 };
  const { gravity, length } = settings;
  const energy = ({ theta, omega }) => .5 * (length * omega) ** 2 + gravity * length * (1 - Math.cos(theta));
  const motion = releaseState(settings);
  const initial = energy(motion);
  for (let i = 0; i < 120 / timestep; i++) {
    advance(motion, settings, timestep);
    near(energy(motion) / initial, 1, .0001);
  }
});

test('zero displacement and velocity stay still with no spurious measurement', () => {
  const motion = simulate({ ...defaults, release: 0 }, 20);
  assert.equal(motion.theta, 0);
  assert.equal(motion.omega, 0);
  assert.equal(motion.measured, null);
});

test('drag inversion, constant radius, stand clearance and both angle stops', () => {
  for (let tenth = 5; tenth <= 20; tenth++) {
    const radius = visualLength(tenth / 10);
    for (let deg = -60; deg <= 60; deg++) {
      const [x, y] = point(deg * radians, radius);
      near(Math.hypot(x - pivot.x, y - pivot.y), radius);
      near(dragAngle(x, y), deg);
      // The post ends at x=36, arm at y=54 and foot at x=113, y=223.
      assert.ok(x - 23 > 36 && x + 23 < 436 && y - 23 > 54 && y + 23 < 274);
      // Two boxes enclose the stepped/sloping base. Measure from the circle
      // to each nearest edge, including the corners of the base.
      for (const [right, top] of [[106, 223], [114, 229]]) {
        assert.ok(Math.hypot(Math.max(x - right, 0), Math.max(top - y, 0)) > 23);
      }
    }
  }
  assert.equal(dragAngle(-500, 0), -60);
  assert.equal(dragAngle(500, 0), 60);
});

test('pause freezes the integrator and resume continues uninterrupted', () => {
  let state = change(experiment(), 'play');
  frame(state, .062);
  state = change(state, 'play');
  const snapshot = { ...state.motion };
  frame(state, 100);
  assert.deepEqual(state.motion, snapshot);
  state = change(state, 'play');
  frame(state, .038);
  assert.deepEqual(state.motion.theta, simulate(defaults, .1, 10).theta);
  assert.deepEqual(state.motion.omega, simulate(defaults, .1, 10).omega);
});

test('drag, cancellation, release, rapid parameter changes and reset', () => {
  let state = change(experiment(), 'example');
  state = change(state, 'drag', -41);
  frame(state, .1);
  assert.equal(state.motion.time, 0);
  assert.equal(state.step, null);
  state = change(state, 'cancel');
  assert.equal(state.playing, false);
  state = change(change(state, 'drag', 31), 'release');
  assert.equal(state.motion.omega, 0);
  for (let i = 0; i < 200; i++) {
    frame(state, .1);
    state = change(state, 'settings', { length: .5 + (i % 16) / 10 });
    assert.ok(state.playing);
    assert.equal(state.motion.theta, 31 * radians);
    assert.equal(state.motion.omega, 0);
    assert.equal(state.motion.measured, null);
  }
  assert.deepEqual(change(state, 'reset'), experiment());
});

test('reduced motion waits for explicit Play after a drag and zero stays at rest', () => {
  const held = change(experiment(), 'drag', -25);
  const released = change(held, 'release', { reducedMotion: true });
  assert.equal(released.playing, false);
  assert.equal(change(released, 'play').playing, true);
  assert.equal(change(change(experiment(), 'drag', 0), 'release').playing, false);
});

test('example finishes on the Moon after 13.5 s and accepts interruption', () => {
  let state = change(experiment(), 'example');
  const seen = new Set();
  for (let i = 0; i < 810; i++) {
    seen.add(state.step);
    state = frame(state, 1 / 60);
  }
  assert.deepEqual([...seen], [0, 1, 2]);
  assert.equal(state.step, null);
  assert.equal(state.playing, false);
  assert.equal(state.settings.gravity, 1.62);
  near(state.motion.measured, 5.022, .002);
  state = change(change(state, 'example'), 'settings', { length: .7 });
  for (let i = 0; i < 200; i++) state = frame(state, .1);
  assert.equal(state.settings.length, .7);
  assert.equal(state.step, null);
});

test('frame scheduler suspends, resumes with zero delta and disposes without duplicates', () => {
  let visibility, intersect, disconnected = false;
  const frames = new Map();
  let id = 0;
  const elapsed = [];
  const env = {
    document: {
      hidden: false,
      addEventListener(name, fn) { visibility = fn; },
      removeEventListener(name, fn) { if (visibility === fn) visibility = null; },
    },
    IntersectionObserver: class {
      constructor(fn) { intersect = show => fn([{ isIntersecting: show }]); }
      observe() {}
      disconnect() { disconnected = true; }
    },
    requestAnimationFrame(fn) { frames.set(++id, fn); return id; },
    cancelAnimationFrame(handle) { frames.delete(handle); },
  };
  function tick(time) {
    assert.equal(frames.size, 1);
    const [[handle, fn]] = frames;
    frames.delete(handle);
    fn(time);
  }
  Object.assign(globalThis, env);
  try {
    const cleanup = watchFrames({}, delta => elapsed.push(delta));
    assert.equal(frames.size, 0);
    intersect(true);
    intersect(true);
    tick(0);
    tick(20);
    intersect(false);
    assert.equal(frames.size, 0);
    intersect(true);
    tick(9000);
    document.hidden = true;
    visibility();
    assert.equal(frames.size, 0);
    document.hidden = false;
    visibility();
    visibility();
    tick(30000);
    assert.deepEqual(elapsed, [0, .02, 0, 0]);
    cleanup();
    intersect(true);
    assert.equal(frames.size, 0);
    assert.equal(visibility, null);
    assert.ok(disconnected);
  } finally {
    for (const key of Object.keys(env)) delete globalThis[key];
  }
});
