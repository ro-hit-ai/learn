# Measuring the face: from pixels to an avatar spec

## 5-minute revision card

**Key rules**

- An **AvatarSpec** is the avatar described as a few values: skin tone, hair colour and style, face ratio, eye spacing, mouth and jaw width, facial hair, build, height, clothes colours.
- Colours are sampled from **small patches** at known places (cheeks, forehead), then **trimmed** (shadows and highlights dropped) and reduced with a **median**, which ignores outliers.
- A dark photo makes dark skin. **Correct exposure first**: THREE-DIMENSION compares the whites of the eyes with how bright they normally are.
- Every number is **clamped** into a range, and every guess the code could not make keeps its default and gets a **note** for the person.
- The measurement fills the sliders; the person can change them. "Reset to photo" brings the measurement back.

**3 gotchas**

- Averaging a patch that holds a shadow and a highlight: the colour comes out grey.
- Comparing colours in RGB. Use a perceptual space (CIELAB, "delta E") when you ask "how different are these?".
- Letting the page send any value. Validate on the server with ranges and `extra="forbid"`.

**3 interview one-liners**

- *Median or mean?* Median: one bright highlight or dark pore does not move it.
- *Why Lab colour?* Distances in Lab roughly match how different colours look to people.
- *Where do you validate?* At the API boundary, with a schema: types, ranges, no unknown fields.

---

**Track:** AI Engineer · **Build a talking 3D avatar**.

## Mental model

A **tailor taking measurements**. They measure a few things carefully (not every inch), write them on a card (the spec), round them to sizes that exist (the ranges), and leave a note where they could not measure ("arms: not measured, standard length"). The customer can still say "a bit looser".

## How THREE-DIMENSION does it

M2 part 1 (commit `2bff8f3`, "photo-driven stylised avatar: analysis, AvatarSpec API, styled rig, spec editor"), then many commits on 17 to 19 Dec that made the readings better: exposure from the eye whites (`62ed75d`, colour cast; `df5a290`, exposure-corrected skin), hair measured from the photo (`25c7910`), jaw width from the face outline.

```text
backend/app/analysis.py   analyze_face(image, face) -> Analysis: skin (Lab), exposure gain, colour cast, hair, jaw, facial hair, mouth
backend/app/spec.py       AvatarSpec (Pydantic, ranges) and spec_from_analysis(a) -> (spec, notes)
backend/app/avatars.py    POST /api/avatars/{id}/spec builds it; GET and PUT read and change it
frontend/src/specEditor.js  the sliders and colour pickers, live on the avatar (applySpec)
```

The trimmed median, as written in `analysis.py`:

```python
def _trimmed_median_lab(pixels, lo=15, hi=85):
    """Median Lab colour after dropping the darkest and brightest pixels (shadows and highlights).
    Returns (median_lab, "busyness"): plain hair or skin is around 5-10; random clutter is 20-45."""
    lab = _to_lab(pixels)
    lo_v, hi_v = np.percentile(lab[:, 0], [lo, hi])
    kept = lab[(lab[:, 0] >= lo_v) & (lab[:, 0] <= hi_v)]
    ...
    return np.median(kept, axis=0), busy
```

The "busyness" is a nice extra: if a patch is very busy (hair over the cheek, a background), the reading is not trusted.

## Exposure from the eyes

The whites of the eyes are a reference most faces carry. `exposure_gain()` samples a small patch on each side of each pupil, keeps patches that are brighter than the skin, not strongly coloured and not clipped, and compares their lightness with what an ordinary exposure gives (L\* about 72 to 76). A darker white means the photo is underexposed; the gain (in **linear** light, between 0.6 and 4) brightens the skin reading before it becomes `skin_tone`. Where the whites cannot be read, the photo is taken as it is, and the panel says so.

## The spec is validated

```python
class AvatarSpec(BaseModel):
    model_config = ConfigDict(extra="forbid")          # an unknown field is an error, not ignored
    skin_tone: str = "#e0b08c"
    face_ratio: Annotated[float, Field(ge=0.72, le=0.95)] = 0.82
    ...
    @field_validator("skin_tone", "hair_color", "shirt_color", "trouser_color")
    @classmethod
    def _hex_color(cls, v: str) -> str:
        if not _HEX.match(v):
            raise ValueError("must be a colour like #aabbcc")
        return v.lower()
```

When the spec changed (new hair styles, a figure), the **API schema number** went up (lesson `avt-stage-tour`), so an old page and a new backend never silently disagree about fields.

## Worked example: the trimmed median

```text
8 cheek pixels   (224, 176, 140)
1 shadow         (30, 20, 15)      luma lowest  -> rank 0, dropped (0 < 1.5)
1 highlight      (255, 255, 255)   luma highest -> rank 9, dropped (9 >= 8.5)
median of the rest = (224, 176, 140) = #e0b08c
```

The mean of all ten would be about (205, 164, 130): a greyer, wrong skin.

## Common mistakes

- Measuring before levelling and cropping the face: patches land on the eyebrows.
- Silently keeping a default. Say "The hair could not be read in this photo" so the person knows to pick a style.
- Storing only the edited spec. Keep where each value came from (`source`), so "Reset to photo" works.
- Changing fields without bumping the API schema number.

## Interview questions

**1. How would you read a person's skin tone from a photo?**
Find the face and landmarks, sample small cheek and forehead patches, drop shadows and highlights, take a median in a perceptual colour space, and correct for exposure and colour cast using a reference such as the eye whites.

**2. What is `extra="forbid"` for?**
A typo in a field name (`skin_tnoe`) becomes a 422 instead of being ignored and silently keeping the old value.

**3. Why clamp measured values?**
Measurements can be wrong. A clamped value can still look odd, but it can never break the 3D model.

**4. Why a note instead of an error when something cannot be measured?**
The photo is still usable; the person only needs to know which slider to set themselves.
