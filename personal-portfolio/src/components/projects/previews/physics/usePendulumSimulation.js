import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { change, experiment, frame } from './experiment';
import { radians } from './pendulumPhysics';
import { watchFrames } from './watchFrames';

export default function usePendulumSimulation(expanded) {
  const [view, setView] = useState(() => experiment());
  const current = useRef(view);
  const apparatus = useRef(null);
  const stage = useRef(null);
  const angle = useRef(null);
  const measured = useRef(null);
  const previousReadout = useRef(-Infinity);

  function commit(next) {
    current.current = next;
    setView(next);
  }

  const act = useCallback((action, value) => {
    commit(change(current.current, action, value));
  }, []);

  const draw = useCallback((now) => {
    const { motion } = current.current;
    apparatus.current.draw(motion.theta);
    if (now !== undefined && now - previousReadout.current < 90) return;
    previousReadout.current = now ?? -Infinity;
    angle.current.textContent = Math.round(motion.theta / radians * 10) / 10 + '°';
    if (measured.current) {
      measured.current.textContent = motion.measured === null ? '—' : motion.measured.toFixed(2) + ' s';
    }
  }, []);

  // Redraw immediately after manual changes or moving between card and dialog.
  useLayoutEffect(() => { draw(); }, [view, expanded, draw]);

  const active = view.playing && view.settings.release !== 0;
  useLayoutEffect(() => {
    if (!active) return;
    let previousMotion = current.current.motion;
    return watchFrames(stage.current, (elapsed, now) => {
      const state = current.current;
      const next = frame(state, state.motion === previousMotion ? elapsed : 0);
      previousMotion = next.motion;
      if (next !== state) commit(next);
      else draw(now);
    });
  }, [active, expanded, draw]);

  return { view, act, apparatus, stage, angle, measured };
}
