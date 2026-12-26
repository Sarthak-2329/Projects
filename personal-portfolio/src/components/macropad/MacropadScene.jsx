import React, { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment } from '@react-three/drei';
import { MathUtils, Vector3 } from 'three';
import { dial, keys, view } from './macropadConfig';
import { studioMap } from './textures';
import { useResources } from './useResources';
import MacropadBody from './MacropadBody';
import KeySet from './Keycap';
import RotaryKnob from './RotaryKnob';

function Studio({ light }) {
  const maps = useMemo(() => ({ studio: studioMap() }), []);
  useResources(maps);
  return (
    <>
      <Environment map={maps.studio} environmentIntensity={1.25} />
      <hemisphereLight args={['#fffcf5', '#9dabb7', 0.61]} />
      <directionalLight position={[-4, 7, 6]} color="#fff1dc" intensity={2.1} />
      <directionalLight position={[3, -3, 4]} color="#e5eeff" intensity={0.65} />
      <directionalLight position={[4, 4, -3]} color="#ffda9f" intensity={1.4 + light * 0.019} />
    </>
  );
}

// Project semantic controls with the same orthographic transform as the model.
// This keeps native focus, keyboard and touch behavior aligned with each 3D key.
const targets = new Map(keys.map(({ id, x, y }) => [id, { center: new Vector3(x, y, 0.54), width: 1.75 }]));
targets.set('dial', { center: new Vector3(dial.x, dial.y, 0.49), width: 1.15 });

function projectControls(layer, model, scale) {
  model.updateMatrix();
  const m = model.matrix.elements;
  const point = new Vector3();
  for (const element of layer.children) {
    const target = targets.get(element.dataset.control);
    if (!target) continue;
    point.copy(target.center).applyMatrix4(model.matrix);
    element.style.width = target.width * scale + 'px';
    element.style.transform = 'matrix(' + [m[0], -m[1], -m[4], m[5], point.x * scale, -point.y * scale].join(',') + ')';
  }
}

function Device({ controls, motion, visible, touch, reduced, light, active, pressed, onReady, onFailure }) {
  const group = useRef(null);
  const ready = useRef(false);
  const { camera, size, invalidate, gl } = useThree();
  const scale = size.width / view.width;

  // The spring and LEDs update imperatively. Wake the demand loop even if the
  // pointer stops moving, including on a keyboard press or return to the hero.
  useEffect(() => {
    if (visible) invalidate();
  }, [visible, active, pressed, light, reduced, touch, invalidate]);

  useLayoutEffect(() => {
    camera.zoom = scale;
    camera.updateProjectionMatrix();
    projectControls(controls.current, group.current, scale);
    invalidate();
  }, [camera, scale, controls, invalidate]);

  useEffect(() => {
    const canvas = gl.domElement;
    const pointer = motion.current;
    pointer.invalidate = invalidate;
    canvas.addEventListener('webglcontextlost', onFailure);
    return () => {
      pointer.invalidate = null;
      canvas.removeEventListener('webglcontextlost', onFailure);
    };
  }, [gl, motion, invalidate, onFailure]);

  useFrame((_, delta) => {
    const model = group.current;
    const rotation = model.rotation;
    const amount = reduced || touch ? 0 : view.tilt * 2;
    const pitch = view.pitch + amount * motion.current.y;
    const yaw = amount * motion.current.x;
    const dt = Math.min(delta, 0.04);
    if (Math.abs(rotation.x - pitch) + Math.abs(rotation.y - yaw) > 0.0001) {
      rotation.x = reduced ? pitch : MathUtils.damp(rotation.x, pitch, 10, dt);
      rotation.y = reduced ? yaw : MathUtils.damp(rotation.y, yaw, 10, dt);
      projectControls(controls.current, model, scale);
      invalidate();
    }
    if (!ready.current) {
      ready.current = true;
      onReady();
    }
  });

  return (
    <group ref={group} rotation={[view.pitch, 0, view.roll]}>
      <MacropadBody />
      <RotaryKnob light={light} active={active === 'dial'} />
      <KeySet active={active} pressed={pressed} reduced={reduced} light={light} />
    </group>
  );
}

export default function MacropadScene(props) {
  return (
    <Canvas
      aria-hidden="true"
      orthographic
      camera={{ position: [0, 0, 14], near: 0.1, far: 32 }}
      gl={{ alpha: true, antialias: true, powerPreference: 'low-power' }}
      dpr={props.touch ? 1.25 : 1.75}
      frameloop={props.visible ? 'demand' : 'never'}
      style={{ pointerEvents: 'none' }}
    >
      <Studio light={props.light} />
      <Device {...props} />
    </Canvas>
  );
}
