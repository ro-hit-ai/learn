# Docker

## 5-minute revision card

**Key rules**

- Copy package files and install before the rest.
- Use multi-stage builds.
- Run as a non-root user.
- Start node directly with the exec form.
- Keep secrets out of the image.

**3 gotchas**

- Copying everything first breaks the dependency cache.
- Without .dockerignore, node_modules and .env get copied in.
- npm start as the main process may not pass signals on.

**3 interview one-liners**

- *Image vs container?* A packaged template versus a running instance.
- *Why exec form?* The process receives signals directly.
- *npm ci?* A clean, lockfile-exact install.

---

**Track:** Senior · **Level:** CORE. Docker is not installed on the author's machine, so **no image was built**. The lab tests check the text of your files.

## Mental model

A **shipping container**: the same sealed box runs on any dock, and you pack the heavy unchanging things first so you need not repack them.

## Layers

```text
FROM base
COPY package*.json      <- changes rarely
RUN npm ci              <- cached until above changes
COPY . .                <- changes often
```

## A two-stage file

```dockerfile
FROM node:24-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY --from=deps /app/node_modules ./node_modules
COPY . .
USER node
EXPOSE 3000
CMD ["node", "src/index.js"]
```

## Run

```text
docker build -t api .
docker run -p 3000:3000 --env-file .env api
```

## Common mistakes

- - Secrets with ENV or COPY.
- - latest tags.
- - Running as root.
- - Dev dependencies in production.
- - No health check or graceful shutdown.

## Interview questions

**1. Why multi-stage builds?**
Build tools stay out of the final image, making it smaller and safer.

**2. How does layer caching work?**
A layer is reused until its instruction or inputs change, invalidating those after it.

**3. What goes in .dockerignore?**
node_modules, environment files, git data and logs.

**4. How pass configuration?**
Environment variables or secrets at run time.

**5. What happens on docker stop?**
SIGTERM, then SIGKILL after a grace period.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const steps = ['FROM', 'COPY package', 'RUN npm ci', 'COPY src'];
const rebuilt = (changed) => steps.slice(steps.indexOf(changed)).length;
console.log(rebuilt('COPY src'), rebuilt('COPY package'));
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
1 3
```

A change rebuilds that layer and every layer after it.
