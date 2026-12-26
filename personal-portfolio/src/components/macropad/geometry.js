import { BufferGeometry, ExtrudeGeometry, Float32BufferAttribute, Path, Shape } from 'three';
import { keys } from './macropadConfig';

function outline(path, x, y, width, height, radius) {
  const dx = width / 2 - radius;
  const dy = height / 2 - radius;
  const quarter = Math.PI / 2;
  path.absarc(x + dx, y + dy, radius, 0, quarter);
  path.absarc(x - dx, y + dy, radius, quarter, Math.PI);
  path.absarc(x - dx, y - dy, radius, Math.PI, 3 * quarter);
  path.absarc(x + dx, y - dy, radius, 3 * quarter, Math.PI * 2);
  path.closePath();
  return path;
}

// Cut the switch apertures out of the actual plate so the gaps have real depth.
export function faceplate() {
  const plate = outline(new Shape(), 0, 0, 4.39, 5.28, 0.39);
  for (const { x, y } of keys) {
    plate.holes.push(outline(new Path(), x, y, 1.845, 1.845, 0.285));
  }
  return new ExtrudeGeometry(plate, {
    depth: 0.12, bevelThickness: 0.033, bevelSize: 0.031, bevelSegments: 4, curveSegments: 10,
  });
}

// A sequence of radiused cross-sections gives the case and caps independently
// rounded plan corners, chamfers, tapered walls and a shallow dished face.
export function roundedLoft(sections, segments = 10) {
  const positions = [];
  const uv = [];
  const indices = [];
  const count = 4 * (segments + 1);
  const [width, height] = sections[0];
  sections.forEach(([w, h, radius, z], row) => {
    for (let corner = 0; corner < 4; corner++) {
      const cx = (w / 2 - radius) * (corner === 0 || corner === 3 ? 1 : -1);
      const cy = (h / 2 - radius) * (corner < 2 ? 1 : -1);
      for (let point = 0; point <= segments; point++) {
        const angle = (corner + point / segments) * Math.PI / 2;
        const x = cx + Math.cos(angle) * radius;
        const y = cy + Math.sin(angle) * radius;
        positions.push(x, y, z);
        uv.push(0.5 + x / width, 0.5 + y / height);
        if (row === 0) continue;
        const i = corner * (segments + 1) + point;
        const a = (row - 1) * count + i;
        const b = (row - 1) * count + (i + 1) % count;
        indices.push(a, b, a + count, b, b + count, a + count);
      }
    }
  });
  const last = (sections.length - 1) * count;
  const center = last + count;
  positions.push(0, 0, sections.at(-1)[3]);
  uv.push(0.5, 0.5);
  for (let i = 0; i < count; i++) indices.push(last + i, last + (i + 1) % count, center);
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

export function keyGeometry() {
  return roundedLoft([
    [1.65, 1.65, 0.2, 0.01],
    [1.71, 1.71, 0.23, 0.036],
    [1.73, 1.73, 0.24, 0.095],
    [1.64, 1.64, 0.235, 0.408],
    [1.615, 1.615, 0.233, 0.47],
    [1.57, 1.57, 0.222, 0.512],
    [1.515, 1.515, 0.206, 0.538],
    [1.435, 1.435, 0.186, 0.548],
    [1.24, 1.24, 0.175, 0.547],
    [0.91, 0.91, 0.16, 0.531],
    [0.48, 0.48, 0.13, 0.517],
  ]);
}

// Faceted alternating peaks catch the light individually around the dial.
export function knurledGrip() {
  const positions = [];
  const teeth = 88;
  const steps = teeth * 2;
  const rows = 6;
  function vertex(i, j) {
    const angle = i * Math.PI * 2 / steps;
    const radius = (i + j) % 2 ? 0.509 : 0.493;
    return [Math.cos(angle) * radius, Math.sin(angle) * radius, j * 0.32 / rows];
  }
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < steps; i++) {
      const a = vertex(i, j);
      const b = vertex(i + 1, j);
      const c = vertex(i + 1, j + 1);
      const d = vertex(i, j + 1);
      if ((i + j) % 2) positions.push(...a, ...b, ...c, ...a, ...c, ...d);
      else positions.push(...a, ...b, ...d, ...b, ...c, ...d);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  return geometry;
}
