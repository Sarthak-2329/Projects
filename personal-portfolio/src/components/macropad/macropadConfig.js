import { personalData } from '../../data/content';

// Local coordinates on the faceplate. The existing project IDs remain stable across renames.
export const keys = [
  { id: 'hierarchical-tenant-configuration', accent: 'jade', icon: 'network', x: -0.96, y: 0.41 },
  { id: 'rag-document-parser', accent: 'lavender', icon: 'document', x: 0.96, y: 0.41 },
  { id: 'scalable-chat', accent: 'coral', icon: 'chat', x: -0.96, y: -1.49 },
  { id: 'vr-physics-lab', accent: 'cyan', icon: 'pendulum', x: 0.96, y: -1.49 },
].map((key) => ({
  ...key,
  title: personalData.projects.find((project) => project.id === key.id).title,
}));

export const dial = { x: 1.28, y: 2.02, defaultValue: 50, sweep: Math.PI * 1.5 };
export const view = { width: 6.45, pitch: -0.64, roll: -0.31, tilt: 0.055 };
export const projectAnchor = (id) => 'project-' + id;

// Keep unassigned projects visible after the four physical shortcuts.
const keyOrder = new Map(keys.map(({ id }, index) => [id, index]));
export const featuredProjects = [...personalData.projects].sort((a, b) =>
  (keyOrder.get(a.id) ?? keys.length) - (keyOrder.get(b.id) ?? keys.length)
);

export function projectAccent(id) {
  const key = keys.find((item) => item.id === id);
  return 'var(--accent-' + (key?.accent ?? 'gold') + ')';
}
