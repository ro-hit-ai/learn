# File uploads at scale

## 5-minute revision card

**Key rules**

- Never buffer large files in memory.
- Limit size while streaming.
- Generate file names yourself.
- Check content, not only the extension.
- Delete partial files on failure.

**3 gotchas**

- Content-Length can be absent or false.
- User file names can contain path traversal.
- Local disk disappears with a replaced container.

**3 interview one-liners**

- *Scale pattern?* Signed URLs so clients upload straight to object storage.
- *Form encoding for files?* multipart/form-data.
- *Large files?* Multipart or resumable uploads.

---

**Track:** Senior · **Level:** CORE.

## Mental model

A **loading dock**: weigh parcels as they arrive, relabel them yourself, and send oversized ones back before they fill the warehouse.

## Two designs

```text
through API:    client -> API (stream, check) -> storage
direct:         client -> API (ask signed URL) ; client -> storage ; storage -> event -> API verifies
```

## Safe names

```js
const path = require('node:path');
console.log(path.posix.basename('../../etc/passwd'), path.posix.extname('photo.PNG').toLowerCase());   // -> passwd .png
```

Better still, ignore the user's name for storage and keep it only as metadata.

## Magic bytes

```js
const isPng = (b) => b.subarray(0, 4).toString('hex') === '89504e47';
console.log(isPng(Buffer.from('89504e470d0a', 'hex')), isPng(Buffer.from('<html>')));   // -> true false
```

## Multipart in Express

multer parses multipart forms; set its size and count limits.

## Common mistakes

- - Serving uploads from your app's origin without care.
- - Trusting mimetype.
- - No limit on file count.
- - Orphaned temp files.
- - Proxy limits forgotten.

## Interview questions

**1. How handle very large uploads?**
Stream or upload directly to storage with signed, multipart or resumable uploads.

**2. How secure uploads?**
Limit size and type, inspect content, rename, store outside executable paths, scan and authorise downloads.

**3. Why not store files in the database?**
It bloats the database and backups; object storage is cheaper and built for it.

**4. What is a signed URL?**
A time-limited URL granting one operation without sharing credentials.

**5. How verify a direct upload?**
On a storage event or confirmation, check size, type and ownership before using it.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const path = require('node:path');
const root = '/srv/uploads';
const target = path.posix.join(root, '../secrets.txt');
console.log(target, target.startsWith(root + '/'));
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
/srv/secrets.txt false
```

`join` resolves `..`, so the result escapes the folder. Check the resolved path, or never use user input in paths.
