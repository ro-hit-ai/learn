# Frontend design: video player

## 5-minute revision card

**Key rules**

- The media element is the source of truth.
- Model states explicitly.
- Autoplay needs muted in most browsers.
- Provide captions.
- All controls work by keyboard.

**3 gotchas**

- Assuming play() always succeeds.
- Updating React state on every time tick for the whole tree.
- Custom controls that screen readers cannot name.

**3 interview one-liners**

- *play() returns?* A promise that can be rejected.
- *Buffering?* The waiting event until playing resumes.
- *Resume position?* Save periodically and on page hide.

---

**Track:** Senior · **Level:** CORE.

## Mental model

A **remote control and a screen**: the buttons only send requests; what the screen is really doing comes back as events.

## Architecture

```text
Player
 |-- <video> --events--> player store (state, time, duration, quality)
 |-- Controls (play, seek, volume, captions, quality, fullscreen)
 |-- streaming engine (segments, adaptive choice)
```

## States

```text
idle -> loading -> paused <-> playing
                      \        |
                       \-> buffering -> playing
                     error     ended
```

```js
const table = { paused: { play: 'playing' }, playing: { pause: 'paused', waiting: 'buffering', ended: 'ended' }, buffering: { playing: 'playing', pause: 'paused' } };
const next = (s, e) => table[s]?.[e] ?? s;
console.log(next('playing', 'waiting'), next('ended', 'pause'));   // -> buffering ended
```

## Time display

```js
const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
console.log(clock(5), clock(754.9));   // -> 0:05 12:34
```

## Performance

Update the progress bar without re-rendering everything; preload metadata only until the user shows intent.

## Common mistakes

- - Boolean flags that contradict each other.
- - No handling of autoplay rejection.
- - Seek bar without keyboard steps.
- - No error recovery.
- - Ignoring reduced data preferences.

## Interview questions

**1. How manage player state?**
A small state machine driven by media events, with user actions as requests.

**2. Why might autoplay fail?**
Browser policies block unmuted autoplay without interaction; handle the rejected promise.

**3. How does adaptive streaming appear in the browser?**
A library feeds segments through Media Source Extensions, or the platform plays HLS natively.

**4. What accessibility features matter?**
Captions, labelled controls, keyboard shortcuts that do not trap, visible focus and no unexpected sound.

**5. What metrics would you collect?**
Time to first frame, rebuffering ratio, errors and average quality.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const buffered = [[0, 10], [20, 35]];
const ahead = (t) => { const r = buffered.find(([a, b]) => t >= a && t <= b); return r ? r[1] - t : 0; };
console.log(ahead(5), ahead(15), ahead(30));
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
5 0 5
```

Only the range containing the current time counts; at 15 seconds nothing is buffered.
