# OrbitControls, pointer events and React state

## 5-minute revision card

**Key rules**

- `<OrbitControls />` from drei lets the user drag to rotate, scroll or pinch to zoom, and right-drag to pan.
- Limit the controls (`minDistance`, `maxDistance`, `maxPolarAngle`, `enablePan`) so users can't get lost.
- Meshes take pointer events: `onClick`, `onPointerOver`, `onPointerOut`.
- Events hit the nearest object first and then bubble to objects behind it; call `e.stopPropagation()` to stop that.
- React state can drive the scene (colour, selection); per-frame motion stays in refs.

**3 gotchas**

- Without `stopPropagation`, one click can select two objects.
- OrbitControls captures the mouse wheel, so the page can't scroll over the canvas.
- Canvas content is invisible to screen readers and keyboards: offer HTML controls too.

**3 interview one-liners**

- *How does R3F know what you clicked?* Raycasting: it shoots a ray from the camera through the pointer.
- *OrbitControls target?* The point the camera orbits around and looks at.
- *useThree?* Reads the renderer state: camera, size, gl, scene.

---

**Track:** Core · **Additional**.

## Mental model

The camera is a **drone on a tether** tied to the target point. OrbitControls lets you fly the drone round the tether and pull it in or out; the limits are the tether's shortest and longest length and how low it may fly.

## OrbitControls

```jsx
import { OrbitControls } from '@react-three/drei';

<Canvas camera={{ position: [3, 2, 5] }}>
  <OrbitControls
    makeDefault                 // other drei helpers can find these controls
    enableDamping               // smooth glide after you let go
    enablePan={false}
    minDistance={2}
    maxDistance={10}
    maxPolarAngle={Math.PI / 2} // never go below the floor
    target={[0, 0.5, 0]}
  />
  {/* scene */}
</Canvas>
```

## Pointer events

```jsx
function Box({ position, selected, onSelect }) {
  const [hovered, setHovered] = useState(false);
  return (
    <mesh
      position={position}
      onClick={(e) => { e.stopPropagation(); onSelect(); }}
      onPointerOver={(e) => { e.stopPropagation(); setHovered(true); }}
      onPointerOut={() => setHovered(false)}
      scale={hovered ? 1.15 : 1}
    >
      <boxGeometry />
      <meshStandardMaterial color={selected ? 'tomato' : 'lightgray'} />
    </mesh>
  );
}
```

The event `e` includes `e.point` (where the ray hit, in world space), `e.distance` and `e.object`. A hover changes state only twice (over, out), so `useState` is fine here; anything that changes every frame belongs in `useFrame` and a ref.

Set `document.body.style.cursor = 'pointer'` in `onPointerOver` (and back to `'auto'` in `onPointerOut`) so users can see what is clickable.

## Reading the renderer: useThree

```jsx
import { useThree } from '@react-three/fiber';

function CameraInfo() {
  const camera = useThree((state) => state.camera);
  const size = useThree((state) => state.size);
  // camera.position, size.width, size.height...
}
```

Pass a selector so the component re-renders only when that piece changes.

## Worked example: pick a box

```jsx
const BOXES = [[-1.5, 0.5, 0], [0, 0.5, 0], [1.5, 0.5, 0]];

export default function App() {
  const [selected, setSelected] = useState(null);
  return (
    <div style={{ height: '100vh', display: 'grid', gridTemplateRows: 'auto 1fr' }}>
      <p aria-live="polite">{selected === null ? 'Nothing selected' : `Box ${selected + 1} selected`}</p>
      <Canvas camera={{ position: [3, 3, 5] }} onPointerMissed={() => setSelected(null)}>
        <ambientLight intensity={0.6} />
        <directionalLight position={[3, 5, 2]} intensity={2} />
        {BOXES.map((p, i) => (
          <Box key={i} position={p} selected={selected === i} onSelect={() => setSelected(i)} />
        ))}
        <OrbitControls makeDefault enableDamping minDistance={3} maxDistance={12} maxPolarAngle={Math.PI / 2} />
      </Canvas>
    </div>
  );
}
```

`onPointerMissed` on the Canvas fires when a click hits nothing, which is a natural "deselect". The `aria-live` text tells screen-reader users what changed.

## Common mistakes

- Forgetting `e.stopPropagation()` and selecting the object behind as well.
- Unlimited zoom, so users fly inside the model or lose it.
- Setting state in `useFrame`.
- The only way to do something is clicking a 3D object: add an HTML button for keyboard users.
- Forgetting to reset the cursor in `onPointerOut`.

## Interview questions

**1. How do pointer events on meshes work?**
R3F raycasts from the camera through the pointer and calls handlers on the objects the ray hits, nearest first.

**2. What does stopPropagation do in R3F?**
Stops the event reaching objects further along the ray (and parents).

**3. Why limit OrbitControls?**
To keep the model in view and the camera out of the floor.

**4. How do you deselect on empty space?**
`onPointerMissed` on the Canvas.

**5. How keep a 3D scene accessible?**
Mirror actions in HTML controls and announce changes with text.

## Predict the output

Write your answer down **before** scrolling to the end. Each box is 1 unit wide.

```js
import * as THREE from 'three';
const ray = new THREE.Raycaster(new THREE.Vector3(0.2, 0.1, 5), new THREE.Vector3(0, 0, -1));
const box = () => new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial());
const near = box(); near.name = 'near'; near.position.z = 1;
const far = box(); far.name = 'far'; far.position.z = -2;
near.updateMatrixWorld(); far.updateMatrixWorld();
const hits = ray.intersectObjects([far, near]);
console.log(hits.map((h) => h.object.name), hits[0].distance);
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
[ 'near', 'far' ] 3.5
```

Hits are sorted by distance, whatever order you pass the objects. The near box's front face is at z = 1.5, which is 3.5 from the ray's start at z = 5. (The ray is slightly off-centre on purpose: through the exact centre it would hit the edge shared by the two triangles of the face and count the box twice.) R3F uses the same order: nearest object first.
