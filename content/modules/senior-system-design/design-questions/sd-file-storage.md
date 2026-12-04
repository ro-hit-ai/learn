# Design: file storage and sync

## 5-minute revision card

**Key rules**

- Split files into chunks addressed by content hash.
- Upload only missing chunks.
- Commit metadata after chunks exist.
- Version files; never overwrite silently.
- Clients sync from a change journal cursor.

**3 gotchas**

- Re-uploading a whole file for a one-byte change.
- Two offline edits where one disappears.
- Deleting chunks still referenced elsewhere.

**3 interview one-liners**

- *Content addressing?* The hash of the data is its name.
- *Resumable upload?* Retry only unfinished parts.
- *Conflict copy?* Keeping both versions for the user to decide.

---

**Track:** Senior · **Level:** CORE.

## Mental model

A **library of reusable pages**: a document is a list of page fingerprints. Changing one page adds one page and a new list.

## Requirements

Upload, download, sync across devices, share, version history, resumable transfers.

## Estimates

```js
const users = 10_000_000, gb = 5;
console.log((users * gb) / 1e6);   // -> 50
console.log(Math.ceil((1000 * 1e6) / (4 * 1e6)));   // -> 250
```

50 PB logical storage; a 1 GB file in 4 MB chunks is 250 chunks.

## Architecture

```text
client: watch folder -> chunk -> hash
   |  "which of these hashes do you lack?"
   v
metadata service (files, versions, chunk lists, change journal)
   |  presigned URLs
   v
block storage (object store, key = hash)

other devices <- notification <- journal; then fetch changes since cursor
```

## Sync

Each device remembers a cursor into the journal. A push or long poll says "something changed"; the device pulls entries after its cursor.

## Conflicts

A commit includes the parent version. If the server's latest differs, save as a conflicted copy.

## Deletion

Reference counting or periodic mark-and-sweep for unreferenced chunks, with a grace period.

## Common mistakes

- - File bytes passing through the metadata service.
- - No parent version check.
- - Cross-user dedupe leaking whether a file exists.
- - Immediate hard deletes.
- - No integrity check on download.

## Interview questions

**1. How do you upload large files reliably?**
Chunk them, upload in parallel with retries, verify hashes and commit the manifest at the end.

**2. How does sync know what changed?**
A per-account journal with a monotonically increasing cursor.

**3. Fixed or content-defined chunking?**
Content-defined boundaries survive insertions, so more chunks are reused, at more CPU cost.

**4. How resolve concurrent edits?**
Detect with parent versions and keep both.

**5. What is the privacy risk of global dedupe?**
A client can learn whether someone already stored a particular file.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const chunk = (s, n) => s.match(new RegExp(`.{1,${n}}`, 'g'));
const a = chunk('abcdefgh', 4), b = chunk('Xabcdefgh', 4);
console.log(b.filter((c) => a.includes(c)).length);
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
0
```

Inserting one character shifts every fixed-size boundary, so no chunk is reused. Content-defined chunking addresses this.
