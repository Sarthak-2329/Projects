import React from 'react';
import { Activity, ChevronDown } from 'lucide-react';
import { approximatePeriod, gravityPresets, maxAngle } from './pendulumPhysics';

export default function PendulumControls({ settings, act, expanded, measured }) {
  const { length, gravity, release } = settings;

  return (
    <div className="instrument">
      <h5><Activity size={15} aria-hidden="true" /> Pendulum</h5>
      <label>
        <span>Length</span>
        <strong>{length.toFixed(1)} <small>m</small></strong>
        <input aria-label="String length" type="range" min=".5" max="2" step=".1"
          aria-valuetext={length.toFixed(1) + ' metres'} value={length}
          onChange={event => act('settings', { length: event.target.valueAsNumber })} />
      </label>
      <label>
        <span className="gravity-label">Gravity</span>
        <strong>{gravity.toFixed(2)} <small>m/s²</small></strong>
        <span className="gravity-select">
          <select aria-label="Gravity preset" value={gravity}
            onChange={event => act('settings', { gravity: Number(event.target.value) })}>
            {Object.entries(gravityPresets).map(([name, value]) => (
              <option key={name} value={value}>{name}</option>
            ))}
          </select>
          <ChevronDown size={14} aria-hidden="true" />
        </span>
      </label>
      {expanded && <label>
        <span>Release angle</span>
        <strong>{Math.round(release)}°</strong>
        <input aria-label="Release angle" type="range" min={-maxAngle} max={maxAngle}
          value={Math.round(release)} aria-valuetext={Math.round(release) + ' degrees'}
          onChange={event => act('settings', { release: event.target.valueAsNumber })} />
      </label>}
      <dl>
        <div><dt>Approx. period</dt><dd>{approximatePeriod(settings).toFixed(2)} <small>s</small></dd></div>
        {expanded && <div><dt>Measured period</dt><dd ref={measured} /></div>}
      </dl>
    </div>
  );
}
