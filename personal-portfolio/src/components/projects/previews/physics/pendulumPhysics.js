export const timestep = 1 / 120;
export const radians = Math.PI / 180;
export const maxAngle = 60;
export const gravityPresets = { Earth: 9.81, Moon: 1.62, Mars: 3.71, Jupiter: 24.79 };
export const defaults = { length: 1, gravity: gravityPresets.Earth, release: 30 };

export function approximatePeriod({ length, gravity }) {
  return 2 * Math.PI * Math.sqrt(length / gravity);
}

export function releaseState({ release }) {
  return {
    theta: release * radians, omega: 0, time: 0, remainder: 0,
    lastCrossing: null, measured: null,
  };
}

// Fourth-order Runge–Kutta for (theta', omega') = (omega, -g/L sin(theta)).
// Mutate only the caller's numerical state to avoid allocations in the loop.
function integrate(motion, ratio) {
  const { theta, omega, time } = motion;
  const h = timestep;
  const a1 = -ratio * Math.sin(theta);
  const v2 = omega + h * a1 / 2;
  const a2 = -ratio * Math.sin(theta + h * omega / 2);
  const v3 = omega + h * a2 / 2;
  const a3 = -ratio * Math.sin(theta + h * v2 / 2);
  const v4 = omega + h * a3;
  const a4 = -ratio * Math.sin(theta + h * v3);
  motion.theta += h * (omega + 2 * v2 + 2 * v3 + v4) / 6;
  motion.omega += h * (a1 + 2 * a2 + 2 * a3 + a4) / 6;
  motion.time += h;

  // Interpolate the zero within the step. Compare only crossings in the
  // direction of the first swing, so two observations span a full period.
  if ((theta > 0 && motion.theta <= 0) || (theta < 0 && motion.theta >= 0)) {
    const direction = Math.sign(motion.omega);
    const previous = motion.lastCrossing;
    if (previous && previous.direction !== direction) return;
    const crossing = time + h * theta / (theta - motion.theta);
    if (previous) motion.measured = crossing - previous.time;
    motion.lastCrossing = { time: crossing, direction };
  }
}

export function advance(motion, { gravity, length }, elapsed) {
  motion.remainder += Math.max(0, Math.min(elapsed, .1));
  while (motion.remainder + 1e-12 >= timestep) {
    integrate(motion, gravity / length);
    motion.remainder -= timestep;
  }
}

export const pivot = { x: 236, y: 49 };
// Compress the fourfold length range for the fixed schematic. Only the SVG
// uses this scale. Integration and both periods always use metres.
export const visualLength = length => 136 * Math.sqrt(length);

export function point(theta, radius) {
  return [pivot.x + radius * Math.sin(theta), pivot.y + radius * Math.cos(theta)];
}

export function dragAngle(x, y) {
  const angle = Math.atan2(x - pivot.x, y - pivot.y) / radians;
  return Math.max(-maxAngle, Math.min(maxAngle, angle));
}
