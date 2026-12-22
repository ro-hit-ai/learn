// Your photo as a talking 3D avatar. The picture sits on a gently curved surface (so it has depth
// when the head turns), sways and breathes, blinks, and opens its mouth with the Read aloud voice.
// All of it happens in a small shader on the photo: no face model, no download, no service.
// A drawn picture can come with its own eye and mouth frames (parts in its face file); those are
// swapped in like an animation instead of stretching the picture.
// A half-body drawing (figure in its face file) stays flat: the chest breathes and the head sways a
// little inside the picture, while the arms and hands stay still.
// Loaded with React.lazy, like the VRM avatar, so three.js downloads only when the avatar is shown.
import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { PlaneGeometry, SRGBColorSpace, TextureLoader } from 'three';
import { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber';
import { onWord } from '../lib/assistant.js';
import { blinkWeight, breathing, ease, FACE_MS, gaze, headSway, nextBlink } from '../lib/avatarMotion.js';
import { createMouth } from '../lib/lipSync.js';
import { eyeFrame, figureView, mouthFrame, mouthOpen, readFace } from '../lib/photoFace.js';
import { Ticker, useCursor, useResting } from './avatarParts.jsx';

const DEPTH = 0.12; // how far the middle of the face bulges forward
const FOV = 30;
const CAMERA_Z = 3;

const vertexShader = /* glsl */ `
  uniform vec2 uFace;    // face centre, 0..1 across the shown part of the photo
  uniform vec2 uRadius;  // face radius in the same units, per axis
  uniform float uDepth;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec2 d = (uv - uFace) / uRadius;
    vec3 p = position;
    p.z += uDepth * exp(-dot(d, d) * 0.9);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

// Works in photo pixels with y pointing down, like the numbers in avatar.json.
const fragmentShader = /* glsl */ `
  uniform sampler2D uMap;
  uniform vec2 uSize;      // photo width, height
  uniform vec4 uCrop;      // x, y, width, height of the shown part
  uniform vec2 uAcross;    // unit vector along the eyes (head tilt)
  uniform vec2 uMouth;
  uniform float uHalfWidth;
  uniform float uChin;
  uniform float uOpen;     // 0..1
  uniform vec2 uEyeL;
  uniform vec2 uEyeR;
  uniform vec2 uEye;       // half width, half height
  uniform float uBlink;    // 0..1
  varying vec2 vUv;

  vec3 photo(vec2 p) {
    return texture2D(uMap, vec2(p.x / uSize.x, 1.0 - p.y / uSize.y)).rgb;
  }

  // Closes one eye: skin from just above the eye slides down over it.
  vec3 lid(vec3 colour, vec2 p, vec2 eye, vec2 down) {
    vec2 d = vec2(dot(p - eye, uAcross), dot(p - eye, down));
    float inside = 1.0 - smoothstep(0.75, 1.0, length(d / (uEye * vec2(1.15, 1.35))));
    float lidLine = -uEye.y + 2.0 * uEye.y * uBlink; // moves from the top of the eye to the bottom
    float covered = smoothstep(-1.5, 1.5, lidLine - d.y);
    vec3 skin = mix(photo(p - down * uEye.y * 1.3), photo(p + down * uEye.y * 1.6), 0.5);
    return mix(colour, skin, inside * covered * step(0.01, uBlink));
  }

  void main() {
    vec2 p = vec2(uCrop.x + vUv.x * uCrop.z, uCrop.y + (1.0 - vUv.y) * uCrop.w);
    vec2 down = vec2(-uAcross.y, uAcross.x);

    // The jaw drops: everything between the lips and the chin moves down a little.
    vec2 m = vec2(dot(p - uMouth, uAcross), dot(p - uMouth, down));
    float drop = uOpen * uChin * 0.7;
    float wx = 1.0 - smoothstep(uHalfWidth * 0.75, uHalfWidth * 1.6, abs(m.x));
    float wy = 1.0 - smoothstep(uChin * 1.0, uChin * 1.9, m.y);
    vec2 source = p;
    source = p - down * drop * wx * wy * smoothstep(0.0, 3.0, m.y); // eases in, so no hard seam at the lips
    vec3 colour = photo(source);

    // The gap that opens between the lips is the inside of the mouth.
    float gapH = max(drop * wx * 0.5, 0.001);
    vec2 g = vec2(m.x / (uHalfWidth * 0.8), (m.y - gapH) / gapH);
    float inside = (1.0 - smoothstep(0.7, 1.0, length(g))) * smoothstep(0.05, 0.2, uOpen);
    vec3 mouth = mix(vec3(0.32, 0.1, 0.1), vec3(0.1, 0.03, 0.03), clamp(1.0 - abs(g.y), 0.0, 1.0));
    colour = mix(colour, mouth, inside);

    colour = lid(colour, p, uEyeL, down);
    colour = lid(colour, p, uEyeR, down);
    gl_FragColor = vec4(colour, 1.0);
    #include <colorspace_fragment>
  }
`;

// Drawn avatars: shows the main picture, with the current eye and mouth frames laid over their places.
const framesShader = /* glsl */ `
  uniform sampler2D uMap;
  uniform sampler2D uParts;
  uniform vec2 uSize;
  uniform vec2 uPartsSize;
  uniform vec4 uCrop;
  uniform vec4 uEyesRect;  // x, y, width, height in the main picture
  uniform vec4 uMouthRect;
  uniform vec2 uEyesAt;    // the frame's corner in the parts picture; x < 0 = keep the main picture
  uniform vec2 uMouthAt;
  uniform vec4 uHead;      // half-body only: middle x, width, bottom y, height of the head; width 0 = off
  uniform vec2 uNeck;
  uniform float uWaist;
  uniform float uTurn;     // head tilt in radians
  uniform vec2 uShift;     // head movement in picture pixels
  uniform float uBreath;   // chest movement in picture pixels
  varying vec2 vUv;

  // Where a moved point came from. Both movements fade out smoothly, so no edge can show.
  vec2 still(vec2 p) {
    if (uHead.y == 0.0) return p;
    float side = abs(p.x - uNeck.x) / uSize.x;
    float chest = (1.0 - smoothstep(0.25, 0.34, side)) * (1.0 - smoothstep(uNeck.y, uWaist, p.y));
    p.y += uBreath * chest;
    float head = (1.0 - smoothstep(0.53, 0.68, abs(p.x - uHead.x) / uHead.y))
      * (1.0 - smoothstep(uHead.z - uHead.w * 0.15, uHead.z + uHead.w * 0.15, p.y));
    vec2 d = p - uNeck;
    return p - head * (uTurn * vec2(-d.y, d.x) + uShift);
  }

  vec3 over(vec3 colour, vec2 p, vec4 rect, vec2 at) {
    vec2 q = p - rect.xy;
    // Stay 6px inside the frame, so a neighbouring frame never bleeds in at small sizes.
    vec2 ok = step(vec2(6.0), q) * step(q, rect.zw - 6.0);
    vec2 uv = (at + q) / uPartsSize;
    vec3 part = texture2D(uParts, vec2(uv.x, 1.0 - uv.y)).rgb;
    return mix(colour, part, ok.x * ok.y * step(0.0, at.x));
  }

  void main() {
    vec2 p = still(vec2(uCrop.x + vUv.x * uCrop.z, uCrop.y + (1.0 - vUv.y) * uCrop.w));
    vec3 colour = texture2D(uMap, vec2(p.x / uSize.x, 1.0 - p.y / uSize.y)).rgb;
    colour = over(colour, p, uEyesRect, uEyesAt);
    colour = over(colour, p, uMouthRect, uMouthAt);
    gl_FragColor = vec4(colour, 1.0);
    #include <colorspace_fragment>
  }
`;
const KEEP = [-1, -1];

// avatar.json (your face positions). Falls back to defaults if it is missing. One request per file.
const faceFiles = new Map();
function useFaceJson(url) {
  const [json, setJson] = useState(() => faceFiles.get(url));
  useEffect(() => {
    if (faceFiles.has(url)) { setJson(faceFiles.get(url)); return undefined; }
    let live = true;
    fetch(url)
      .then((r) => (r.ok && (r.headers.get('content-type') ?? '').includes('json') ? r.json() : null))
      .catch(() => null)
      .then((data) => { faceFiles.set(url, data); if (live) setJson(data); });
    return () => { live = false; };
  }, [url]);
  return json;
}

function Photo({ src, face, reaction, talking, still }) {
  const { parts } = face;
  const figure = parts && face.figure;
  const [texture, partsTexture] = useLoader(TextureLoader, parts ? [src, parts.src] : [src]);
  texture.colorSpace = SRGBColorSpace;
  if (partsTexture) partsTexture.colorSpace = SRGBColorSpace;
  const { viewport, size, invalidate, gl } = useThree();
  const group = useRef();
  const cursor = useCursor(invalidate);
  const mouth = useRef(createMouth()).current;
  const state = useRef({ time: 0, blinkAt: 2, open: 0, shown: null });

  // A half-body picture fills the box exactly, showing the part that suits the box's shape.
  const crop = figure ? figureView([size.width, size.height], face.size, figure) : face.crop;
  const [cx, cy, cw, ch] = figure ? [0, 0, ...face.size] : face.crop;
  const aspect = crop[2] / crop[3];
  // Cover the whole avatar box (with room to turn), like a photo set to "cover".
  const margin = figure ? 1 : 1.1;
  const width = Math.max(viewport.width, viewport.height * aspect) * margin;
  const height = width / aspect;
  const geometry = useMemo(() => new PlaneGeometry(width, height, 48, 48), [width, height]);
  useEffect(() => () => geometry.dispose(), [geometry]);

  const uniforms = useMemo(() => {
    const [lx, ly] = face.leftEye;
    const [rx, ry] = face.rightEye;
    const len = Math.hypot(rx - lx, ry - ly) || 1;
    return {
      uMap: { value: texture },
      uSize: { value: face.size },
      uCrop: { value: face.crop },
      uAcross: { value: [(rx - lx) / len, (ry - ly) / len] },
      uMouth: { value: face.mouth },
      uHalfWidth: { value: face.mouthHalfWidth },
      uChin: { value: face.chin },
      uOpen: { value: 0 },
      uEyeL: { value: face.leftEye },
      uEyeR: { value: face.rightEye },
      uEye: { value: face.eye },
      uBlink: { value: 0 },
      uFace: { value: [(face.faceCentre[0] - cx) / cw, 1 - (face.faceCentre[1] - cy) / ch] },
      uRadius: { value: [face.faceRadius / cw, face.faceRadius / ch] },
      uDepth: { value: figure ? 0 : DEPTH },
      uHead: { value: figure ? [figure.head[0] + figure.head[2] / 2, figure.head[2], figure.head[1] + figure.head[3], figure.head[3]] : [0, 0, 0, 0] },
      uNeck: { value: figure?.neck ?? [0, 0] },
      uWaist: { value: figure?.waist ?? 0 },
      uTurn: { value: 0 },
      uShift: { value: [0, 0] },
      uBreath: { value: 0 },
      ...(parts && {
        uParts: { value: partsTexture },
        uPartsSize: { value: parts.size },
        uEyesRect: { value: parts.eyes.rect },
        uMouthRect: { value: parts.mouth.rect },
        uEyesAt: { value: KEEP },
        uMouthAt: { value: KEEP },
      }),
    };
  }, [texture, partsTexture, parts, figure, face, cx, cy, cw, ch]);

  useEffect(() => onWord((word) => mouth.word(word, state.current.time)), [mouth]);
  useEffect(() => {
    mouth.talking(talking, state.current.time);
    invalidate();
  }, [talking, mouth, invalidate]);

  // A surprised reaction opens the mouth a little for a few seconds.
  useEffect(() => {
    state.current.shown = reaction?.name ?? null;
    if (!reaction || reaction.name === 'relaxed') return undefined;
    const id = setTimeout(() => { state.current.shown = null; invalidate(); }, FACE_MS);
    return () => clearTimeout(id);
  }, [reaction, invalidate]);

  useFrame((_, delta) => {
    const s = state.current;
    uniforms.uCrop.value = crop; // a half-body crop changes when the dock is resized
    const seconds = Math.min(delta, 0.1);
    if (still) {
      uniforms.uOpen.value = 0;
      uniforms.uBlink.value = 0;
      if (parts) {
        uniforms.uEyesAt.value = KEEP;
        uniforms.uMouthAt.value = KEEP;
      }
      uniforms.uTurn.value = 0;
      uniforms.uShift.value = [0, 0];
      uniforms.uBreath.value = 0;
      return;
    }
    s.time += seconds;
    if (s.time > s.blinkAt + 0.2) s.blinkAt = nextBlink(s.time);
    uniforms.uBlink.value = blinkWeight(s.time, s.blinkAt);

    const speech = mouth.weights(s.time);
    if (parts) {
      const shape = mouthFrame(speech);
      uniforms.uEyesAt.value = parts.eyes[eyeFrame(uniforms.uBlink.value)] ?? KEEP;
      uniforms.uMouthAt.value = parts.mouth[shape === 'rest' && s.shown === 'surprised' ? 'oh' : shape] ?? KEEP;
    }
    const goal = Math.max(Math.min(1, mouthOpen(speech) * 1.6), s.shown === 'surprised' ? 0.45 : 0);
    s.open = ease(s.open, goal, seconds, 22);
    uniforms.uOpen.value = s.open;

    const sway = headSway(s.time);
    const nod = talking ? Math.sin(s.time * 5) * 0.03 : 0;
    let lookX = 0;
    let lookY = 0;
    if (cursor.current) {
      const box = gl.domElement.getBoundingClientRect();
      const aim = gaze(cursor.current, { x: box.x + box.width / 2, y: box.y + box.height / 3 },
        { width: window.innerWidth, height: window.innerHeight });
      lookX = aim.x * 0.12;
      lookY = -aim.y * 0.06;
    }
    if (figure) {
      uniforms.uTurn.value = sway.z;
      uniforms.uShift.value = [sway.y * 60 + lookX * 50, nod * 100 - lookY * 60];
      uniforms.uBreath.value = breathing(s.time) * 350; // up to 7 picture pixels
      return;
    }
    const g = group.current;
    g.rotation.set(sway.x * 1.5 + nod + lookY, sway.y * 1.5 + lookX, sway.z);
    g.position.y = breathing(s.time) * 0.4;
  });

  return (
    <group ref={group}>
      <mesh geometry={geometry}>
        <shaderMaterial uniforms={uniforms} vertexShader={vertexShader} fragmentShader={parts ? framesShader : fragmentShader} />
      </mesh>
    </group>
  );
}

// src / faceUrl: which picture and which face-points file to use (see lib/photo.js).
export default function PhotoAvatar3D({ face = null, talking = false, still = false, src, faceUrl }) {
  const resting = useResting(face);
  const json = useFaceJson(faceUrl);
  const positions = useMemo(() => (json === undefined ? null : readFace(json)), [json]);
  return (
    <Canvas aria-hidden="true" frameloop="demand" dpr={[1, 1.5]} camera={{ position: [0, 0, CAMERA_Z], fov: FOV, near: 0.1, far: 20 }}>
      <Suspense fallback={null}>
        {positions && <Photo src={src} face={positions} reaction={face} talking={talking} still={still} />}
      </Suspense>
      <Ticker running={!still && !resting} />
    </Canvas>
  );
}
