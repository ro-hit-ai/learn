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
