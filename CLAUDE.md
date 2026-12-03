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
