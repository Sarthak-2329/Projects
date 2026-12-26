import React, { forwardRef, useId, useImperativeHandle, useLayoutEffect, useRef } from 'react';
import { dragAngle, maxAngle, pivot, point, radians, visualLength } from './pendulumPhysics';

const PendulumApparatus = forwardRef(function PendulumApparatus({ settings, dragging, act }, ref) {
  const id = useId();
  const paint = name => `url(#${id}-${name})`;
  const bob = useRef(null);
  const wire = useRef(null);
  const shadow = useRef(null);
  const grab = useRef(null);
  const radius = visualLength(settings.length);
  const { release } = settings;
  const [x, y] = point(release * radians, radius);
  const extent = Math.abs(release) * radians;

  // Reset or another control may interrupt a pointer that is still down.
  useLayoutEffect(() => {
    if (dragging || !grab.current) return;
    const { id } = grab.current;
    grab.current = null;
    if (bob.current.hasPointerCapture(id)) bob.current.releasePointerCapture(id);
  }, [dragging]);

  useImperativeHandle(ref, () => ({
    draw(theta) {
      const [cx, cy] = point(theta, radius);
      wire.current.setAttribute('transform', `rotate(${-theta / radians} ${pivot.x} ${pivot.y})`);
      bob.current.setAttribute('transform', `translate(${cx} ${cy})`);
      shadow.current.setAttribute('cx', cx);
    },
  }), [radius]);

  function coordinates(event) {
    const svg = event.currentTarget.ownerSVGElement;
    const cursor = svg.createSVGPoint();
    cursor.x = event.clientX;
    cursor.y = event.clientY;
    return cursor.matrixTransform(svg.getScreenCTM().inverse());
  }

  function start(event) {
    if (!event.isPrimary || event.button !== 0 || grab.current) return;
    const cursor = coordinates(event);
    const { e: cx, f: cy } = bob.current.transform.baseVal.getItem(0).matrix;
    grab.current = { id: event.pointerId, dx: cursor.x - cx, dy: cursor.y - cy };
    event.currentTarget.setPointerCapture(event.pointerId);
    act('drag', dragAngle(cx, cy));
  }

  function move(event) {
    if (grab.current?.id !== event.pointerId) return;
    const cursor = coordinates(event);
    const { dx, dy } = grab.current;
    act('drag', dragAngle(cursor.x - dx, cursor.y - dy));
  }

  function finish(event) {
    if (grab.current?.id !== event.pointerId) return;
    if (event.type === 'pointerup') move(event);
    grab.current = null;
    if (event.type !== 'pointerup') act('cancel');
    else act('release', { reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches });
  }

  function keyDown(event) {
    if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      if (!event.repeat) act('play');
      return;
    }
    const changes = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -10, PageUp: 10 };
    let angle = Math.round(release);
    if (event.key === 'Home') angle = -maxAngle;
    else if (event.key === 'End') angle = maxAngle;
    else if (event.key in changes) angle += changes[event.key];
    else return;
    event.preventDefault();
    act('settings', { release: Math.max(-maxAngle, Math.min(maxAngle, angle)) });
  }

  return (
    <svg className="pendulum" viewBox="0 8 436 266" role="group" aria-label="Pendulum on a steel stand">
      <defs>
        <linearGradient id={id + '-metal'}>
          <stop stopColor="#343c40" /><stop offset=".14" stopColor="#819096" />
          <stop offset=".32" stopColor="#e2e7e7" /><stop offset=".55" stopColor="#869195" />
          <stop offset=".84" stopColor="#363f45" /><stop offset="1" stopColor="#57666c" />
        </linearGradient>
        <linearGradient id={id + '-arm'} x2="0" y2="1">
          <stop stopColor="#d6dedf" /><stop offset=".22" stopColor="#9faeb1" />
          <stop offset=".65" stopColor="#495458" /><stop offset="1" stopColor="#1c2429" />
        </linearGradient>
        <linearGradient id={id + '-base'} x2="1" y2=".12">
          <stop stopColor="#242a2d" /><stop offset=".12" stopColor="#566267" />
          <stop offset=".6" stopColor="#2a3136" /><stop offset="1" stopColor="#101517" />
        </linearGradient>
        <radialGradient id={id + '-glass'} cx=".32" cy=".24" r=".78">
          <stop stopColor="#eaffff" /><stop offset=".12" stopColor="#91e8ee" />
          <stop offset=".32" stopColor="#4299a6" /><stop offset=".65" stopColor="#12434f" />
          <stop offset=".83" stopColor="#1d5862" /><stop offset="1" stopColor="currentColor" />
        </radialGradient>
        <radialGradient id={id + '-shadow'}>
          <stop stopOpacity=".9" /><stop offset="1" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="60" cy="250" rx="64" ry="19" fill={paint('shadow')} />
      <ellipse ref={shadow} cx={x} cy="258" rx="36" ry="7" fill={paint('shadow')} />
      <g transform="translate(-10 0) scale(.82 1)">
        <path d="M17 237H150V249Q150 254 145 254H22Q17 254 17 249Z" fill={paint('base')} stroke="#495053" />
        <path d="M17 237L37 223H132L150 237Z" fill={paint('arm')} />
        <path d="M19 237H148" stroke="#9cadb2" />
      </g>
      <g transform="translate(-35 0)">
        <rect x="47" y="218" width="37" height="14" rx="3" fill={paint('metal')} />
        <rect x="60" y="24" width="11" height="196" rx="3" fill={paint('metal')} />
        <rect x="38" y="44" width="253" height="10" rx="4" fill={paint('arm')} />
        <rect x="52" y="34" width="27" height="30" rx="4" fill={paint('base')} stroke="#829194" />
        <circle cx="65" cy="49" r="7" fill={paint('arm')} />
        <path d="M62 51L68 47" stroke="#252c31" strokeWidth="2" />
      </g>
      <path d={`M${point(-extent, radius)} A${radius} ${radius} 0 0 0 ${point(extent, radius)}`}
        fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeDasharray="1 6" opacity=".8" />
      <path d={`M${pivot.x} ${pivot.y}v${radius}`} stroke="#d4edf1" strokeDasharray="4 5" opacity=".32" />
      {Array.from({ length: 25 }, (_, i) => {
        const a = (i - 12) * 5;
        if (Math.abs(a) > Math.abs(release)) return null;
        return <path key={a} d={`M${point(a * radians, radius + 7)}L${point(a * radians, radius + (a % 15 ? 11 : 16))}`}
          stroke="currentColor" opacity=".52" />;
      })}
      <g ref={wire} transform={`rotate(${-release} ${pivot.x} ${pivot.y})`}>
        <line x1={pivot.x} y1={pivot.y} x2={pivot.x} y2={pivot.y + radius} stroke="#d1dddf" strokeWidth="1.8" />
        <rect x={pivot.x - 4} y={pivot.y + radius - 28} width="8" height="10" rx="2" fill={paint('metal')} />
      </g>
      <circle cx={pivot.x} cy={pivot.y} r="10" fill={paint('arm')} stroke="#a6b1b5" />
      <circle cx={pivot.x} cy={pivot.y} r="5" fill="#233137" stroke="currentColor" />
      <g ref={bob} className="pendulum-bob" data-dragging={dragging || undefined}
        transform={`translate(${x} ${y})`} role="slider" tabIndex={0} aria-label="Pendulum release angle"
        aria-valuemin={-maxAngle} aria-valuemax={maxAngle} aria-valuenow={Math.round(release)}
        aria-valuetext={Math.round(release) + ' degrees'} onKeyDown={keyDown}
        onPointerDown={start} onPointerMove={move} onPointerUp={finish}
        onPointerCancel={finish} onLostPointerCapture={finish}>
        <circle r="22" fill={paint('glass')} stroke="#bdfbff" strokeWidth=".8" />
        <ellipse cx="-7" cy="-12" rx="7" ry="3" transform="rotate(-28 -7 -12)" fill="#fff" opacity=".8" />
        <path d="M-10 15Q6 24 17 6" fill="none" stroke="#b7ffff" strokeWidth="1.4" opacity=".72" />
        <circle className="pendulum-focus" r="29" fill="none" stroke="currentColor"
          strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
        <circle className="pendulum-hit" r="23" fill="transparent" stroke="transparent"
          strokeWidth="26" vectorEffect="non-scaling-stroke" />
      </g>
    </svg>
  );
});

export default PendulumApparatus;
