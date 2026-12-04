# Design: video streaming

## 5-minute revision card

**Key rules**

- Process uploads asynchronously.
- Produce several renditions, split into segments.
- The player picks quality by measured bandwidth.
- Serve segments from a CDN.
- Keep the original.

**3 gotchas**

- Transcoding inside the upload request.
- One giant file per quality with no segments.
- Switching quality so often it annoys.

**3 interview one-liners**

- *Manifest?* A list of renditions and segment addresses.
- *Adaptive bitrate?* Choosing quality per segment.
- *Why segments?* Quick start, seeking, caching and parallel processing.

---

**Track:** Senior · **Level:** CORE.

## Mental model

A book printed in **large, medium and small editions**, each cut into chapters. A reader on a slow connection takes the small edition's next chapter and switches up later.

## Requirements

Upload, process, watch with quick start on varied networks, count views.

## Estimates

```js
const viewers = 100_000, mbps = 4;
console.log((viewers * mbps) / 1000);   // -> 400
console.log((mbps * 3600) / 8 / 1000);   // -> 1.8
```

100,000 simultaneous viewers at 4 Mbit/s need about 400 Gbit/s; an hour at that rate is 1.8 GB.

## Pipeline

```text
upload (resumable) -> original storage -> queue
   -> split -> parallel transcode workers (240p ... 1080p)
   -> segments + manifest -> object storage -> CDN
```

## Playback

```text
player -> manifest -> segment 1 (low) -> measure -> segment 2 (higher) ...
```

## Metadata and views

Video records in a database; view events through a queue into aggregates. Exact counts can lag.

## Cost

Popular titles stay at the edge; rarely watched renditions can be produced on demand or moved to colder storage.

## Common mistakes

- - Serving video from application servers.
- - No retry per segment job.
- - Making videos public before processing and checks finish.
- - Counting a view on page load.
- - Ignoring storage cost of renditions.

## Interview questions

**1. How does adaptive streaming work?**
The video is encoded at several bitrates in aligned segments; the player chooses each segment from the manifest based on bandwidth and buffer.

**2. How speed up transcoding?**
Split into segments and process them in parallel, then assemble.

**3. Why a CDN?**
Bandwidth and latency: segments are static and highly cacheable.

**4. How handle failures in the pipeline?**
Idempotent segment jobs with retries and a status per video.

**5. How protect paid content?**
Authorisation, expiring URLs and, where required, DRM.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const ladder = [0.4, 1, 2.5, 5];
const pick = (bw) => ladder.filter((r) => r <= bw * 0.8).at(-1) ?? ladder[0];
console.log(pick(3), pick(10), pick(0.1));
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
1 5 0.4
```

The player keeps a safety margin: 80% of 3 is 2.4, just below the 2.5 rendition.
