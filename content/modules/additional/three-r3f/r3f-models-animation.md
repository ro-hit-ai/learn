# Loading glTF models and playing animations

## 5-minute revision card

**Key rules**

- glTF is the web's 3D format: `.glb` is one binary file, `.gltf` is JSON plus extra files.
- `useGLTF(url)` loads and caches a model; wrap it in `<Suspense>`.
- Show the loaded scene with `<primitive object={scene} />`.
- `useAnimations(animations)` gives you named `actions` to play, fade and stop.
- Check every model's licence before you ship it.

**3 gotchas**

- One Three.js object can have only one parent: rendering the same `scene` twice moves it.
- An action that is never stopped keeps blending with the next one.
- A 30 MB model makes the page feel broken on a phone.

**3 interview one-liners**

- *glTF?* "The JPEG of 3D": an open format for meshes, materials, skeletons and animations.
- *AnimationMixer?* The player that advances a model's clips each frame.
- *Crossfade?* Fade one action out while another fades in, so the switch is smooth.

---

**Track:** Core · **Additional**.

## Mental model

A glTF file is a **puppet in a box**: the puppet (meshes and a skeleton), its costume (materials) and a set of rehearsed moves (animation clips). `useGLTF` unpacks the box; `useAnimations` is the puppeteer who performs one move at a time and blends between them.

## Getting models

- Free, CC0 (public domain) models: Quaternius, Kenney and many on Poly Pizza. CC0 means no attribution is required, but crediting is still kind.
- "Free" is not the same as "free to use in your app": read the licence of each file (CC-BY needs credit; some marketplace models forbid redistribution).
- Keep web models small: a few MB at most. Blender can export `.glb`; tools such as glTF-Transform can compress them (not run in this lesson).

This lesson uses **RobotExpressive** by Tomás Laulhé (CC0 1.0), hosted in the Three.js examples. Its clips are: Dance, Death, Idle, Jump, No, Punch, Running, Sitting, Standing, ThumbsUp, Walking, WalkJump, Wave and Yes.

## Load and show a model

```jsx
import { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { useGLTF, Loader } from '@react-three/drei';

const ROBOT = 'https://threejs.org/examples/models/gltf/RobotExpressive/RobotExpressive.glb';

function Placeholder() {
  return (
    <mesh>
      <boxGeometry args={[1, 2, 1]} />
      <meshBasicMaterial wireframe color="gray" />
    </mesh>
  );
}

function Robot() {
  const { scene } = useGLTF(ROBOT);           // suspends until loaded, then cached
  return <primitive object={scene} position={[0, -1.5, 0]} scale={0.6} />;
}

export default function App() {
  return (
    <>
      <Canvas camera={{ position: [0, 0.5, 4] }} style={{ height: '100vh' }}>
        <hemisphereLight intensity={1.2} />
        <directionalLight position={[3, 5, 2]} intensity={2} />
        <Suspense fallback={<Placeholder />}>
          <Robot />
        </Suspense>
      </Canvas>
      <Loader />   {/* drei: an HTML progress bar while anything loads; outside the Canvas */}
    </>
  );
}

useGLTF.preload(ROBOT);                       // start downloading before the component renders
```

`<primitive>` places an object that already exists (the loaded scene) instead of creating a new one. The Suspense fallback must be something the canvas can draw, here a wireframe box; the loading text lives outside the canvas in `<Loader />`.

While testing this lesson with React 19, drei's `<Html>` used **as a Suspense fallback** sometimes crashed when the model finished loading ("Failed to execute removeChild"), so this lesson avoids that pattern. You may also see a `THREE.Clock` deprecation warning in the console: it comes from the library, not your code.

## Play animation clips

```jsx
import { useEffect } from 'react';
import { useGLTF, useAnimations } from '@react-three/drei';

function Robot({ clip }) {
  const { scene, animations } = useGLTF(ROBOT);
  const { ref, actions } = useAnimations(animations);   // attach ref to the model root

  useEffect(() => {
    const action = actions[clip];
    action?.reset().fadeIn(0.3).play();
    return () => action?.fadeOut(0.3);                    // fade out when the clip changes
  }, [clip, actions]);

  return <primitive ref={ref} object={scene} position={[0, -1.5, 0]} scale={0.6} />;
}
```

Pass `clip="Idle"`, then change it to `"Wave"` from a button outside the canvas: the effect fades the old action out and the new one in.

To play a clip **once** (a wave, a jump) and then go back to idle:

```js
import { LoopOnce } from 'three';

const wave = actions.Wave;
wave.reset().setLoop(LoopOnce, 1);
wave.clampWhenFinished = true;        // hold the last pose instead of snapping back
wave.play();
mixer.addEventListener('finished', backToIdle);   // mixer also comes from useAnimations
```

## Worked example: clip buttons

```jsx
const CLIPS = ['Idle', 'Wave', 'Dance', 'Yes'];

export default function App() {
  const [clip, setClip] = useState('Idle');
  return (
    <div style={{ height: '100vh', display: 'grid', gridTemplateRows: 'auto 1fr' }}>
      <div role="group" aria-label="Animation">
        {CLIPS.map((c) => (
          <button key={c} aria-pressed={clip === c} onClick={() => setClip(c)}>{c}</button>
        ))}
      </div>
      <Canvas camera={{ position: [0, 0.5, 4] }}>
        <hemisphereLight intensity={1.2} />
        <directionalLight position={[3, 5, 2]} intensity={2} />
        <Suspense fallback={<Placeholder />}>
          <Robot clip={clip} />
        </Suspense>
      </Canvas>
      <Loader />
    </div>
  );
}
```

The buttons are normal HTML, so they work with a keyboard and a screen reader. The canvas itself is just a picture to assistive technology.

## Common mistakes

- No `<Suspense>` around a component that calls `useGLTF`.
- Rendering the same loaded `scene` in two places (it can only have one parent): use `scene.clone()` for static models, or `SkeletonUtils.clone` from `three/examples/jsm/utils/SkeletonUtils.js` for animated ones.
- Playing a new action without fading out the old one.
- Shipping a model without checking its licence.
- Huge uncompressed textures inside the model.

## Interview questions

**1. .glb vs .gltf?**
Same format: .glb packs everything into one binary file; .gltf is JSON that points to separate binary and image files.

**2. Why Suspense?**
`useGLTF` suspends while loading; Suspense shows a fallback until it is ready.

**3. What does `<primitive>` do?**
Adds an existing Three.js object to the scene instead of creating one from JSX.

**4. How do you switch animations smoothly?**
Fade the old action out and the new one in over a short time (a crossfade).

**5. What does CC0 allow?**
Use for any purpose, including commercial, with no attribution required.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
import * as THREE from 'three';
const a = new THREE.Group();
const b = new THREE.Group();
const model = new THREE.Mesh();
a.add(model);
b.add(model);
console.log(a.children.length, b.children.length, model.parent === b);
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
0 1 true
```

`add` removes the object from its old parent first. That is why two `<primitive object={scene} />` tags show only one model.
