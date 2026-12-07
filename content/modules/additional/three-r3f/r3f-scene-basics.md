# Three.js scenes with React Three Fiber

## 5-minute revision card

**Key rules**

- Every 3D picture needs a scene, a camera, objects and (usually) lights.
- A mesh is a geometry (shape) plus a material (surface).
- In React Three Fiber, `<Canvas>` creates the scene, camera and renderer for you.
- JSX tags map to Three.js classes: `<boxGeometry>` is `new THREE.BoxGeometry()`.
- Animate in `useFrame` by changing a ref, not React state.

**3 gotchas**

- `meshStandardMaterial` is black without lights.
- Constructor arguments go in `args`, as an array.
- Hooks like `useFrame` only work inside `<Canvas>`.

**3 interview one-liners**

- *What is React Three Fiber?* A React renderer for Three.js: you describe the scene as components.
- *Mesh?* Geometry plus material, placed in the scene.
- *Why not setState every frame?* 60 React renders a second; mutate the object through a ref instead.

---

**Track:** Core · **Additional**. Optional: learn it after the 30-day plan.

## Mental model

A 3D scene is a **film set**. The scene is the stage, meshes are the props, lights light them, and the camera decides what the audience sees. The renderer is the film crew that turns it all into a picture 60 times a second.

## Plain Three.js first

React Three Fiber (R3F) is a thin layer over Three.js, so it helps to see the plain version once:

```js
import * as THREE from 'three';

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(75, innerWidth / innerHeight, 0.1, 100);
camera.position.z = 3;

const cube = new THREE.Mesh(
  new THREE.BoxGeometry(1, 1, 1),
  new THREE.MeshStandardMaterial({ color: 'hotpink' }),
);
scene.add(cube);
scene.add(new THREE.AmbientLight(0xffffff, 0.5));
const sun = new THREE.DirectionalLight(0xffffff, 2);
sun.position.set(2, 3, 4);
scene.add(sun);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight);
document.body.append(renderer.domElement);
renderer.setAnimationLoop(() => {
  cube.rotation.y += 0.01;
  renderer.render(scene, camera);
});
```

## The same scene in React Three Fiber

```jsx
import { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';

function Cube() {
  const ref = useRef();
  useFrame((state, delta) => {
    ref.current.rotation.y += delta;          // delta = seconds since the last frame
  });
  return (
    <mesh ref={ref}>
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial color="hotpink" />
    </mesh>
  );
}

export default function App() {
  return (
    <Canvas camera={{ position: [0, 0, 3], fov: 75 }} style={{ height: '100vh' }}>
      <ambientLight intensity={0.5} />
      <directionalLight position={[2, 3, 4]} intensity={2} />
      <Cube />
    </Canvas>
  );
}
```

- `<Canvas>` makes the scene, a perspective camera, the renderer and the animation loop, and resizes with its parent. Give the parent a height.
- Any Three.js class works as a lower-case tag. `args` are the constructor arguments; other props set properties: `position={[x, y, z]}`, `rotation-x={0.5}`, `color="hotpink"`.
- Using `delta` makes the speed the same on a 60 Hz and a 120 Hz screen.

## Materials

| Material | Looks | Needs light? |
|---|---|---|
| `meshBasicMaterial` | flat colour, no shading | no |
| `meshNormalMaterial` | rainbow by surface direction (good for debugging) | no |
| `meshLambertMaterial` | matte, cheap | yes |
| `meshStandardMaterial` | realistic: `roughness`, `metalness` | yes |
| `meshPhysicalMaterial` | standard plus glass and clear-coat effects, heavier | yes |

## Lights

| Light | Like | Notes |
|---|---|---|
| `ambientLight` | light bouncing everywhere | no direction, no shadows |
| `hemisphereLight` | sky above, ground below | cheap outdoor fill |
| `directionalLight` | the sun | parallel rays; can cast shadows |
| `pointLight` | a bulb | fades with distance |
| `spotLight` | a torch | a cone |

A good default is one weak ambient (or hemisphere) light plus one directional light.

## Worked example: a small solar system

Children of a group move with the group, so rotating the parent makes the moon orbit:

```jsx
function Planet() {
  const orbit = useRef();
  useFrame((_, delta) => { orbit.current.rotation.y += delta * 0.5; });
  return (
    <group ref={orbit}>
      <mesh position={[2, 0, 0]}>
        <sphereGeometry args={[0.3, 32, 32]} />
        <meshStandardMaterial color="royalblue" roughness={0.4} />
      </mesh>
    </group>
  );
}
```

The sphere sits 2 units from the group's centre; turning the group carries it round in a circle.

## Common mistakes

- A black object: a lit material with no lights.
- A blank canvas: the parent element has no height.
- `useFrame` used outside `<Canvas>` (it throws).
- Calling `setState` inside `useFrame`.
- Creating `new THREE.Vector3()` inside `useFrame` on every frame (garbage for the collector).

## Interview questions

**1. What does `<Canvas>` set up?**
A scene, a camera, a WebGL renderer, the render loop and resizing.

**2. How do JSX tags map to Three.js?**
`<boxGeometry args={[1, 1, 1]} />` creates `new THREE.BoxGeometry(1, 1, 1)`; other props set properties.

**3. Why use delta in useFrame?**
So movement depends on time, not on the screen's frame rate.

**4. Standard vs basic material?**
Standard reacts to light (physically based); basic ignores light.

**5. How do you make one object orbit another?**
Put it inside a group and rotate the group.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
import * as THREE from 'three';
const group = new THREE.Group();
const ball = new THREE.Mesh();
ball.position.set(2, 0, 0);
group.add(ball);
group.position.set(0, 5, 0);
group.updateMatrixWorld();
const world = new THREE.Vector3();
ball.getWorldPosition(world);
console.log(ball.position.toArray(), world.toArray());
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
[ 2, 0, 0 ] [ 2, 5, 0 ]
```

`position` is local (relative to the parent). The world position adds the parent's offset.
