export const nodes = {
  global: { name: 'Global default', parent: null },
  northstar: { name: 'Northstar', parent: 'global' },
  development: { name: 'Development', parent: 'northstar' },
  staging: { name: 'Staging', parent: 'northstar' },
  production: { name: 'Production', parent: 'northstar' },
};

export const environments = Object.keys(nodes).filter(id => nodes[id].parent === 'northstar');

// Only the root holds a default. Every other entry is a nullable local assignment.
export const initialConfig = Object.freeze({
  global: 60, northstar: 55, development: 30, staging: null, production: null,
});

export const limits = { min: 5, max: 180, step: 5 };

export function validationError(input) {
  const raw = String(input).trim();
  if (!raw) return 'Enter a cutoff in minutes.';
  if (!/^\d+$/.test(raw)) return 'Enter a positive whole number.';
  if (+raw < limits.min || +raw > limits.max) return `Enter a value from ${limits.min} to ${limits.max} minutes.`;
  return '';
}

export function setAssignment(config, id, value) {
  if (!Object.hasOwn(nodes, id)) throw new RangeError('Unknown configuration node');
  if (value !== null || id === 'global') {
    if (!Number.isInteger(value) || validationError(value)) throw new RangeError('Invalid cutoff');
  }
  return config[id] === value ? config : { ...config, [id]: value };
}

export function resolve(config, id) {
  let source = id;
  while (config[source] === null) source = nodes[source].parent;
  return {
    value: config[source],
    source,
    status: id === 'global' ? 'Default' : source === id ? 'Override' : 'Inherited',
  };
}

export function compare(before, after) {
  return Object.keys(nodes).map(id => {
    const previous = resolve(before, id);
    const current = resolve(after, id);
    return {
      id, previous, current,
      valueChanged: previous.value !== current.value,
      sourceChanged: previous.source !== current.source,
    };
  });
}

export function affectedDescendants(changes, ancestor) {
  return changes.filter(({ id, valueChanged, sourceChanged }) => {
    if (!valueChanged && !sourceChanged) return false;
    for (let parent = nodes[id].parent; parent; parent = nodes[parent].parent) {
      if (parent === ancestor) return true;
    }
    return false;
  });
}

// Only animate numeric changes. Removing a local override also shows the
// incoming connection to the edited node when its parent supplies a new value.
export function propagation(changes, edited) {
  const arrivals = {};
  function arrival(id) {
    const row = changes.find(change => change.id === id);
    if (!row?.valueChanged) return 0;
    if (id === edited && row.current.status !== 'Inherited') return 0;
    return (arrival(nodes[id].parent) || 80) + 310;
  }
  for (const row of changes) {
    if (row.valueChanged) arrivals[row.id] = arrival(row.id);
  }
  return arrivals;
}

export function describeChange(changes, edited) {
  const { current, valueChanged, sourceChanged } = changes.find(change => change.id === edited);
  const name = nodes[edited].name;
  if (!valueChanged && !sourceChanged) return 'No changes to ' + name;
  if (current.status === 'Inherited') return name + ' now inherits from ' + nodes[current.source].name;
  if (!valueChanged) return name + ' override set · Value unchanged';
  const updates = affectedDescendants(changes, edited)
    .filter(row => row.valueChanged && environments.includes(row.id));
  if (updates.length) {
    const preserved = changes.filter(row => environments.includes(row.id) && row.current.status === 'Override');
    const summary = updates.length + (updates.length === 1 ? ' environment' : ' environments') + ' updated';
    if (preserved.length === 1) {
      const { id, current } = preserved[0];
      return summary + ' · ' + nodes[id].name + ' stays at ' + current.value;
    }
    return summary + (preserved.length ? ' · ' + preserved.length + ' overrides kept' : '');
  }
  return name + ' updated to ' + current.value + ' min';
}
