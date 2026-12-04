# Build: file uploader

## 5-minute revision card

**Key rules**

- Validate size and type early, and again on the server.
- Each file has its own state.
- Offer cancel and retry.
- Update state functionally from progress callbacks.
- Revoke object URLs.

**3 gotchas**

- The file type reported by the browser can be faked.
- fetch gives no upload progress in most browsers: XMLHttpRequest does.
- Choosing the same file again fires no change unless the input is reset.

**3 interview one-liners**

- *Real security check?* The server inspects content and limits size.
- *Cancel how?* AbortController signal.
- *Large files?* Chunked or direct-to-storage uploads.

---

**Track:** Senior · **Level:** BUILD. The uploader function is injected, so no server is needed.

## Mental model

A **courier desk**: each parcel is checked, tracked, can be recalled, and can be sent again.

## State per file

```text
queued -> uploading(progress) -> done
                  |-> error    -> retry
                  |-> cancelled (removed)
```

## Validation

```js
const check = (f) => (f.size > 1000 ? 'Too large' : !f.type.startsWith('image/') ? 'Images only' : null);
console.log(check({ size: 10, type: 'image/png' }), check({ size: 2000, type: 'image/png' }), check({ size: 1, type: 'text/plain' }));   // -> null Too large Images only
```

## Common mistakes

- - One progress value for all files.
- - Trusting the extension.
- - No cancel.
- - Memory kept by preview URLs.
- - Unlimited parallel uploads.

## Interview questions

**1. How do you show upload progress?**
Use progress events from XMLHttpRequest or chunked requests and store progress per file.

**2. How upload large files?**
Split into chunks, upload with retries and resume, often directly to object storage with signed URLs.

**3. How validate safely?**
Client checks for feedback; server limits size, checks content and stores outside executable paths.

**4. How cancel?**
Abort the request through a signal.

**5. How limit concurrency?**
A queue that starts a fixed number at a time.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const items = [{ id: 1, p: 0 }, { id: 2, p: 0 }];
const update = (list, id, p) => list.map((x) => (x.id === id ? { ...x, p } : x));
const next = update(items, 2, 50);
console.log(next[0] === items[0], next[1] === items[1], items[1].p);
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
true false 0
```

Only the changed item is replaced and the original list is untouched.
