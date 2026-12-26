import React from 'react';
import { Building2, CornerDownRight, Globe2, LockKeyhole, Pencil } from 'lucide-react';
import { nodes } from './configSimulation';

export default function ConfigNode({ change, edited, arrival, revision, onEdit }) {
  const { id, previous, current, valueChanged } = change;
  const { name, parent } = nodes[id];
  const child = parent === 'northstar';
  const inherited = current.status === 'Inherited';
  const Indicator = inherited ? CornerDownRight : LockKeyhole;
  const source = inherited ? 'Inherited from ' + nodes[current.source].name
    : parent ? 'Using local override' : 'Global fallback for all tenants';
  const classes = ['scope-node', child ? 'child-node' : id === 'northstar' ? 'org-node' : '',
    current.status === 'Override' ? 'local-node' : ''].join(' ');

  return (
    <button type="button" className={classes} onClick={() => onEdit(id)}
      aria-haspopup="dialog" aria-label={`Edit ${name}, ${current.value} minutes. ${source}`}
      title={source} style={{ '--arrival': (arrival ?? 0) + 'ms' }}>
      {id === 'global' && <Globe2 aria-hidden="true" />}
      {id === 'northstar' && <Building2 className="org-icon" aria-hidden="true" />}
      <span>{name}</span>
      <strong>
        <span key={revision} className={valueChanged ? 'config-changing' : undefined}>
          {valueChanged && <span className="config-old" aria-hidden="true">{previous.value}</span>}
          <span className="config-current">{current.value}</span>
        </span> min
      </strong>
      {parent && <small><Indicator aria-hidden="true" />{current.status}</small>}
      <Pencil className="config-pencil" aria-hidden="true" />
      {edited && <span key={'edit' + revision} className="config-flash" aria-hidden="true" />}
      {arrival > 0 && <span key={'receive' + revision} className="config-flash config-received" aria-hidden="true" />}
    </button>
  );
}
