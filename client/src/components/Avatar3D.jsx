// The 3D assistant. Loaded with React.lazy, so three.js and the VRM reader only download when the avatar is on.
// Model: a generic character made with VRM Avatar Maker. See CREDITS.md.
// Head and shoulders, turning at most 30 degrees each way, so the back of the head is never shown.
import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Object3D, Vector3 } from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, useGLTF } from '@react-three/drei';
import { VRMLoaderPlugin, VRMUtils } from '@pixiv/three-vrm';
import { onWord } from '../lib/assistant.js';
import { blinkWeight, breathing, ease, FACE_MS, FACES, gaze, headSway, nextBlink } from '../lib/avatarMotion.js';
import { createMouth, VISEMES } from '../lib/lipSync.js';

const MODEL = '/models/study-guide.vrm';
// 30 pictures a second is smooth enough for idle movement and half the work of 60.
const FRAME_MS = 1000 / 30;
const ARMS_DOWN = 1.25; // radians; the model's rest pose has its arms held out sideways
const DISTANCE = 1.25; // metres from the head
const TURN = Math.PI / 6; // 30 degrees
const TILT = 0.17; // about 10 degrees up or down

const withVrm = (loader) => loader.register((parser) => new VRMLoaderPlugin(parser));

function useVrm() {
  const gltf = useGLTF(MODEL, false, false, withVrm);
  return useMemo(() => {
    const { vrm } = gltf.userData;
    // Skinned meshes can be wrongly treated as off screen once the bones move.
    vrm.scene.traverse((o) => { o.frustumCulled = false; });
    VRMUtils.rotateVRM0(vrm);
    const bone = (name) => vrm.humanoid.getNormalizedBoneNode(name);
    bone('leftUpperArm').rotation.z = -ARMS_DOWN;
    bone('rightUpperArm').rotation.z = ARMS_DOWN;
    return vrm;
  }, [gltf]);
}

// The cursor anywhere on the page, not only over the picture.
function useCursor(invalidate) {
  const cursor = useRef(null);
  useEffect(() => {
    const move = (e) => {
      cursor.current = { x: e.clientX, y: e.clientY };
      invalidate();
    };
    window.addEventListener('pointermove', move, { passive: true });
    return () => window.removeEventListener('pointermove', move);
  }, [invalidate]);
  return cursor;
}

// face: { name, id } for a reaction. A new id shows it again.
function Person({ face, talking, still }) {
  const vrm = useVrm();
  const { camera, gl, invalidate, controls } = useThree();
  const cursor = useCursor(invalidate);
  const [target] = useState(() => new Object3D());
  const head = useMemo(() => new Vector3(), []);
  const state = useRef({ time: 0, blinkAt: nextBlink(0), shown: null, weights: {} });
  const mouth = useRef(createMouth()).current;

  // The mouth follows the words Read aloud reports; with no word events it moves on a pattern.
  useEffect(() => onWord((word) => mouth.word(word, state.current.time)), [mouth]);
  useEffect(() => {
    mouth.talking(talking, state.current.time);
    invalidate();
  }, [talking, mouth, invalidate]);

  // Aim the camera at the head bone, a little below it so the shoulders show too.
  useEffect(() => {
    vrm.scene.updateMatrixWorld(true);
    vrm.humanoid.getRawBoneNode('head').getWorldPosition(head);
    const y = head.y - 0.09;
    camera.position.set(0, y, DISTANCE);
    camera.lookAt(0, y, 0);
    if (controls) {
      controls.target.set(0, y, 0);
      controls.update();
    }
    target.position.set(0, head.y, 1.5);
    vrm.lookAt.target = target;
    invalidate();
  }, [vrm, camera, controls, head, target, invalidate]);

  // Show the reaction's face for a few seconds. "relaxed" (idle) stays until the next sign of life.
  useEffect(() => {
    state.current.shown = face?.name ?? null;
    invalidate();
    if (!face || face.name === 'relaxed') return undefined;
    const id = setTimeout(() => {
      state.current.shown = null;
      invalidate();
    }, FACE_MS);
    return () => clearTimeout(id);
  }, [face, invalidate]);

  useFrame((_, delta) => {
    const s = state.current;
    const seconds = Math.min(delta, 0.1); // after a pause, don't jump
    const { expressionManager: faces, humanoid } = vrm;

    for (const name of FACES) {
      const goal = s.shown === name ? 1 : 0;
      s.weights[name] = still ? goal : ease(s.weights[name] ?? 0, goal, seconds);
      faces.setValue(name, s.weights[name]);
    }

    // With reduced motion there is no movement at all, only the change of face.
    if (!still) {
      s.time += seconds;
      if (s.time > s.blinkAt + 0.2) s.blinkAt = nextBlink(s.time);
      faces.setValue('blink', blinkWeight(s.time, s.blinkAt));
      const speech = mouth.weights(s.time);
      for (const v of VISEMES) faces.setValue(v, speech[v]);

      humanoid.getNormalizedBoneNode('chest').rotation.x = breathing(s.time);
      const sway = headSway(s.time);
      const nod = talking ? Math.sin(s.time * 5) * 0.04 : 0;
      humanoid.getNormalizedBoneNode('neck').rotation.set(sway.x + nod, sway.y, sway.z);

      if (cursor.current) {
        const box = gl.domElement.getBoundingClientRect();
        const aim = gaze(cursor.current, { x: box.x + box.width / 2, y: box.y + box.height / 3 },
          { width: window.innerWidth, height: window.innerHeight });
        target.position.set(aim.x * 1.5, head.y + aim.y, 1.5);
      }
    }
    vrm.update(seconds);
  });

  return <primitive object={vrm.scene} />;
}

// Shown while the model downloads.
function Placeholder() {
  return (
    <mesh position={[0, 1.45, 0]}>
      <capsuleGeometry args={[0.12, 0.2, 4, 12]} />
      <meshBasicMaterial color="#818cf8" wireframe />
    </mesh>
  );
}

// Asks for a new picture 30 times a second, and not at all while the tab is hidden or the avatar rests.
function Ticker({ running }) {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    let id = null;
    const sync = () => {
      clearInterval(id);
      if (running && !document.hidden) id = setInterval(invalidate, FRAME_MS);
    };
    sync();
    document.addEventListener('visibilitychange', sync);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', sync);
    };
  }, [running, invalidate]);
  return null;
}

// After the "idle" reaction the face settles for a moment, then drawing stops.
function useResting(face) {
  const [resting, setResting] = useState(false);
  useEffect(() => {
    setResting(false);
    if (face?.name !== 'relaxed') return undefined;
    const id = setTimeout(() => setResting(true), 2000);
    return () => clearTimeout(id);
  }, [face]);
  return resting;
}

export default function Avatar3D({ face = null, talking = false, still = false }) {
  const resting = useResting(face);
  return (
    <Canvas aria-hidden="true" frameloop="demand" dpr={[1, 1.5]} camera={{ position: [0, 1.45, DISTANCE], fov: 28, near: 0.1, far: 20 }}>
      <hemisphereLight args={['#ffffff', '#8888aa', 1.6]} />
      <directionalLight position={[1, 2, 3]} intensity={1.4} />
      <Suspense fallback={<Placeholder />}>
        <Person face={face} talking={talking} still={still} />
      </Suspense>
      <OrbitControls makeDefault enablePan={false} minDistance={0.8} maxDistance={1.8}
        minAzimuthAngle={-TURN} maxAzimuthAngle={TURN} minPolarAngle={Math.PI / 2 - TILT} maxPolarAngle={Math.PI / 2 + TILT} />
      <Ticker running={!still && !resting} />
    </Canvas>
  );
}
