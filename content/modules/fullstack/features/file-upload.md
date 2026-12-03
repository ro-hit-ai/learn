# File uploads

Files can't travel as ordinary JSON. They use `multipart/form-data`.

## Mental model

Accepting uploads is receiving **parcels from strangers**. Limit the size, check what is inside, give it your own label, and store it where it can't run.

## Client

```js
const form = new FormData();
form.append('avatar', input.files[0]);
await fetch('/api/avatar', { method: 'POST', body: form, credentials: 'include' });
```

Don't set `Content-Type` yourself: the browser adds the boundary.

## Server

```js
import multer from 'multer';

const upload = multer({
  dest: 'uploads/',
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (req, file, cb) => cb(null, ['image/png', 'image/jpeg'].includes(file.mimetype)),
});

app.post('/api/avatar', requireAuth, upload.single('avatar'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'A PNG or JPEG under 2 MB is required' });
  res.status(201).json({ file: req.file.filename });
});
```

## Safety

The reported type and name can be faked. Generate your own file names, never execute uploads, and check content for sensitive apps.

## Storage

Hosts such as Render have **temporary** disks. Use object storage (S3, Cloudinary) and save the URL in the database.

## Common mistakes

- Setting the Content-Type header manually.
- No size limit.
- Using the original file name on disk.
- Storing large files inside documents.
- Expecting local uploads to survive a redeploy.

## Interview questions

**1. Which encoding do file uploads use?**
multipart/form-data.

**2. What does multer do?**
Parses multipart requests and makes files available on the request.

**3. Why not trust the file's MIME type?**
The client sets it and can lie.

**4. Where store uploads in production?**
In object storage, with references in the database.

**5. Why limit size?**
To prevent resource exhaustion.

## Key points

- FormData on the client.
- multer with limits and a filter.
- Own file names.
- Durable storage in production.
