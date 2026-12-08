# MERN Sprint

A personal learning platform for a 30-day MERN sprint: lessons with a live code editor, assignments,
topic assessments with spaced-repetition review, module projects and a 30-day roadmap.
Built from [`SPEC.md`](SPEC.md).

## What's inside

| Part | Tech |
|---|---|
| Client (`client/`) | React 18, Vite, React Router, Tailwind CSS v4, Monaco editor, Sandpack, Web Worker test runner |
| Server (`server/`) | Node 20+, Express 5, Mongoose, zod, JWT in an httpOnly cookie, bcrypt |
| Content (`content/`) | Markdown + JSON, imported with `npm run seed` |
| Tests | Jest + supertest (server), Vitest + React Testing Library (client) |

Practice modes:
- **js-worker**: JS exercises run in a Web Worker with a tiny `expect()` test harness. Tests may be async (`await`, `sleep(ms)`,
  `toReject`). Each test has 1.5s, so a promise that never settles fails; a worker silent for 3s (infinite loop) is killed.
- **sandpack**: React lessons with a live preview, running fully in the browser.
- **local-lab**: Node/Express/Mongo lessons. You do them in VS Code; the app gives you a step checklist and commands.

## Setup

You need Node 20+ and MongoDB (local, or a free Atlas cluster).

```bash
npm install
cp server/.env.example server/.env     # then edit it (see below)
npm run dev                            # API on :5050, app on :5173 (MongoDB must be running on :27017)
```

Open the URL Vite prints (if 5173 is busy it picks the next port), create an account, and that day is Day 1.
The first start imports `/content` automatically; after changing content, run `npm run seed`.
Run only **one** `npm run dev` per project: stop it with Ctrl+C before starting another.

### server/.env

| Variable | Meaning |
|---|---|
| `PORT` | API port (default 5050) |
| `MONGO_URL` | `mongodb://127.0.0.1:27017/mern-sprint` (your local MongoDB), or your Atlas connection string |
| `JWT_SECRET` | long random string: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
| `CLIENT_ORIGIN` | URL of the React app (used for CORS) |
| `NODE_ENV` | `development` or `production` |

### The local database

The app uses the MongoDB already running on port **27017** (on Windows, the "MongoDB" service). `npm run dev`
does not start or restart it. If the app says "The database is not connected", check that the service is running.
Other projects on this computer may share that service.

To give the app its **own** database instead, set `MONGO_URL=mongodb://127.0.0.1:27018/mern-sprint` in
`server/.env`. `npm run dev` then starts `mongod` on that port, keeps its data in `.mongo-data/` (git-ignored) and
restarts it if it exits. The two databases hold separate accounts and progress. Set `MONGOD_PATH` if `mongod`
isn't found automatically.

### Forgot your password?

With the database running (`npm run dev`), open a second terminal in the project folder:

```bash
npm run reset-password
```

It asks for your email and a new password (typed hidden). Your progress is kept.

## Tests

```bash
npm test
```

Server tests start an in-memory MongoDB (`mongodb-memory-server`). The first run downloads a MongoDB binary.
To reuse your installed one instead:

```bash
# Git Bash
MONGOMS_SYSTEM_BINARY="C:/Program Files/MongoDB/Server/8.2/bin/mongod.exe" npm test
```

## Project structure

```
client/src/
  api/client.js        every API call (fetch wrapper + endpoints)
  context/             Auth, Theme and Toast contexts (useReducer)
  hooks/               useApi (loading/error/data), useDebouncedCallback (autosave)
  lib/harness.js       the JS test harness used by the worker
  workers/             the Web Worker that runs JS exercises
  components/          AppShell, Sidebar, CodeEditor, SandpackPlayground, JsRunner, QuestionCard, ...
  pages/               Dashboard, Roadmap, Module, Lesson, Assessment, Results, Review, Project, Notes, Login
server/src/
  app.js               Express app (routes + error handler); index.js starts it
  models/              Mongoose models
  routes/ controllers/ HTTP layer
  services/            the rules: progress status, unlock logic, scoring, dates
  middleware/          auth, zod validation, central error handler
  seed/                imports /content (validates every file first)
content/
  modules/<module>/module.json              module + topics + project brief
  modules/<module>/<topic>/<lesson>.json    lesson (practice, assignment, tags, ...)
  modules/<module>/<topic>/<lesson>.md      lesson theory
  assessments/*.json                        topic assessments and module tests
  plan/30-day-plan.json                     the 30 days
```

## Rules the app enforces

- A lesson is **complete** when the theory is marked read, the practice was run (for local labs: all steps ticked) and the assignment is submitted.
- A **topic assessment** can be taken at any time. Pass mark 70%, and 70% or more marks the topic's lessons complete (testing out).
- Failing an assessment: retake after 1 hour; each weak tag goes into the **review queue** and comes back in 2 days.
- The **module test** unlocks when every topic assessment in the module is passed. Pass mark 75%.
- Assignment solutions and assessment answers are never sent to the browser before you submit.
- Re-running `npm run seed` updates content without touching your progress.

## Adding content

Only 3 sample lessons exist (one per practice mode) plus the React Hooks assessment and the React module test.
Generate the rest **one topic at a time, when you reach it**, by asking Claude Code, for example:

> Read CLAUDE.md. Write the lessons for `javascript/arrays-objects` (map/filter/reduce, destructuring and spread, modules)
> in the same format as `closures`, plus a topic assessment `javascript-arrays-objects.json`, and add the slugs to day 5 of the plan.

Then review the content yourself and run `npm run seed`. If a file is wrong, the seed tells you which field.

## Your own features (build these by hand)

- Week 2: "bookmark lesson"
- Week 3: notes search endpoint + search box on the Notes page
- Week 4: "weak topics" chart on the dashboard

## Deploy (Phase 8)

1. **Atlas**: create a free cluster, a database user, and allow network access. Copy the connection string.
2. **Render** (API): New Web Service from your GitHub repo. Root directory `server`, build `npm install`,
   start `npm start`. Environment: `MONGO_URL`, `JWT_SECRET`, `NODE_ENV=production`, `CLIENT_ORIGIN=https://<your-app>.vercel.app`.
   Then run the seed once from your machine with `MONGO_URL` pointing at Atlas: `npm run seed`.
3. **Vercel** (client): import the repo, root directory `client`, framework Vite.
   Edit `client/vercel.json` and replace `YOUR-RENDER-SERVICE` with your Render URL. The rewrite sends `/api/*`
   to Render, so the browser sees one site and the login cookie works without third-party cookies.
   Leave `VITE_API_URL` empty.
