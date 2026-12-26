import React, { useLayoutEffect, useRef, useState } from 'react';
import { Expand, Pause, Play, RotateCcw, Square, X } from 'lucide-react';
import PendulumApparatus from './physics/PendulumApparatus';
import PendulumControls from './physics/PendulumControls';
import { caption } from './physics/experiment';
import usePendulumSimulation from './physics/usePendulumSimulation';
import './physics/physics.css';

function Experiment({ simulation, expand, openButton }) {
  const { view, act, stage, apparatus, angle, measured } = simulation;
  const { settings, playing, dragging, step } = view;
  const running = step !== null;
  return (
    <div className={'preview-stage physics-stage' + (expand ? '' : ' physics-expanded')} ref={stage}>
      <div className="physics-toolbar">
        <span>Local demo</span>
        {expand && <button type="button" aria-label="Expand pendulum lab" aria-haspopup="dialog"
          title="Expand lab and see measured period" ref={openButton} onClick={expand}>
          <Expand size={15} aria-hidden="true" />
        </button>}
        <button type="button" className="physics-play" onClick={() => act('play')}
          disabled={dragging || (!settings.release && !playing)}
          aria-label={playing ? 'Pause pendulum' : 'Play pendulum'} title={playing ? 'Pause' : 'Play'}>
          {playing ? <Pause size={14} aria-hidden="true" /> : <Play size={14} aria-hidden="true" />}
          <span>{playing ? 'Pause' : 'Play'}</span>
        </button>
        <button type="button" className="physics-run" disabled={dragging}
          onClick={() => act(running ? 'play' : 'example')}>
          {running ? <Square size={12} aria-hidden="true" /> : <Play size={12} aria-hidden="true" />}
          {running ? 'Stop example' : 'Run example'}
        </button>
        <button type="button" className="glass-icon-button physics-reset" title="Reset pendulum"
          aria-label="Reset pendulum" onClick={() => act('reset')}>
          <RotateCcw size={14} aria-hidden="true" />
        </button>
      </div>
      <div className="physics-diagram">
        <PendulumApparatus ref={apparatus} settings={settings} dragging={dragging} act={act} />
        <span className="physics-angle font-mono">
          <span className="sr-only">Current angle </span><span ref={angle} />
        </span>
      </div>
      <PendulumControls settings={settings} act={act} expanded={!expand} measured={measured} />
      <p className="physics-hint" role="status">
        {caption(view, window.matchMedia('(prefers-reduced-motion: reduce)').matches)}
      </p>
    </div>
  );
}

export default function PhysicsPreview() {
  const [expanded, setExpanded] = useState(false);
  const simulation = usePendulumSimulation(expanded);
  const dialog = useRef(null);
  const openButton = useRef(null);
  const restoreFocus = useRef(false);

  // The compact controls remount after the native dialog closes.
  useLayoutEffect(() => {
    if (!expanded && restoreFocus.current) {
      openButton.current.focus({ preventScroll: true });
      restoreFocus.current = false;
    }
  }, [expanded]);

  function expand() {
    simulation.act('cancel');
    dialog.current.showModal();
    setExpanded(true);
  }

  function close() {
    simulation.act('cancel');
    restoreFocus.current = true;
    setExpanded(false);
  }

  return (
    <>
      {expanded ? <div className="preview-stage" aria-hidden="true" />
        : <Experiment simulation={simulation} expand={expand} openButton={openButton} />}
      <dialog className="physics-lab" ref={dialog} aria-label="Pendulum lab" onClose={close}
        onClick={event => { if (event.target === dialog.current) dialog.current.close(); }}>
        <div>
          <header>
            <h4>Pendulum lab</h4>
            <button type="button" className="glass-icon-button" aria-label="Close pendulum lab"
              onClick={() => dialog.current.close()}><X size={18} aria-hidden="true" /></button>
          </header>
          {expanded && <Experiment simulation={simulation} />}
          <div className="physics-notes">
            <p>The bob swings without friction. Its angular acceleration is −(g/L) sin θ.
              The drawing compresses the length scale to fit the stand.</p>
            <p>The small-angle estimate is 2π√(L/g). Larger swings take longer.
              The measured period appears after two centre crossings in the same direction.</p>
          </div>
        </div>
      </dialog>
    </>
  );
}
