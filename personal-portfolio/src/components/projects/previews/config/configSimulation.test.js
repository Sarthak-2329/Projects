import test from 'node:test';
import assert from 'node:assert/strict';
import {
  affectedDescendants, compare, describeChange, initialConfig, nodes,
  propagation, resolve, setAssignment, validationError,
} from './configSimulation.js';
import { reducer } from './useConfigSimulation.js';

const values = config => Object.keys(nodes).map(id => resolve(config, id).value);
const edit = (state, id, value) => reducer(state, { type: 'edit', id, value });
const advance = state => reducer(state, { type: 'advance', expected: state });

test('seven sample states resolve through the nearest override, then reset', () => {
  let state = reducer(undefined, { type: 'reset' });
  assert.deepEqual(values(state.config), [60, 55, 30, 55, 55]);
  state = edit(state, 'northstar', 75);
  assert.deepEqual(values(state.config), [60, 75, 30, 75, 75]);
  const changes = compare(state.previous, state.config);
  assert.deepEqual(affectedDescendants(changes, 'northstar').map(row => row.id), ['staging', 'production']);
  assert.deepEqual(propagation(changes, 'northstar'), { northstar: 0, staging: 390, production: 390 });
  assert.match(describeChange(changes, 'northstar'), /2 environments updated.*Development stays at 30/);
  state = edit(state, 'development', null);
  assert.deepEqual(resolve(state.config, 'development'), { value: 75, source: 'northstar', status: 'Inherited' });
  state = edit(state, 'northstar', null);
  assert.deepEqual(values(state.config), [60, 60, 60, 60, 60]);
  state = edit(state, 'production', 90);
  assert.deepEqual(values(state.config), [60, 60, 60, 60, 90]);
  state = edit(state, 'global', 120);
  assert.deepEqual(values(state.config), [120, 120, 120, 120, 90]);
  assert.deepEqual(propagation(compare(state.previous, state.config), 'global'),
    { global: 0, northstar: 390, development: 700, staging: 700 });
  assert.equal(resolve(state.config, 'staging').source, 'global');
  assert.equal(reducer(state, { type: 'reset' }).config, initialConfig);
});

test('equal assignments change sources without pulsing and unchanged edits have no impact', () => {
  const same = setAssignment(initialConfig, 'northstar', 55);
  assert.equal(same, initialConfig);
  assert.deepEqual(affectedDescendants(compare(initialConfig, same), 'northstar'), []);
  const local = setAssignment(initialConfig, 'staging', 55);
  assert.equal(resolve(local, 'staging').status, 'Override');
  const removed = setAssignment(local, 'staging', null);
  const changes = compare(local, removed);
  assert.deepEqual(propagation(changes, 'staging'), {});
  assert.equal(resolve(removed, 'staging').source, 'northstar');
  const equalParent = setAssignment(initialConfig, 'global', 55);
  const diff = compare(equalParent, setAssignment(equalParent, 'northstar', null));
  assert.deepEqual(propagation(diff, 'northstar'), {});
  assert.deepEqual(affectedDescendants(diff, 'northstar').map(row => row.current.source), ['global', 'global']);
});

test('demo rejects missing, invalid, fractional and out-of-range input', () => {
  for (const text of ['', '  ', 'NaN', '-5', '5.5', '1e2', '0', '4', '181', '12min']) {
    assert.ok(validationError(text), text);
  }
  for (const number of [5, 27, 180]) assert.equal(validationError(number), '');
  for (const invalid of [null, 4, 181, NaN, 5.1]) {
    assert.throws(() => setAssignment(initialConfig, 'global', invalid), RangeError);
  }
});

test('the example runs once and stale actions cannot undo interruption or reset', () => {
  const start = reducer(undefined, { type: 'play' });
  const first = advance(start);
  assert.deepEqual(values(first.config), [60, 75, 30, 75, 75]);
  const last = advance(first);
  assert.deepEqual(values(last.config), [60, 75, 75, 75, 75]);
  assert.equal(last.step, 0);
  const pending = { type: 'advance', expected: first };
  const stopped = reducer(first, { type: 'stop' });
  assert.equal(reducer(stopped, pending), stopped);
  const changed = edit(edit(first, 'northstar', 80), 'northstar', 105);
  assert.equal(reducer(changed, pending), changed);
  assert.deepEqual(values(changed.config), [60, 105, 30, 105, 105]);
  const reset = reducer(first, { type: 'reset' });
  assert.equal(reducer(reset, pending), reset);
  assert.equal(reset.previous, null);
  assert.equal(reset.config, initialConfig);
});
