# 3D performance basics

## 5-minute revision card

**Key rules**

- Every separate mesh is usually one **draw call**; thousands of draw calls are slow.
- Many copies of the same shape: use **instancing** (`instancedMesh`), one draw call for all.
- Move things by mutating refs in `useFrame`, never with React state.
- Nothing moving? Use `frameloop="demand"` so it only renders when something changes.
- Cap the pixel ratio: `dpr={[1, 2]}`.
- Lazy-load the 3D code so the rest of the app doesn't wait for Three.js.

**3 gotchas**

- A new geometry or material per object wastes memory: share them.
- Creating vectors inside `useFrame` makes garbage 60 times a second.
- A 4096 x 4096 texture uses about 64 MB of GPU memory before mipmaps.

**3 interview one-liners**

- *Draw call?* One instruction from the CPU to the GPU to draw something.
- *Instancing?* Draw the same geometry many times in one call, each copy with its own matrix.
- *frameloop demand?* Render only after `invalidate()` or a prop change.

---

**Track:** Core · **Additional**.

## Mental model

The GPU is a **fast printing press**, but each new job needs the operator to walk over and set it up (a draw call). Printing one sheet with 1000 copies of a picture (instancing) is quick; 1000 separate jobs of one copy each is slow, even though the ink is the same.

## Measure first

```jsx
import { useThree, useFrame } from '@react-three/fiber';

function DrawCalls() {
  const gl = useThree((s) => s.gl);
  useFrame(() => { document.title = `calls: ${gl.info.render.calls}`; });
  return null;
}
```

drei's `<Stats />` adds an FPS meter (not for production). The browser's Performance panel shows long frames.

## Instancing

```jsx
import { useLayoutEffect, useRef } from 'react';
import { Object3D } from 'three';

const COUNT = 1000;
const dummy = new Object3D();   // reused for every matrix

function Cubes() {
  const ref = useRef();
  useLayoutEffect(() => {
    for (let i = 0; i < COUNT; i++) {
      dummy.position.set((i % 10) - 4.5, Math.floor(i / 10) % 10 - 4.5, Math.floor(i / 100) - 4.5);
      dummy.updateMatrix();
      ref.current.setMatrixAt(i, dummy.matrix);
    }
    ref.current.instanceMatrix.needsUpdate = true;
  }, []);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, COUNT]}>
      <boxGeometry args={[0.5, 0.5, 0.5]} />
      <meshStandardMaterial color="orange" />
    </instancedMesh>
  );
}
```

1000 cubes, one draw call. Each instance can also have its own colour with `setColorAt`.

## Render less

```jsx
<Canvas frameloop="demand" dpr={[1, 2]}>
```

- `frameloop="demand"`: renders after prop changes and when something calls `invalidate()` (drei's OrbitControls does that while you drag). Good for product viewers; not for scenes that animate all the time.
- `dpr={[1, 2]}`: never render more than twice the CSS pixels, even on 3x phone screens.
- Shadows, post-processing and high-polygon models are the usual expensive extras. Add them one at a time and measure.

## Load less

```jsx
import { lazy, Suspense } from 'react';

const Scene3D = lazy(() => import('./Scene3D.jsx'));   // three.js goes into its own chunk

export function Hero() {
  return (
    <Suspense fallback={<div className="placeholder">Loading 3D view...</div>}>
      <Scene3D />
    </Suspense>
  );
}
```

Three.js plus React Three Fiber is several hundred KB of JavaScript. With `lazy`, pages without 3D don't download it, and the page can show text first. Compress models and keep textures as small as the screen needs.

## Clean up

R3F disposes geometries and materials it created when their components unmount. Things you create yourself with `new` (outside JSX) and loaded textures you swap out are yours to `dispose()`.

## Common mistakes

- `useState` for per-frame positions.
- A separate `<mesh>` for each of 5000 identical objects.
- `new Vector3()` inside `useFrame`.
- Full-resolution rendering on high-DPI phones.
- Loading Three.js on pages that don't show 3D.

## Interview questions

**1. Why are many meshes slow even if each is simple?**
Each needs its own draw call, and the CPU-side cost per call adds up.

**2. When would you use instancing?**
Many copies of the same geometry and material: trees, particles, chart bars.

**3. What does frameloop="demand" change?**
The scene renders only when something changes instead of 60 times a second.

**4. Why cap dpr?**
Pixel count grows with the square of the ratio: a 3x screen is 9 times the pixels of 1x.

**5. How keep Three.js out of the main bundle?**
Dynamic `import()` with `React.lazy` and Suspense.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
import * as THREE from 'three';
const dummy = new THREE.Object3D();
dummy.position.set(1, 2, 3);
dummy.scale.set(2, 2, 2);
dummy.updateMatrix();
const e = dummy.matrix.elements;
console.log(e.slice(12, 15), e[0], e[5], e[10]);
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
[ 1, 2, 3 ] 2 2 2
```

A Three.js matrix stores position in elements 12 to 14 and, with no rotation, the scale on the diagonal. `setMatrixAt` copies exactly these 16 numbers per instance.
