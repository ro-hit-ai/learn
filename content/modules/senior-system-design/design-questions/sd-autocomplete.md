# Design: search autocomplete

## 5-minute revision card

**Key rules**

- Precompute the top results per prefix.
- Keep the serving index in memory.
- Update offline; swap atomically.
- Cache short prefixes at the edge.
- Filter unsafe suggestions.

**3 gotchas**

- Sorting all matches on every keystroke.
- A response for an old prefix overwriting a newer one.
- Suggesting private or offensive queries.

**3 interview one-liners**

- *Trie?* A tree where each path spells a prefix.
- *Why precompute top k?* To answer in constant time per prefix.
- *Debounce?* Wait for a pause before asking.

---

**Track:** Senior · **Level:** CORE. The browser side is a separate lesson in Frontend System Design.

## Mental model

A **pre-printed index card** for every beginning of a word, listing the five most popular endings. Answering means picking up one card.

## Requirements

Return up to 10 suggestions as the user types, very fast; reflect popularity, updated within hours.

## Estimates

```js
const searches = 100_000_000, keystrokes = 6;
console.log(Math.round((searches * keystrokes) / 86400));   // -> 6944
```

About 7,000 requests a second on average, several times that at peak.

## Trie with stored results

```text
root
 `-- c (cat, car, cup)
      |-- a (cat, car)
      |    |-- t (cat)
      |    `-- r (car)
      `-- u (cup)
```

## Architecture

```text
browser -> CDN cache -> suggest service (in-memory index, replicated)
query logs -> stream/batch aggregation -> index builder -> versioned index files -> services load and swap
```

## Sharding

By prefix range, with care for uneven letters; or replicate the whole index if it fits.

## Freshness

Weight recent counts more (decay). A small fast path can inject trending terms.

```js
const score = (old, recent, decay = 0.5) => old * decay + recent;
console.log(score(100, 10), score(0, 80));   // -> 60 80
```

## Common mistakes

- - Querying the main database with a leading-wildcard search.
- - Rebuilding in place while serving.
- - No minimum frequency, exposing rare personal queries.
- - Ignoring non-English input.
- - No client-side cancellation.

## Interview questions

**1. What data structure?**
A trie or sorted prefix table with the top results stored per node or prefix.

**2. How update it?**
Aggregate logs, build a new version offline and swap atomically.

**3. How reduce load?**
Client debounce, caching of popular prefixes at browser and edge.

**4. How handle typos?**
Fuzzy matching with edit distance limits or n-grams, as a fallback.

**5. How personalise?**
Merge a small per-user history with global results on the client or edge.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const words = ['car', 'cart', 'cat', 'dog'];
console.log(words.filter((w) => w.startsWith('ca')).length);
console.log(words.filter((w) => w.startsWith('')).length);
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
3
4
```

Every string starts with the empty string, so decide what an empty box should show.
