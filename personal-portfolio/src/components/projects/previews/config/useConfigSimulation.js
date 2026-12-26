import { useEffect, useReducer } from 'react';
import { compare, describeChange, initialConfig, setAssignment } from './configSimulation.js';

const initial = { config: initialConfig, previous: null, edited: null, step: 0, revision: 0 };

function commit(state, id, value, step = 0) {
  const config = setAssignment(state.config, id, value);
  return { previous: state.config, config, edited: id, step, revision: state.revision + 1 };
}

export function reducer(state = initial, action) {
  switch (action.type) {
    case 'edit': return commit(state, action.id, action.value);
    case 'reset': return initial;
    case 'play': return { ...initial, step: 1 };
    case 'stop': return { ...initial, config: state.config };
    case 'advance':
      // Ignore expired actions even when a new example starts on the same step.
      if (action.expected !== state) return state;
      if (state.step === 1) return commit(state, 'northstar', 75, 2);
      if (state.step === 2) return commit(state, 'development', null);
      return { ...initial, config: state.config };
    default: return state;
  }
}

export default function useConfigSimulation() {
  const [state, dispatch] = useReducer(reducer, initial);
  const { config, previous, edited, revision, step } = state;

  useEffect(() => {
    if (!step && !edited) return;
    const delay = step === 1 ? 1350 : step === 2 ? 3000 : 4800;
    const timer = setTimeout(() => dispatch({ type: 'advance', expected: state }), delay);
    return () => clearTimeout(timer);
  }, [state, step, edited]);

  const changes = compare(previous ?? config, config);
  const message = step === 1 ? 'Watch Northstar change from 55 to 75 min'
    : edited ? describeChange(changes, edited) : '';

  return { changes, edited, revision, message, running: step !== 0, dispatch };
}
