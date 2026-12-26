import React from 'react';

export default function ProjectTechnologies({ items }) {
  return (
    <ul className="project-tech" aria-label="Technologies">
      {items.map((item) => <li key={item}>{item}</li>)}
    </ul>
  );
}
