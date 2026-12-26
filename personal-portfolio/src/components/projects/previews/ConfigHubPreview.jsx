import React, { useState } from 'react';
import { Play, RotateCcw, SlidersHorizontal, Square } from 'lucide-react';
import ConfigNode from './config/ConfigNode';
import ConfigEditor from './config/ConfigEditor';
import HierarchyConnections from './config/HierarchyConnections';
import { environments, propagation } from './config/configSimulation';
import useConfigSimulation from './config/useConfigSimulation';
import './config/config.css';

export default function ConfigHubPreview() {
  const { changes, edited, revision, message, running, dispatch } = useConfigSimulation();
  const [editing, setEditing] = useState(null);
  const arrivals = propagation(changes, edited);
  const rows = Object.fromEntries(changes.map(row => [row.id, row]));

  function edit(id) {
    dispatch({ type: 'stop' });
    setEditing(id);
  }

  function renderNode(id) {
    return <ConfigNode key={id} change={rows[id]} edited={id === edited}
      arrival={arrivals[id]} revision={revision} onEdit={edit} />;
  }

  return (
    <div className="preview-stage config-stage">
      <div className="config-toolbar">
        <span className="setting-name font-mono">
          <SlidersHorizontal size={14} aria-hidden="true" /> booking.cutoffMinutes
        </span>
        <button type="button" className="config-run"
          onClick={() => dispatch({ type: running ? 'stop' : 'play' })}>
          {running ? <Square aria-hidden="true" /> : <Play aria-hidden="true" />}
          {running ? 'Stop example' : 'Run example'}
        </button>
        <button type="button" className="glass-icon-button config-reset"
          title="Reset example" aria-label="Reset ConfigHub example" onClick={() => dispatch({ type: 'reset' })}>
          <RotateCcw size={14} aria-hidden="true" />
        </button>
      </div>
      {renderNode('global')}
      <HierarchyConnections root arrivals={arrivals} revision={revision} />
      {renderNode('northstar')}
      <HierarchyConnections arrivals={arrivals} revision={revision} />
      <div className="scope-children">{environments.map(renderNode)}</div>
      <div className="config-feedback" role="status" aria-live="polite" aria-atomic="true">
        {message || 'Local demo · Select a value to edit'}
      </div>
      <ConfigEditor node={rows[editing]} onDismiss={() => setEditing(null)}
        onCommit={(id, value) => dispatch({ type: 'edit', id, value })} />
    </div>
  );
}
