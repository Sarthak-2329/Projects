import React, { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { ArrowUpRight, RotateCcw } from 'lucide-react';
import { dial, keys, projectAccent, projectAnchor } from './macropadConfig';
import './macropad.css';

const MacropadScene = lazy(() => import('./MacropadScene'));
const storageKey = 'portfolio-ambient-light';

class SceneBoundary extends React.Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onFailure(); }
  render() { return this.state.failed ? null : this.props.children; }
}

function storedLight() {
  try {
    const value = localStorage.getItem(storageKey);
    if (value !== null && Number.isInteger(+value) && +value >= 0 && +value <= 100) return +value;
  } catch { /* Storage is optional. */ }
  return dial.defaultValue;
}

function useMedia(query) {
  const [matches, setMatches] = useState(() => matchMedia(query).matches);
  useEffect(() => {
    const media = matchMedia(query);
    const update = () => setMatches(media.matches);
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, [query]);
  return matches;
}

function useProjectKeys(reduced) {
  const [pressed, setPressed] = useState(null);
  const [highlight, setHighlight] = useState(null);
  const pending = useRef(null);

  useEffect(() => () => clearTimeout(pending.current), []);
  useEffect(() => {
    if (!highlight) return;
    const card = document.getElementById(projectAnchor(highlight));
    if (location.hash !== '#' + card.id) history.pushState(null, '', '#' + card.id);
    card.dataset.highlight = '';
    card.focus({ preventScroll: true });
    card.scrollIntoView({ block: 'start', behavior: reduced ? 'instant' : 'smooth' });
    const timer = setTimeout(() => setHighlight(null), 2300);
    return () => {
      clearTimeout(timer);
      delete card.dataset.highlight;
    };
  }, [highlight, reduced]);

  function activate(id) {
    if (pending.current) return;
    setPressed(id);
    setHighlight(null);
    pending.current = setTimeout(() => {
      setPressed(null);
      setHighlight(id);
      pending.current = null;
    }, reduced ? 0 : 145);
  }

  function release() {
    if (!pending.current) setPressed(null);
  }

  function keyEvents(id, focus) {
    return {
      ...focus,
      onPointerDown(event) {
        if (event.button === 0 && !pending.current) setPressed(id);
      },
      onPointerCancel() {
        release();
        focus.onPointerLeave();
      },
      onPointerLeave() {
        release();
        focus.onPointerLeave();
      },
      onPointerUp: release,
      onKeyDown(event) {
        if (event.repeat && [' ', 'Enter'].includes(event.key)) event.preventDefault();
        if (event.key === ' ' && !pending.current) setPressed(id);
      },
      onKeyUp: release,
      onBlur() {
        release();
        focus.onBlur();
      },
      onClick() {
        focus.onPointerLeave();
        activate(id);
      },
    };
  }
  return { pressed, keyEvents };
}

function DialControl({ value, change, onDrag, ...events }) {
  const drag = useRef(null);
  const adjust = (next) => change(Math.max(0, Math.min(100, Math.round(next))));

  return (
    <div
      className="pad-dial"
      data-control="dial"
      role="slider"
      tabIndex={0}
      aria-label="Ambient lighting"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={value}
      aria-valuetext={value + '%'}
      aria-describedby="dial-instructions"
      {...events}
      onPointerDown={(event) => {
        if (event.button !== 0 || drag.current) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        onDrag(true);
        drag.current = { x: event.clientX, y: event.clientY, value, id: event.pointerId };
      }}
      onPointerMove={(event) => {
        const start = drag.current;
        if (start?.id !== event.pointerId) return;
        const distance = event.clientX - start.x + start.y - event.clientY;
        adjust(start.value + distance * 0.6);
      }}
      onLostPointerCapture={() => {
        drag.current = null;
        onDrag(false);
      }}
      onDoubleClick={() => change(dial.defaultValue)}
      onKeyDown={(event) => {
        const values = {
          ArrowUp: value + 5, ArrowRight: value + 5, ArrowDown: value - 5, ArrowLeft: value - 5,
          PageUp: value + 10, PageDown: value - 10, Home: 0, End: 100, '0': dial.defaultValue,
        };
        if (Object.hasOwn(values, event.key)) {
          event.preventDefault();
          adjust(values[event.key]);
        }
      }}
    />
  );
}

export default function Macropad() {
  const stage = useRef(null);
  const controls = useRef(null);
  const motion = useRef({ x: 0, y: 0, invalidate: null });
  const [mode, setMode] = useState('checking');
  const [visible, setVisible] = useState(true);
  const [light, setLight] = useState(storedLight);
  const [hovered, setHovered] = useState(null);
  const [focused, setFocused] = useState(null);
  const [dragging, setDragging] = useState(false);
  const reduced = useMedia('(prefers-reduced-motion: reduce)');
  const touch = useMedia('(pointer: coarse)');
  const { pressed, keyEvents } = useProjectKeys(reduced);
  const active = dragging ? 'dial' : hovered || focused;
  const selection = keys.find((key) => key.id === active);
  const onReady = useCallback(() => setMode('ready'), []);
  const onFailure = useCallback(() => setMode('fallback'), []);

  useEffect(() => {
    try {
      const context = document.createElement('canvas').getContext('webgl2');
      context?.getExtension('WEBGL_lose_context')?.loseContext();
      setMode(context ? 'loading' : 'fallback');
    } catch {
      onFailure();
    }
  }, [onFailure]);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      setVisible(entry.isIntersecting);
      if (!entry.isIntersecting) setHovered(null);
    });
    observer.observe(stage.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    // History restores the scroll position but leaves focus on the offscreen card.
    function restoreProjectFocus() {
      const current = document.activeElement;
      const target = document.getElementById(location.hash.slice(1));
      if (current.matches('[data-project]') && ['', '#hero', '#main-content'].includes(location.hash)) {
        controls.current.querySelector(`[aria-controls="${current.id}"]`)?.focus({ preventScroll: true });
      } else if (controls.current.contains(current) && target?.matches('[data-project]')) {
        target.focus({ preventScroll: true });
      }
    }
    window.addEventListener('popstate', restoreProjectFocus);
    return () => window.removeEventListener('popstate', restoreProjectFocus);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--ambient-intensity', (250 + light * 15) / 1000);
    const timer = setTimeout(() => {
      try { localStorage.setItem(storageKey, String(light)); } catch { /* Private browsing. */ }
    }, 120);
    return () => {
      clearTimeout(timer);
      root.style.removeProperty('--ambient-intensity');
    };
  }, [light]);

  function point(x, y) {
    if (touch || reduced) return;
    motion.current.x = x;
    motion.current.y = y;
    motion.current.invalidate?.();
  }

  function focusEvents(id) {
    return {
      onPointerEnter: (event) => { if (event.pointerType !== 'touch') setHovered(id); },
      onPointerLeave: () => setHovered(null),
      onFocus: (event) => {
        if (event.target.matches(':focus-visible')) {
          setHovered(null);
          setFocused(id);
        }
      },
      onBlur: () => setFocused(null),
    };
  }

  return (
    <div className="macropad" role="group" aria-label="Project macropad">
      <p hidden id="dial-instructions">Drag right or up to brighten. Use arrow keys to adjust, or press 0 to reset.</p>
      <div
        ref={stage}
        className={'pad-stage pad-' + mode}
        onPointerMove={(event) => {
          if (event.pointerType !== 'mouse' || event.buttons) return;
          const rect = stage.current.getBoundingClientRect();
          point((event.clientX - rect.left) / rect.width - 0.5, (event.clientY - rect.top) / rect.height - 0.5);
        }}
        onPointerLeave={() => {
          setHovered(null);
          point(0, 0);
        }}
      >
        {(mode === 'loading' || mode === 'ready') && (
          <SceneBoundary onFailure={onFailure}>
            <Suspense fallback={null}>
              <MacropadScene
                controls={controls} motion={motion} visible={visible}
                reduced={reduced} touch={touch} light={light} active={active} pressed={pressed}
                onReady={onReady} onFailure={onFailure}
              />
            </Suspense>
          </SceneBoundary>
        )}
        <div ref={controls} className="pad-controls"
          onPointerDownCapture={() => setFocused(null)}
          onKeyDownCapture={(event) => {
            const id = event.target.dataset.control;
            if (id) {
              setHovered(null);
              setFocused(id);
            }
          }}>
          {keys.map(({ id, title }) => (
            <button
              key={id} type="button" data-control={id}
              aria-label={'Explore ' + title}
              aria-controls={projectAnchor(id)}
              style={{ '--key-color': projectAccent(id) }}
              {...keyEvents(id, focusEvents(id))}
            >
              {mode === 'fallback' && <>{title} <ArrowUpRight size={15} aria-hidden="true" /></>}
            </button>
          ))}
          {mode === 'fallback' ? (
            <label className="flex items-center justify-between gap-3 text-sm">
              Ambient lighting
              <input type="range" min="0" max="100" value={light} onChange={(e) => setLight(+e.target.value)} />
            </label>
          ) : (
            <DialControl value={light} change={setLight} onDrag={setDragging} {...focusEvents('dial')} />
          )}
        </div>
      </div>
      <div className="pad-caption">
        <span key={active ?? 'default'} className="pad-caption-label"
          style={selection && { color: projectAccent(selection.id) }}>
          {active === 'dial'
            ? `Ambient light · ${light}% · ${focused === 'dial' ? 'Arrows' : 'Drag'} to adjust`
            : selection?.title ?? (touch ? 'Tap a key to explore' : 'Press a key to explore')}
        </span>
        {light !== dial.defaultValue && (
          <button type="button" className="glass-icon-button" aria-label="Reset ambient lighting" title="Reset ambient lighting"
            onClick={(event) => {
              setLight(dial.defaultValue);
              if (event.detail === 0) controls.current.querySelector('[role="slider"], input')?.focus();
            }}>
            <RotateCcw size={15} aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}
