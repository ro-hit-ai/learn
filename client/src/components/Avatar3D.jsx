// The 3D assistant. Loaded with React.lazy, so three.js only downloads when the avatar is on.
// Model: RobotExpressive by Tomás Laulhé (Quaternius), CC0 1.0. See CREDITS.md.
import { Suspense, useEffect, useState } from 'react';
import { LoopOnce, LoopRepeat } from 'three';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, useAnimations, useGLTF } from '@react-three/drei';

const MODEL = '/models/robot-expressive.glb';
// How long the robot keeps moving after something happens. Then it holds its pose and stops drawing.
const AWAKE_MS = 8000;

// Plays a clip by name, if the model has it.
function play(actions, name, once) {
  const action = actions[name];
  if (!action) return;
  action.reset();
  action.setLoop(once ? LoopOnce : LoopRepeat, once ? 1 : Infinity);
  action.clampWhenFinished = once;
  action.fadeIn(0.3).play();
}

// clip: { name, id } for a one-off reaction. A new id plays it again.
function Robot({ clip, talking, still }) {
  const { scene, animations } = useGLTF(MODEL);
  const { actions, mixer } = useAnimations(animations, scene);

  useEffect(() => {
    if (still) return undefined;
    const name = talking ? 'Yes' : clip?.name ?? 'Idle';
    const once = !talking && name !== 'Idle';
    play(actions, name, once);

    // After a one-off clip go back to idling. "Sitting" stays sat down.
    const onFinished = (e) => {
      if (!once || name === 'Sitting' || e.action !== actions[name]) return;
      actions[name].fadeOut(0.3);
      play(actions, 'Idle', false);
    };
    mixer.addEventListener('finished', onFinished);
    return () => {
      mixer.removeEventListener('finished', onFinished);
      for (const action of Object.values(actions)) action?.fadeOut(0.3);
    };
  }, [actions, mixer, clip, talking, still]);

  return <primitive object={scene} position={[0, -1.05, 0]} scale={0.42} />;
}

// Shown while the model downloads.
function Placeholder() {
  return (
    <mesh>
      <capsuleGeometry args={[0.5, 0.8, 4, 12]} />
      <meshBasicMaterial color="#818cf8" wireframe />
    </mesh>
  );
}

function usePageVisible() {
  const [visible, setVisible] = useState(!document.hidden);
  useEffect(() => {
    const update = () => setVisible(!document.hidden);
    document.addEventListener('visibilitychange', update);
    return () => document.removeEventListener('visibilitychange', update);
  }, []);
  return visible;
}

// True for a few seconds after a reaction, a hover or reading aloud.
function useAwake(clip, talking, hovered) {
  const [awake, setAwake] = useState(true);
  useEffect(() => {
    setAwake(true);
    if (talking || hovered) return undefined;
    const id = setTimeout(() => setAwake(false), AWAKE_MS);
    return () => clearTimeout(id);
  }, [clip, talking, hovered]);
  return awake;
}

export default function Avatar3D({ clip = null, talking = false, still = false }) {
  const [hovered, setHovered] = useState(false);
  const visible = usePageVisible();
  const awake = useAwake(clip, talking, hovered);
  // 'demand' draws only when something changes (dragging, model loaded).
  const frameloop = !visible ? 'never' : !still && awake ? 'always' : 'demand';
  return (
    <Canvas aria-hidden="true" frameloop={frameloop} dpr={[1, 1.5]} camera={{ position: [0, 0.2, 4.5], fov: 35 }}
      onPointerEnter={() => setHovered(true)} onPointerLeave={() => setHovered(false)}>
      <hemisphereLight args={['#ffffff', '#8888aa', 2]} />
      <directionalLight position={[3, 5, 4]} intensity={1.5} />
      <Suspense fallback={<Placeholder />}>
        <Robot clip={clip} talking={talking} still={still} />
      </Suspense>
      <OrbitControls enablePan={false} minDistance={2.5} maxDistance={7} target={[0, 0, 0]} />
    </Canvas>
  );
}
