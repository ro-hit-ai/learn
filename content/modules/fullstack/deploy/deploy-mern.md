# Deploying: Atlas, Render and Vercel

Deploying puts your app on computers that are always on, with their own settings.

## Mental model

Development is your **home kitchen**; production is the **restaurant**. Same recipes, but different addresses, keys and rules. Those differences live in environment variables, never in the code.

## The parts

| Part | Service |
|---|---|
| Database | MongoDB Atlas |
| API | Render |
| Client | Vercel |

## Checklist

1. **Atlas:** cluster, database user, network access, connection string.
2. **API:** listen on `process.env.PORT`; set `MONGO_URL`, `JWT_SECRET`, `NODE_ENV=production`, `CLIENT_ORIGIN`.
3. **Client:** build command `npm run build`, output `dist`.
4. **Routing:** rewrite `/api/*` to the API, and everything else to `index.html`.
5. **Cookies:** `secure` in production; cross-site needs `sameSite: 'none'` (or use the rewrite so it is one origin).

## One server: Express serves the React build

Instead of Vercel plus Render, you can run one Node service that serves both the API and the built React app. Then there is one origin, so no CORS and no cross-site cookies. Build the client (`npm run build` makes `client/dist`), then:

```js
// server/src/app.js
import path from 'node:path';
import compression from 'compression';

const dist = path.join(import.meta.dirname, '../../client/dist');

app.use(compression());                      // gzip or brotli for responses over about 1 KB
app.use(express.json());
app.use('/api', apiRouter);
app.use('/api', (req, res) => res.status(404).json({ error: { message: 'No such API route' } }));
app.use(express.static(dist, { maxAge: '1y', index: false }));               // real files: JS, CSS, images
app.get('/{*splat}', (req, res) => res.sendFile(path.join(dist, 'index.html')));  // every other path
```

The order matters:

1. **API first, with its own 404**, so a typo in `/api/...` returns JSON instead of the React page.
2. **`express.static`** sends files that exist in `dist`. Vite puts a hash in file names (`index-4f3a1c.js`), so caching them for a year is safe: a new build has new names. `index: false` stops it serving `index.html` with that long cache, because `index.html` changes on every deploy.
3. **The catch-all** sends `index.html` for any other path, so refreshing `/notes/42` loads the app and React Router shows the right page. `/{*splat}` is Express 5 syntax; Express 4 used `*`.

**compression** shrinks text responses (HTML, JS, CSS, JSON) before sending them, which makes the first load much faster on slow connections. It skips responses smaller than about 1 KB, where it isn't worth it. If a CDN or your host already compresses (Vercel and Cloudflare do), you don't need it.

Tested with a fake `dist`: `/api/health` gives JSON, `/api/nope` gives a 404 JSON, `/notes/42` and `/` give `index.html`, and `/assets/app.js` comes back with `Cache-Control: public, max-age=31536000` and `Content-Encoding: gzip` (or `br` when the client asks for brotli).

## Debugging

Read the **logs** first. Typical causes: missing variable, wrong start command, database network rules, CORS origin, deep-link 404.

## Health check

A `/api/health` route shows whether the API and database are up.

This app's README has the exact steps for deploying it.

## Common mistakes

- Hard-coded localhost URLs.
- Committing production secrets.
- Hard-coding the port.
- Forgetting database network access.
- Expecting free instances never to sleep.

## Interview questions

**1. What differs between development and production?**
Configuration, secrets, optimised builds, logging and error detail.

**2. Why listen on process.env.PORT?**
The host decides which port to use.

**3. What does a rewrite rule do for a single-page app?**
Serves index.html for unknown paths so client routing works.

**4. Where do production secrets live?**
In the host's environment settings.

**5. First step when a deploy fails?**
Read the build and runtime logs.

## Key points

- Config through env variables.
- Use the host's port.
- Rewrites for API and SPA.
- Logs first.
