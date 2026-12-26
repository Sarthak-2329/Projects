import React, { useId } from 'react';
import { Activity } from 'lucide-react';

const readings = [
  ['Length', '1.0', 'm'],
  ['Gravity', '9.81', 'm/s²'],
  ['Period', '2.01', 's'],
];

// Both the trajectory and the string use the same pivot and radius in viewBox units.
const pivot = { x: 182, y: 49 };
const radius = 154;
function point(degrees, length = radius) {
  const angle = degrees * Math.PI / 180;
  return [pivot.x + length * Math.sin(angle), pivot.y + length * Math.cos(angle)];
}

function Pendulum({ angle }) {
  const id = useId();
  const paint = (name) => `url(#${id}-${name})`;
  const [x, y] = point(angle);
  return (
    <svg className="pendulum" viewBox="0 0 320 275" role="img" aria-label="Pendulum suspended from a steel stand with a dotted path">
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
      <ellipse cx="90" cy="250" rx="106" ry="19" fill={paint('shadow')} />
      <ellipse cx={x} cy="246" rx="36" ry="7" fill={paint('shadow')} />
      <path d="M17 237H150V249Q150 254 145 254H22Q17 254 17 249Z" fill={paint('base')} stroke="#495053" />
      <path d="M17 237L37 223H132L150 237Z" fill={paint('arm')} />
      <path d="M19 237H148" stroke="#9cadb2" />
      <rect x="47" y="218" width="37" height="14" rx="3" fill={paint('metal')} />
      <rect x="60" y="24" width="11" height="196" rx="3" fill={paint('metal')} />
      <rect x="38" y="44" width="164" height="10" rx="4" fill={paint('arm')} />
      <rect x="52" y="34" width="27" height="30" rx="4" fill={paint('base')} stroke="#829194" />
      <circle cx="65" cy="49" r="7" fill={paint('arm')} />
      <path d="M62 51L68 47" stroke="#252c31" strokeWidth="2" />
      <path d={`M${point(-38)} A${radius} ${radius} 0 0 0 ${point(38)}`} fill="none"
        stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeDasharray="1 6" opacity=".8" />
      <path d="M182 49V203" stroke="#d4edf1" strokeDasharray="4 5" opacity=".32" />
      {Array.from({ length: 15 }, (_, i) => {
        const a = (i - 7) * 5;
        return <path key={a} d={`M${point(a, 161)}L${point(a, a % 15 ? 165 : 170)}`} stroke="currentColor" opacity=".52" />;
      })}
      <line x1={pivot.x} y1={pivot.y} x2={x} y2={y} stroke="#d1dddf" strokeWidth="1.6" />
      <circle cx={pivot.x} cy={pivot.y} r="10" fill={paint('arm')} stroke="#a6b1b5" />
      <circle cx={pivot.x} cy={pivot.y} r="5" fill="#233137" stroke="currentColor" />
      <g transform={`translate(${x} ${y})`}>
        <rect x="-4" y="-28" width="8" height="10" rx="2" transform={`rotate(${-angle})`} fill={paint('metal')} />
        <circle r="22" fill={paint('glass')} stroke="#bdfbff" strokeWidth=".8" />
        <ellipse cx="-7" cy="-12" rx="7" ry="3" transform="rotate(-28 -7 -12)" fill="#fff" opacity=".8" />
        <path d="M-10 15Q6 24 17 6" fill="none" stroke="#b7ffff" strokeWidth="1.4" opacity=".72" />
      </g>
    </svg>
  );
}

export default function PhysicsPreview() {
  return (
    <div className="preview-stage physics-stage">
      <Pendulum angle={30} />
      <div className="instrument">
        <div><Activity aria-hidden="true" /> Pendulum</div>
        <dl>
          {readings.map(([label, value, unit]) => (
            <div key={label}>
              <dt>{label}{label === 'Period' && <span className="sr-only"> at small angles</span>}</dt>
              <dd className="font-mono">{value} <span>{unit}</span></dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}
