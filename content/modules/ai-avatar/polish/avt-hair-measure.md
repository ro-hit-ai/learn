# Hair measured from a photo

## 5-minute revision card

**Key rules**

- Measure in **eye distances**, not pixels. Then the size of the photo doesn't matter.
- Cut twice: first the **person from the wall**, then the **hair from the skin**.
- Use **medians** over many rows. One loose tuft mustn't change the result.
- What can't be read is **`None`**, and the avatar keeps its default. Never a guess that looks like a measurement.
- Check the way back: build the hair, **measure it like a photo**, and compare the numbers.

**3 gotchas**

- Hair cut off by the edge of the photo looks narrow. That's not a measurement.
- The camera is close. The sides of the head are further away than the eyes, so they look smaller.
- Bald, or hair in the colour of the skin? Both look the same to the program.

**3 interview one-liners**

- *Why normalise by eye distance?* It's visible in every front photo, and it removes size and distance.
- *What is a round-trip test?* Turn a measurement into a result, measure the result, and expect the same number.
- *Why `None` and not 0?* 0 is a value ("no hair"). `None` says that nobody knows.

---

**Track:** AI Engineer · **Build a talking 3D avatar**.

## Mental model

A **hairdresser** who gets a photo doesn't count hairs. They look at a few things: where does it start, how wide is it at the sides, how high, which way is it combed? With those few numbers they can cut something very close to it.

## How THREE-DIMENSION does it

```text
backend/app/hair.py               level_window, segment, measure_hair, measure_comb  (NumPy and OpenCV, no model)
frontend/src/avatar/hairStyles.js planPhotoHair, standFor, buildHair
frontend/test/hairvolume.test.js  measures the built hair the way hair.py measures a photo
```

1. **Level the face.** Both eyes on one line, 50 pixels per eye distance.
2. **Two cuts** with GrabCut, a classic method from OpenCV. You tell it "this is surely face, this is surely wall", and it finds the border by colour. A fixed random seed gives the same photo the same answer every time.
3. **Measure:** the hairline at four places, the width beside the forehead, the outline in seven directions, colour, and which way the strands run.
4. **Build:** about 16,000 strands follow those numbers.

## How it got better: four pull requests

| PR | What people saw | The cause | The fix |
|---|---|---|---|
| #12 | Full hair looked flat | The sides stayed at 5 mm, whatever the photo said | Follow the measured width, and allow for the camera |
| #13 | A wig with a sharp edge | Every strand began on one line | The hairline thins out over about a centimetre |
| #16 | A dark wedge on the ear | Short hair also grew on the ear | Leave the ear out |
| #16 | Brown hair too light | It came out 8 to 12 steps of lightness off | Now within 3. Very dark hair is still 7 too light |

The last cell is honest: **the note in the commit says what still isn't right.** The next person starts there.

## Worked example: the camera is close

The photo is taken from about 65 cm. The widest part of the head is about 10 cm behind the eyes. How much smaller does it look?

```python
camera, behind = 0.65, 0.10
print("looks this large:", round(camera / (camera + behind), 3))

eye = 0.065                        # metres between the eyes
hair = (1.32 - 1.10) * eye         # measured half width minus the bare head
print("naive:     ", round(hair * 1000, 1), "mm")
print("corrected: ", round(hair / 0.855 * 1000, 1), "mm")
```

```text
looks this large: 0.867
naive:      14.3 mm
corrected:  16.7 mm
```

The project uses 0.855, checked against its own head. Two millimetres sound like nothing. On every side of the head, they're the difference between "flat" and "that's me".

## Why it works this way: measure the result

It's easy to test that `planPhotoHair` returns the numbers you typed into the test. That doesn't show whether the hair **looks** that wide. So the test in PR #12 goes all the way round:

```text
numbers from a photo  ->  build the hair  ->  look at it from the camera's place
        ^                                                  |
        +--------------  compare  <--  measure like hair.py
```

The test asks for less than 0.07 eye distances of difference at the sides, about 4.5 mm. You can use the same idea for any pair of steps that belong together: write and read, encode and decode, chunk and join.

## Common mistakes

- One row, one measurement. A strand that sticks out decides everything.
- Reading the edge of the photo as the edge of the hair.
- Correcting the camera in one direction only. If you build with it, you have to measure with it too.
- Using real photos in the tests. This project draws its test faces.

## Interview questions

**1. How would you separate hair from the background without training a model?**
With what you already know: the face is in the middle, the wall is at the edge. That starts a colour-based cut like GrabCut. It gets hard with dark hair on a dark wall. Then say so, and don't return a number.

**2. When would you use a trained segmentation model?**
When many photos have busy backgrounds and the classic way fails too often. It costs a download, a licence check and time per photo.

**3. How do you decide between `None` and a default value?**
The measuring part returns `None`. The part that uses it chooses the default. Then you can still see later what was measured.

**4. What does a round-trip test not find?**
A mistake that's in both directions. That's why there's also a fixed point: the bare head has to measure what `hair.py` takes for a head without hair.
