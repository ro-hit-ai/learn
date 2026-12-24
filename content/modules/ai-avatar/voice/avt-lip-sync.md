# Lips on the audio clock

## 5-minute revision card

**Key rules**

- Every frame, ask the **audio** where it is (`audio.currentTime`) and look the mouth up at that time. Nothing is scheduled with `setTimeout` and nothing is counted, so the mouth **cannot drift** from the sound.
- The envelope is sampled every 25 ms; **interpolate** between frame centres for any time.
- **Audio starts late?** The clock stays at 0: mouth shut. **Seeks or restarts?** The time jumps: the lookup follows and beats re-arm. **Stalls?** `playing()` is false: the mouth relaxes shut instead of freezing open.
- `currentTime` counts what was handed to the sound card; it is **heard later**. Take a small delay off (a slider, 20 ms default).
- Gesture **beats** fire once, a little early (the hand needs 0.2 s to get there), and are skipped if already too late.

**3 gotchas**

- Starting a `setInterval` with the envelope when you press play. Any hiccup and the lips are out by the end of the sentence.
- Freezing the last value when the audio stalls: a mouth stuck open looks broken.
- Replaying every missed beat after a tab comes back: the arms flail.

**3 interview one-liners**

- *How do you sync animation to audio?* Use the audio's own clock as the time source every frame.
- *What is output latency?* The time between the audio clock and the sound leaving the speakers; Bluetooth adds a lot.
- *Why interpolate the envelope?* Frames come every 16 ms, the envelope every 25 ms; interpolation gives a smooth mouth.

---

**Track:** AI Engineer · **Build a talking 3D avatar**.

## Mental model

**Karaoke subtitles.** The words light up because the player reads the song's position, not because a stopwatch started when you pressed play. Pause the song, the highlight waits. Skip back, it jumps back with you.

## How THREE-DIMENSION does it

From M3 on (`827131a`, "lip sync from audio clock"), `frontend/src/speech/sync.js` has been pure logic, no DOM: the clock is any object with `time()` and `playing()`. That made it testable in node (`frontend/test/speech.test.js`) and reusable: the conversation, the AI chat and live rooms all use the same lip sync.

```js
// Lip sync and gesture beats driven by the AUDIO clock.
// Every frame we ask the clock "where is the audio now?" and look the mouth up in the envelope at that time. Nothing is
// scheduled with setTimeout, and nothing is counted by us, so the mouth cannot drift away from the sound:
//   * audio starts late      -> the clock stays at 0 / paused: mouth closed, until the audio really plays
//   * audio restarts or seeks -> currentTime jumps back: the lookup follows, beats are re-armed from there
//   * audio stalls (buffering)-> `playing` is false: the mouth relaxes shut instead of freezing open
```

Commits that refined it: `5f4585d` (take the audio output delay off the clock, with a remembered slider), `f678ead` (20 ms default, the value the owner found right), `e47294e` (use the voice's own mouth shapes, so the lips meet for p, b and m).

In a **recording** (later lesson) the same lookup is used frame by frame at known times, so the delay slider plays no part there.

## Interpolating at frame centres

Frame `i` covers `[i * 25 ms, (i + 1) * 25 ms)` and is best placed at its centre, `(i + 0.5) * 25 ms`:

```js
const x = t / frame - 0.5;          // position in "frames", measured between centres
const i = Math.floor(x), f = x - i;
value = env[i] * (1 - f) + env[i + 1] * f;
```

At `t = 0.05` with 25 ms frames: `x = 1.5`, halfway between frame 1 and frame 2.

## Worked example: beats with a lead

A beat at `t = 1.0` with `lead = 0.2` is due at 0.8. Polls come in at whatever times frames are drawn:

| poll(t) | due? | returned |
|---|---|---|
| 0.50 | no | nothing |
| 0.85 | yes, 0.05 late | the beat |
| 0.90 | already handed out | nothing |

If the first poll after a long pause is at 1.5, the beat is 0.7 s late, more than `maxLate = 0.35`: it is skipped. A hand gesture half a second after the word looks wrong; none at all looks fine.

## Common mistakes

- Using `performance.now()` minus a start time. That is a timer, not the audio clock.
- Treating `readyState >= 2` as playing. 2 means it has the current frame only; it may stall at once.
- Forgetting that a clock can go **backwards** (the user pressed replay).
- A delay slider that is not remembered. THREE-DIMENSION keeps it in `localStorage`.

## Interview questions

**1. Why not schedule mouth movements with timers when the audio starts?**
Timers and audio run on different clocks; start-up delay, buffering and seeking make them drift apart. Reading the audio clock each frame keeps them together by construction.

**2. How would you test lip sync without a browser?**
Make the clock an interface, pass a fake clock with set times and states, and check the mouth values; no audio or DOM needed.

**3. What would you do on a Bluetooth headset?**
Increase the delay taken off the clock (`AudioContext.outputLatency` where the browser reports it, or a user slider), so the mouth matches what is heard.

**4. How do you fire events exactly once when frames are irregular?**
Keep an index into a sorted list; on each poll hand out every event whose time has passed, move the index, and reset it when the clock jumps back.
