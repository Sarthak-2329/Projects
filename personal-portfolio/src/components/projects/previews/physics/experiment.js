import { advance, defaults, gravityPresets, releaseState } from './pendulumPhysics.js';

const example = [
  { settings: defaults, duration: 3, caption: 'Earth gravity, 1 m string.' },
  { settings: { ...defaults, length: 2 }, duration: 4, caption: 'Longer string, slower oscillation.' },
  { settings: { ...defaults, gravity: gravityPresets.Moon }, duration: 6.5, caption: 'Lower gravity increases the period.' },
];

export function experiment(settings = defaults, playing = false) {
  return { settings, motion: releaseState(settings), playing, dragging: false, step: null };
}

export function change(state, action, value) {
  switch (action) {
    case 'reset': return experiment();
    case 'play': return { ...state, playing: !state.playing, dragging: false, step: null };
    case 'settings': return experiment({ ...state.settings, ...value }, state.playing);
    case 'drag': return {
      ...experiment({ ...state.settings, release: value }), dragging: true,
    };
    case 'release': return { ...state, dragging: false, playing: !value?.reducedMotion && state.settings.release !== 0 };
    case 'cancel': return { ...state, dragging: false, step: null };
    case 'example': return { ...experiment(defaults, true), step: 0 };
    default: return state;
  }
}

// The example uses the same simulation clock as the pendulum. No timers run
// while the experiment is hidden, and a manual action simply clears the step.
export function frame(state, elapsed) {
  if (!state.playing || state.dragging) return state;
  advance(state.motion, state.settings, elapsed);
  if (state.step === null || state.motion.time + 1e-9 < example[state.step].duration) return state;
  const next = state.step + 1;
  if (!example[next]) return change(state, 'play');
  return { ...experiment(example[next].settings, true), step: next };
}

export function caption({ dragging, step, settings, playing }, reducedMotion) {
  if (dragging) return 'Drag to set the release angle';
  if (step !== null) return example[step].caption;
  if (!settings.release) return 'At rest. Drag to set an angle.';
  if (!playing && reducedMotion) return 'Set the angle, then press Play';
  return 'Drag the pendulum to release';
}
