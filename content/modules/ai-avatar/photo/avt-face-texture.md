# The photo on the face: levelled, cropped and feathered

## 5-minute revision card

**Key rules**

- The face texture is built in four steps: **level** (rotate so the eyes are horizontal), **crop** a square from the eye distance, **resize** (512 or 1024 px), **feather** the edges with an alpha channel.
- Everything is measured in **eye distances**, so it works for any photo size.
- The crop is always **inside the image**: shift it, shrink it if needed, and say so in a note.
- The fade uses **smootherstep** (flat at both ends), so there is no visible ring where it starts or stops.
- Landmarks go to the page as **fractions** of the texture, so the 3D head can line up its eyes with the photo's.

**3 gotchas**

- OpenCV's positive angle is **counter-clockwise on screen**, with y pointing down. Get the sign wrong and the tilt doubles.
- Black corners after rotation: mark them with alpha 0 and fill colours by replication, or a dark fringe shows.
- A feather that reaches the hairline: the photo's hair is painted on the forehead. Keep the top low.

**3 interview one-liners**

- *Why rotate about the eye midpoint?* The eyes stay where they are; only the tilt goes.
- *Why fractions instead of pixels?* The texture can be any size and the 3D side does not need to know the photo.
- *Why smootherstep?* Zero first and second derivative at both ends: the eye cannot find an edge.

---

**Track:** AI Engineer · **Build a talking 3D avatar**.

## Mental model

A **transfer tattoo**. Straighten the picture, cut a square around it, and make the edges of the transfer thin so it melts into the skin. Mark where the eyes and mouth are on the transfer, so you can press it on the right place.

## How THREE-DIMENSION does it

M2 part 2 (commit `eff1692`, "face texture builder and API, photo face patch on the stylised head"), then more than forty commits on the edge of the patch: tone matching at the edges, no smear past the outline, the photo's own beard, eyes and brows, a 1024 px texture for large sharp photos (`ffaf01f`), and shadows from side light evened out (PR #33).

```text
backend/app/texture.py     build_face_texture(image, face) -> FaceTexture (RGBA, landmark fractions, skin colours, notes)
backend/app/glasses.py     glasses measured from the photo and taken off the texture (worn in 3D instead)
backend/app/avatars.py     POST /api/avatars/{id}/face-texture, GET .../face-texture (PNG) and .../info
frontend/src/avatar/facePatch.js, faceCanvas.js, headFit.js   put the patch on the 3D head and fit the head to it
docs/PHOTO_FACE.md         the long list of what was tried, what was seen on renders, and what is still wrong
```

The real crop:

```python
SIDE_FACTOR = 2.9  # crop side / distance between the eyes (a face is about 2.3 eye distances wide)
EYE_FRAC = 0.42    # eyes sit this far down the crop

def crop_square(mid, eye_dist, width, height):
    side = max(8, int(round(SIDE_FACTOR * eye_dist)))
    ...
    left = mid[0] - side / 2
    top = mid[1] - EYE_FRAC * side
    clamped_left = min(max(left, 0.0), width - side)
    clamped_top = min(max(top, 0.0), height - side)
```

And the feather, vectorised with numpy:

```python
ELLIPSE = (0.5, 0.575, 0.385, 0.43)  # centre x, centre y, half width, half height (fractions of the side)
FEATHER = (0.62, 1.0)                # alpha 1 inside 62 % of the ellipse radius, 0 at the ellipse

def feather_alpha(size, start=0.62, end=1.0, ellipse=ELLIPSE):
    cx, cy, rx, ry = ellipse
    c = (np.arange(size, dtype=np.float32) + 0.5) / size          # pixel centres as fractions
    d = np.sqrt(((c[None, :] - cx) / rx) ** 2 + ((c[:, None] - cy) / ry) ** 2)
    t = np.clip((end - d) / (end - start), 0.0, 1.0)
    return t * t * t * (t * (6 * t - 15) + 10)                    # smootherstep
```

`d` is a "distance in ellipse units": 1 on the ellipse, 0 in its centre. The numpy version computes your `feather(d)` for every pixel at once.

## Why the ellipse is low and narrow

The patch is **narrower than the crop**, so the photo's background beside the cheeks has faded out before the face outline, and the avatar's own skin shows there. Its **top is low** (about 0.8 eye distances above the eyes), so the photo's hair and hairline stay off; the avatar's own hair and forehead show above. A wide, soft fade hides the outline of the patch. Each of these was a commit after seeing renders.

## Worked example: levelling

```text
right eye (100, 100), left eye (200, 130)
angle = atan2(30, 100) = 16.7 degrees   (the left eye is lower)
rotate every point about (150, 115) by +16.7 (counter-clockwise on screen)
-> right eye (97.8, 115), left eye (202.2, 115)   level, same distance apart
```

The texture then stores `rotation_deg = 16.7`, so the frontend could undo it if it ever needed the photo's own angle.

## Common mistakes

- Cropping a fixed number of pixels. Big and small photos then give different faces.
- Rounding landmark fractions to 2 decimals: on a 1024 px texture that is a 10 px error at the eyes.
- Fading with a straight line (`t` instead of `smootherstep(t)`): a visible step where the fade starts.
- Never saying why the result is off ("the face is close to the edge"). Notes cost nothing.

## Interview questions

**1. How would you put a photo of a face onto a 3D head?**
Find landmarks, level and crop the face, build a texture with an alpha fade, and map it onto the head's UVs so the photo's eyes, nose and mouth meet the head's; match the skin tone at the edges.

**2. What is an affine transform?**
A linear map plus a shift (2x3 matrix in 2D): rotation, scale, shear and translation. Straight lines stay straight.

**3. Why is the alpha "straight" and not premultiplied here?**
The PNG stores colour and alpha separately; the colours under alpha 0 are filled by replication so filtering never pulls in black.

**4. How do you test image code without real faces?**
Draw synthetic images (shapes, gradients, a drawn face) and check geometry and colours numerically; keep real photos out of the repository.
