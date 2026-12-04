# Design: news feed

## 5-minute revision card

**Key rules**

- Precompute feeds for ordinary authors.
- Pull posts of very popular authors at read time.
- Page with cursors.
- Store ids in feeds, hydrate on read.
- Eventual consistency is acceptable here.

**3 gotchas**

- Fan-out for an account with millions of followers.
- Offset paging over a changing feed.
- Showing deleted or blocked content from a stale feed.

**3 interview one-liners**

- *Fan-out on write?* Push each post into followers' feeds when it is created.
- *Fan-out on read?* Gather followees' posts when the feed is opened.
- *Hybrid?* Push for most, pull for the very popular.

---

**Track:** Senior · **Level:** CORE.

## Mental model

**Delivering newspapers** to every door in advance is quick to read but expensive for a paper with millions of subscribers; for that one, readers pick it up at the kiosk.

## Requirements

Post, follow, view home feed newest or ranked first; feed loads fast; a few seconds of delay is fine.

## Estimates

```js
const users = 50_000_000, posts = users * 0.5, followers = 200;
console.log(Math.round(posts / 86400));   // -> 289
console.log(Math.round((posts * followers) / 86400));   // -> 57870
console.log(Math.round((users * 5) / 86400));   // -> 2894
```

About 290 posts a second become 58,000 feed insertions a second; reads are about 2,900 a second.

## Architecture

```text
post -> post service -> post store
                    -> queue -> fan-out workers -> feed cache (ids per user)
read feed -> feed service -> feed cache + popular authors' recent posts
                          -> merge, filter, rank -> hydrate from post store
```

## Data

```text
Post {id (time ordered), authorId, text, mediaRef}
Follow {followerId, followeeId}   indexed both ways
Feed:{userId} -> newest N post ids
```

## Paging

Cursor = id of the last item shown. New posts arriving do not shift the next page.

## Filtering

Apply deletions, blocks and privacy at read time so stale feed entries never show.

## Common mistakes

- - Storing whole posts in every feed.
- - Unlimited feed length.
- - No backfill when following someone.
- - Ranking so heavy it breaks latency.
- - Ignoring inactive users in fan-out.

## Interview questions

**1. Push or pull?**
Hybrid: push gives fast reads for most authors; pull avoids enormous write amplification for very popular ones.

**2. How do you handle a new follow?**
Backfill a few recent posts into the follower's feed.

**3. How paginate?**
By a cursor on a time-ordered id or rank snapshot.

**4. How handle deletes?**
Filter during hydration and clean feeds lazily.

**5. Inactive users?**
Do not fan out to them; build on demand when they return.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const feed = [9, 7, 5];
const celebrity = [8, 6];
console.log([...feed, ...celebrity].sort((a, b) => b - a).slice(0, 3).join());
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
9,8,7
```

The read path merges precomputed and pulled posts, then takes the newest page.
