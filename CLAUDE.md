# MERN Sprint: instructions for Claude Code

Read `SPEC.md` first. It is the project brief and the 30-day learning plan.

## The most important rule: this is a learning project
- The learner types their own exercises, assignments and the three "your own features"
  (Week 2 bookmarks, Week 3 notes search, Week 4 weak-topics chart). Do NOT write them.
  Explain, give hints, review their code, point at bugs. Only give a full solution if they ask for it explicitly.
- When you change platform code, explain what you changed in plain English, file by file.
- When asked "explain every line", do exactly that, assuming a beginner.

## Working rules
- Ask before adding any new dependency (npm package). Say why it's needed and what the alternative is.
- Run the tests before saying something is done: `npm test` (server + client). Report failures honestly.
- Keep changes small and focused. Don't refactor unrelated code.

## Conventions
- JavaScript (ES modules) everywhere, no TypeScript. React function components and hooks only.
- State: React Context + `useReducer` for app-wide state, `useState` for local state. No Redux.
- Styling: Tailwind utility classes. Shared classes (`card`, `btn-primary`, `input`, ...) live in `client/src/index.css`.
- API calls only through `client/src/api/client.js` (`endpoints.*`). Data loading with the `useApi` hook.
- Every page handles loading, error and empty states.
- Server: routes -> controllers -> services -> models. Validate every request body with zod (`validateBody`).
  Throw `AppError` for expected errors; never send a response shape other than `{ error: { code, message } }` for errors.
- Never return assessment answers or explanations before an attempt is submitted.
- Content lives in `/content` as JSON + Markdown and is imported with `npm run seed` (safe to re-run; it upserts by slug).

## Commands
- `npm run dev`: API on :5050 and the React app on :5173 (or the next free port)
- `npm run seed`: import `/content` into MongoDB
- `npm test`: Jest + supertest (server), Vitest + RTL (client)

## Writing lesson content
One topic at a time. Each lesson = `content/modules/<module>/<topic>/<slug>.json` + `<slug>.md` (theory).
Follow the existing lessons exactly (`closures` = js-worker, `use-state` = sandpack, `express-routing` = local-lab).
The seed validates every file (see `server/src/seed/contentSchemas.js`) and prints which field is wrong.
Lesson slugs must be unique across all modules. Add the slug to the right day in `content/plan/30-day-plan.json`.

## Project state (24 Dec 2026)
- Course: "AI Engineer Sprint", an 84-day plan plus optional Days 85-120. See `content/reference/ai-coverage-map.md`
  and `content/plan/ai-plan.json`.
- Work on `ai-engineer-sprint`. `wip/avatar-face` (`561e962`) holds parked avatar work: leave it
  alone, don't merge it. Don't touch `main`, `step3-wip`, `wip/avatar-face-old` or the stash.
  These are not on GitHub or in the Linux clone. `01da60b` copied the talking avatar from
  `wip/avatar-face` without merging.
- Remote: `origin` = github.com/ro-hit-ai/learn, with only `ai-engineer-sprint`. Pull before
  work and push after each commit without asking (Rohith, 24 Dec 2026). Never force-push; merging
  pull requests into `main` stays with Rohith.

### Done: Days 1-120, everything planned
- A `48b7a07`, B `cecc2a3`, C `d53f876`, D `7d47a52`, E `e5e7ea4`, F `9a91225` (Days 1-66)
- G `f7c2cd0` (Days 73-78)
- P4 `b7e37cf`; P1, P2, P3, P5 and Module I (interview prep) `5e69b7b`
- Plan, sidebar and dashboard `189cd61`; Day 65 Docker note `f1c58af`
- Deeper content: Python "why" sections and harder exercises `f92681c`, judgement questions in
  the module tests `a9d91eb`, invented production cases `43a42a3`
- Module J, `ai-advanced` (optional, Days 85-91). Days 1-84 keep their numbers.
- P6 "research desk", `ai-projects/research` (optional, Days 92-94). Reuses P4's `llm.py`,
  `tooling.py`, `agent.py` and `tracing.py`; keep them compatible.
- "Getting the job", `ai-interview/career` (optional, Days 95-97)
- Module K, `ai-work` (optional, Days 98-103): coding agents, jobs and pipelines, cloud. Cloud facts
  date from 24 Dec 2026; check the official docs before changing them.
- Module L, `ai-avatar` (optional, Days 104-114): how THREE-DIMENSION was built. Written in a cloud
  session, merged from GitHub (PR #1) on 24 Dec 2026, where it was called Module J, Days 85-95.
  Topic `polish` (Days 115-120) added after it. Day 120 is the limit (`MAX_PLAN_DAYS`).

### Standards for every module
- Outline first, then lessons. Include topic tests and a module test.
- Run all code with the fake model, so it costs nothing. Real models are optional, with the
  learner's key in the git-ignored `.env`. Mark anything not run.
- Ask before installing any package, and give its size. Check free disk space before and after
  (C: on Windows).
- Load new lessons into the app's database and check them.
- One commit per module, then push.

### Known issue
- On Windows, `npm test` sometimes crashes at startup (Node 0xC0000409). Rerun it.
