import React from 'react';

// The child centers align with the three equal columns of the environment grid.
const branches = {
  development: 'M300 0V18H111Q100 18 100 29V40',
  staging: 'M300 0V40',
  production: 'M300 0V18H489Q500 18 500 29V40',
};

export default function HierarchyConnections({ root = false, arrivals, revision }) {
  const paths = root ? { northstar: 'M5 0V20' } : branches;
  return (
    <svg className={root ? 'scope-link' : 'scope-branches'} aria-hidden="true"
      viewBox={root ? '0 0 10 20' : '0 0 600 40'} preserveAspectRatio="none">
      {Object.entries(paths).map(([id, d]) => (
        <path key={id} d={d} className="config-wire" />
      ))}
      {Object.entries(paths).map(([id, d]) => arrivals[id] > 0 && (
        <path key={revision + id} d={d} pathLength="1" className="config-pulse"
          style={{ '--arrival': arrivals[id] + 'ms' }} />
      ))}
    </svg>
  );
}
