import { useCallback, useEffect, useReducer } from 'react';
import { chatReducer, initialChat, nextWake } from './chatSimulation';

export default function useChatSimulation() {
  const [state, dispatch] = useReducer(chatReducer, undefined, initialChat);
  const act = useCallback((type, content) => dispatch({ type, content, now: Date.now() }), []);
  const due = nextWake(state);

  useEffect(() => {
    if (!Number.isFinite(due)) return;
    let timer;
    function wake() {
      // A timeout can fire just before its deadline. Re-arm it even if
      // nothing changed that would cause React to run this effect again.
      const remaining = due - Date.now();
      if (remaining > 0) timer = setTimeout(wake, remaining);
      else act('tick');
    }
    wake();
    return () => clearTimeout(timer);
  }, [due, act]);

  return { state, act };
}
