# A clean microphone in live rooms

## 5-minute revision card

**Key rules**

- Two different jobs: a **gate** shuts while nobody speaks. A **cleaner** turns the background down while someone does.
- Compare with the **room**, not with a fixed number. A quiet bedroom and a train have different zeros.
- Open **quickly**, shut **slowly**. And delay the sound a little, so the first letter isn't cut off.
- Loud isn't the same as speech. Voices have a **pitch**, passing cars don't.
- Everything runs **on the computer**. No sound is sent anywhere for cleaning.

**3 gotchas**

- One limit for opening and shutting. The gate then flutters at every breath.
- Total silence when shut. It sounds as if the line broke, so 2 % is left.
- Heavy work on the page's main thread. One slow moment, and the voice stutters.

**3 interview one-liners**

- *What is hysteresis?* Two limits, a higher one to switch on and a lower one to stay on.
- *What is an AudioWorklet?* A small program that runs on the browser's sound thread, separate from the page.
- *How do you detect a pitch simply?* Compare the sound with itself a moment earlier (autocorrelation).

---

**Track:** AI Engineer · **Build a talking 3D avatar**.

## Mental model

A **doorman**. He knows how loud the street usually is. When someone near the door speaks, he opens at once, and he doesn't slam it at every pause for breath. After he's been fooled by a passing lorry, he listens more carefully for a while.

## How THREE-DIMENSION does it

It took three steps, and each came from something people heard:

| When | What people heard | What was built |
|---|---|---|
| 23 Dec, `37af5a9` | The lips moved with the room's noise | The room is measured, and only speech moves the mouth |
| 24 Dec, PR #39 | Fan and keyboard in the room | The gate, 48 lines |
| 24 Dec, PR #47 | Noise *while* someone speaks, television, cars | The cleaner, a pitch check, and your own voice as the measure |

```text
frontend/public/audio/voice-gate.js   Cleaner, Pitch, VoiceGate (an AudioWorkletProcessor)
frontend/src/sound/microphone.js      the browser's own filters first, then a 100 Hz high-pass, then ours
frontend/test/voicegate.test.js       runs it with made-up sound: fan, words, a click, typing, cars
```

The numbers from the first version, with their reasons:

| Setting | Value | Why |
|---|---|---|
| Opens | 9 dB over the room | clearly louder than the background |
| Stays open | 5 dB over the room | quiet word endings survive |
| Must last | 45 ms | a click is shorter |
| Holds | 450 ms | the gap between two words |
| Delay | 60 ms | it's already open when the word begins |

## Why it works this way: the delay

The gate needs 45 ms to be sure. Without a delay those 45 ms are lost, and "Park" becomes "ark". So the sound waits in a short line. The gate decides on what's coming **in**, and works on what's going **out**.

The price is 60 ms of extra delay in the conversation. That's little enough for talking, and too much for playing music together.

## Worked example: does it have a pitch?

A vowel repeats many times a second. Moved by exactly one repeat, it lies on top of itself. Noise never does:

```js
const rate = 8000, n = 480;                                // 60 ms
const vowel = Array.from({ length: n }, (_, i) => Math.sin(2 * Math.PI * 160 * i / rate));
let seed = 1;
const noise = vowel.map(() => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1);

function alike(x, lag) {
  let both = 0, now = 0, then = 0;
  for (let i = 100; i < n; i++) { both += x[i] * x[i - lag]; now += x[i] ** 2; then += x[i - lag] ** 2; }
  return both / Math.sqrt(now * then);
}
console.log('vowel, one repeat (50):', alike(vowel, 50).toFixed(2));
console.log('vowel, half (25):      ', alike(vowel, 25).toFixed(2));
console.log('noise, 50:             ', alike(noise, 50).toFixed(2));
```

```text
vowel, one repeat (50): 1.00
vowel, half (25):       -1.00
noise, 50:              0.05
```

160 repeats a second at 8,000 samples a second makes 50 samples per repeat. The project's comment says cars reached at most 0.36, and words more than 0.45 about half the time. That's why the gate waits up to 0.7 seconds for the next pitch: an "s" has none.

## What still isn't solved

The project's notes say it openly: a loud television close by, or someone speaking next to you, still gets through. Whispering has no pitch and is cut off after a moment. A headset helps more than any filter.

**Not run:** this lesson's code wasn't tried with a real microphone. The exercises use lists of numbers.

## Common mistakes

- Measuring the background only once at the start. The window opens, the fan stops.
- Taking the quietest single moment as the room's noise. Here it's the **third**-quietest quarter of a second in the last three seconds.
- Forgetting your own loudspeakers. Two windows on one computer play each other's voices, and that makes an echo.
- Testing only with your own voice, at your own desk.

## Interview questions

**1. How would you test an audio filter automatically?**
Make sounds with known content: noise at −55 dB, a tone from second 5 to 5.5. Then check the loudness of each part afterwards. The tests here do exactly that.

**2. Gate or noise reduction?**
A gate is simple and helps between sentences. During speech it lets everything through. For that you need a filter per pitch, and that can make voices sound metallic when it's too strong.

**3. Why not a trained model for this?**
It can be better, above all with other voices. But it's a download, needs more computing time on every device, and is harder to explain. The simple one was built first, and measured.

**4. How do you choose the limits?**
Record or make typical cases, write down what should happen, and move the numbers until all pass. Keep the cases as tests.
