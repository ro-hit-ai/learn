# A real body: rigged models, retargeting and dress up

## 5-minute revision card

**Key rules**

- A **rigged model** is a mesh plus a skeleton. Every vertex has **skin weights**: how much each bone moves it. **Morph targets** (blendshapes) move vertices directly, for faces (smile, blink).
- Bones are found **by name**. Free models use a few naming schemes: Mixamo (`LeftArm`, often with a `mixamorig:` prefix) and 3ds Max Biped (`Bip01 L UpperArm`, as in Microsoft Rocketbox).
- **Retargeting** makes the model's bones follow our 16 joints: once at load, find each bone's *neutral* rotation; every frame, `bone world rotation = joint world rotation x neutral`.
- Check the **licence** before you use a model, and keep the licence file next to it.
- Clothes and hair built in code are skinned to the **same bones**, so they follow every gesture.

**3 gotchas**

- `LeftShoulder` in Mixamo is the collar bone. Our `shoulder_l` is `LeftArm`, the upper arm.
- The person's left is the model's left, which is on the right of the screen when it faces you.
- Retargeting with local rotations when the two skeletons have different rest poses: arms point the wrong way.

**3 interview one-liners**

- *What is skinning?* Each vertex follows a weighted mix of a few bones, so the mesh bends smoothly at joints.
- *Morph target or bone?* Bones for big rigid movement (arms, jaw), morphs for small soft shapes (a smile, a blink).
- *What is retargeting?* Driving one skeleton with animation made for another, by mapping bones and correcting for the difference in rest pose.

---

**Track:** AI Engineer · **Build a talking 3D avatar**.

## Mental model

A **glove puppet** on a hand. Your hand (our 16 joints) moves the same way whatever glove you wear. Each glove is cut differently (the model's bones and rest pose), so the first time you put one on, you feel where each finger sits (the neutral rotations). After that, every move of your hand moves the glove.

## How THREE-DIMENSION does it

The stand-in mannequin was fine for gestures, but a face from a photo needs a realistic head. On 16 Dec the project first looked at turning a photo into a 3D person with GPU models (`docs/M4_FEASIBILITY.md`, `docs/M4_GPU_TRIAL.md`) and **parked** that route: the owner's rule is no GPU and no rented hardware. Instead it compared free rigged base meshes (`docs/BASE_MESH_OPTIONS.md`, a separate test page `mesh-test.html`) and picked **Microsoft Rocketbox Male_Adult_08** (MIT), commit `a1429d0`.

- `frontend/src/avatar/retarget.js`: `JOINT_TO_BONE` (Mixamo names) and `BIPED` (Rocketbox names), `JOINT_PARENT`, and the neutral rotations. The arms are handled with `ARM_TIPS`: the direction from a bone to the next bone tells which way the limb points.
- `frontend/src/avatar/maleRig.js`: loads `public/models/male08/male08.glb`, builds the joints through `retarget.js`, and keeps the joint names and rest pose, so `createAvatar` and every gesture work unchanged. Tests check it.
- Later bodies used the same route: the female body (Rocketbox Female_Adult_01, `femaleRig.js`, commit `f895024`; her hair styles and Dress up in PR #25), and "a woman on the male body" made in code (`docs/WOMAN_SHAPE.md`).
- **Dress up** (PRs #17 and #18, `wardrobe.js`, `outfit.js`, `cloth.js`, `hairStyles.js`): hair styles, jackets, hats, jewellery, backdrops and dances, all built in code and bound to the body's bones.

## Skinning in one picture

```text
vertex position = sum over bones of  weight_b * (bone_b matrix * vertex at rest)
weights add up to 1, usually 1 to 4 bones per vertex
```

`three.js` does this on the graphics card for every `SkinnedMesh`. You only set bone rotations.

## Retargeting

```js
// once, at load: what would this bone's world rotation be in our zero pose?
neutral[joint] = jointWorld(zeroPose).invert().multiply(boneWorldInOurZeroPose);
// every frame:
boneWorld = jointWorld(now).multiply(neutral[joint]);
bone.quaternion = parentWorld.invert().multiply(boneWorld);   // back to the bone's local space
```

For the spine, neck and head the model's rest pose is close to ours. For the arms it is not: Rocketbox stands in an A-pose with the arms about 45 degrees out. So the neutral is computed from the **direction of the limb**: where the forearm bone sits relative to the upper arm tells which way the upper arm points, and that direction is turned onto our "straight down".

## Worked example: two skeletons, one map

```js
mapSkeleton(['mixamorig:Hips', 'mixamorig:Spine', 'mixamorig:Head']);
// { scheme: 'mixamo', bones: { hips: 'mixamorig:Hips', spine: 'mixamorig:Spine', head: 'mixamorig:Head' },
//   missing: ['neck', 'shoulder_l', ...] }
```

The loader keeps the **original** names (you need them to find the bones in the file) and reports the missing joints. A model with no neck bone can still be used: the neck joint simply moves nothing, and the panel can say so.

## Choosing a free model

| Check | Why |
|---|---|
| Licence (MIT, Apache-2.0, CC0 are easy) | Some popular face models are non-commercial or need a sign-up |
| Keep the licence file next to the model | THREE-DIMENSION keeps `LICENSE` in `public/models/male08/` |
| List it in `THIRD_PARTY.md` | One place that says what came from where, and what is **not** confirmed |
| Not a scan of a real person | The repository holds no photo or likeness of a real person, by rule |
| Size | A GLB of tens of MB slows the first visit |

## Common mistakes

- Matching bone names exactly when exporters add prefixes or spaces.
- Driving the model's bones with our local rotations directly. The rest poses differ, so arms fly out.
- Building clothes as separate rigid meshes glued to a bone: they float off at the elbows.
- Committing a model without its licence.

## Interview questions

**1. What is the difference between a bone rotation and a morph target?**
A bone moves all vertices weighted to it rigidly (with blending at joints). A morph target stores an offset for each vertex and is mixed in by a weight; good for faces.

**2. How would you support models from different sources?**
Keep one internal skeleton contract, write a mapping per naming scheme, compute rest-pose corrections at load, and test that every source keeps the contract.

**3. Why work in world rotations when retargeting?**
Bone hierarchies differ (extra twist or collar bones). World rotations compare the same thing in both skeletons; you convert back to local space at the end.

**4. What would you put in a third-party notice?**
Each model and package, its source, version or commit, its licence, and anything not confirmed (THREE-DIMENSION flags that one face model's licence is unconfirmed and says to check it before going public).
