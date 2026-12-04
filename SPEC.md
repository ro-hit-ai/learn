# MERN Sprint: Build Spec and 30-Day Plan

Give this whole file to Claude Code as the project brief. Save it in the project root as `SPEC.md` and tell Claude Code to read it first.

---

## 0. Ground rules (read before anything else)

1. One month makes you a **solid junior MERN developer who can build and deploy a full-stack app**. It does not make you "the best". The aim is real understanding plus 4 projects you can explain line by line.
2. **Do not spend the month building the platform.** Claude Code builds the MVP in about one day (Phases 1-4). You start learning on Day 2. After that you add one feature per week **by hand**, so the app is also your practice project.
3. **You type the code yourself.** Claude explains and reviews. Claude does not write your exercises. If you copy and paste everything, you will be able to run the app but not explain it.
4. Daily time budget: 6 to 8 hours (2 theory, 4 hands-on, 30 min review/explain-back).

---

## 1. Product summary

**Name:** MERN Sprint
**Users:** one learner (you) first. Auth is added later so it can be shared.
**Core loop:** Read lesson, then try code in the live editor, then submit the lesson assignment. After 3 to 4 lessons in a topic, take the topic assessment. After all topics, take the module test and build the module project.

### Content hierarchy

```
Module (e.g. React)
  Topic (e.g. Hooks)
    Lesson (e.g. useState)       <- theory + examples + practice + assignment
    Lesson (e.g. useEffect)
    Lesson (e.g. useRef)
    Topic Assessment             <- open at any time; 70% or more completes the topic
  Module Test                    <- unlocks after all topic assessments are passed
  Module Project                 <- milestone checklist
```

### Unlock and mastery rules

- A lesson is **Complete** when: theory read, practice run at least once, assignment submitted.
- A Topic Assessment can be taken at any time. A score of 70% or more marks the topic's lessons Complete ("test out").
- Pass mark is 70%. If you fail, the result page lists the weak tags and links to the lessons to re-read. Retake is allowed after 1 hour.
- Failed tags go into the **Review Queue** and are re-quizzed 2 days later (simple spaced repetition).
- The Module Test needs all topic assessments passed. The pass mark is 75%.

---

## 2. Tech stack

| Layer | Choice | Why |
|---|---|---|
| Frontend | React 18 + Vite, React Router, Tailwind CSS | Fast, standard, and the same tools you are learning |
| State | React Context + `useReducer` (no Redux) | Keeps it simple, and it is a lesson topic |
| Code editor | `@monaco-editor/react` | VS Code editor in the browser |
| React live preview | `@codesandbox/sandpack-react` | Runs React in the browser, needs no server |
| JS exercises | Web Worker plus a small assert harness | Runs and tests plain JS functions safely in the browser |
| Backend | Node 20 + Express | |
| Database | MongoDB (Atlas free tier) + Mongoose | |
| Auth | JWT in httpOnly cookie, bcrypt | Phase 7 |
| Content | Markdown + JSON files in `/content`, imported by a seed script | Easy to edit, easy to have Claude generate |
| Tests | Vitest + React Testing Library (frontend), Jest + supertest (backend) | |
| Deploy | Vercel (frontend), Render (backend), Atlas (db) | All have free tiers |

### Important design decision: no server-side code execution in v1

Running arbitrary user Node code on a server is a security risk (it needs sandboxing with Docker or similar). So:
- **React and JavaScript lessons:** run live in the editor (Sandpack and Web Worker).
- **Node, Express and MongoDB lessons:** shown as a **"Local Lab"**. The lesson gives step-by-step instructions, and you do the work in VS Code on your machine. The app shows a checklist plus the exact commands to verify your work (for example `npm test` or a `curl` command). You tick the steps and paste the output as your submission.

---

## 3. Data model (Mongoose)

```
User            { name, email, passwordHash, createdAt }

Module          { slug, title, order, summary, estimatedHours, projectBrief }

Topic           { moduleId, slug, title, order, summary }

Lesson          { moduleId, topicId, slug, order, title, estMinutes,
                  objectives: [String],
                  theoryMd: String,
                  examples: [{ title, language, code, explanation }],
                  practice: { mode: 'sandpack'|'js-worker'|'local-lab',
                              prompt, starterFiles: {path: code}, tests: [..], steps: [..] },
                  assignment: { type: 'code'|'written'|'mcq',
                                question, rubric, hints: [String], solutionMd },
                  tags: [String], resources: [{ title, url }] }

Assessment      { scope: 'topic'|'module', refId, passMark, timeLimitMin,
                  questions: [{ type: 'mcq'|'multi'|'predict-output'|'short',
                                prompt, code?, options?, answer, explanation, tag }] }

Progress        { userId, lessonId, status: 'not_started'|'in_progress'|'complete',
                  theoryRead, practiceRun, assignmentSubmitted,
                  savedCode: {path: code}, notes, startedAt, completedAt }

Submission      { userId, lessonId, code, testResults, passed, answerText, createdAt }

Attempt         { userId, assessmentId, answers, score, passed, weakTags: [String], takenAt }

ReviewItem      { userId, tag, lessonIds: [..], dueAt, lastResult }

DayPlan         { day (1-30), title, goals: [String], lessonSlugs: [String],
                  practiceTasks: [String], checklist: [String] }

Streak/Stats    derived from Progress and Attempt (no separate collection)
```

Indexes: `Progress(userId, lessonId)` unique, `Attempt(userId, assessmentId)`, `ReviewItem(userId, dueAt)`.

---

## 4. API (REST, JSON)

```
POST   /api/auth/register          POST /api/auth/login        POST /api/auth/logout     GET /api/auth/me

GET    /api/modules                          list with completion %
GET    /api/modules/:slug                    topics and lessons with status
GET    /api/lessons/:slug                    full lesson + my progress + my saved code
PATCH  /api/lessons/:slug/progress           { theoryRead?, practiceRun?, savedCode?, notes? }
POST   /api/lessons/:slug/submit             { code? answerText? testResults? }

GET    /api/assessments/:id                  questions WITHOUT answers
POST   /api/assessments/:id/attempt          { answers } -> score, weakTags, explanations
GET    /api/assessments/:id/attempts         history

GET    /api/plan                             30-day plan + today's day
GET    /api/review                           due review items
GET    /api/stats                            streak, hours, completion per module
```

Rules: validate all input (zod or express-validator), central error handler, consistent `{ error: { code, message } }` shape, never return assessment answers before an attempt is submitted.

---

## 5. Frontend pages and components

### Pages

1. **Dashboard:** "Today's plan" (Day N goals and lessons), streak, per-module progress rings, review queue count.
2. **Roadmap:** 30-day calendar grid. Each day shows status (done, today, upcoming).
3. **Module page:** topics as accordions, lesson list with status icons, topic-assessment locked/unlocked, project card.
4. **Lesson page** (the main screen), 3-panel layout:
   - Left: tabs for **Theory | Examples | Resources**
   - Right top: **Monaco editor** with file tabs (for React lessons, Sandpack with editor + live preview)
   - Right bottom: **Console / Test results / Preview**
   - Footer bar: Mark theory read, Run, Reset code, Show hint, Next lesson
   - Autosaves code every few seconds.
5. **Assignment panel/page:** question, answer editor (code or text), submit, shows test results, then reveals the model solution after submitting.
6. **Assessment runner:** one question at a time, optional timer, progress bar, review-before-submit screen.
7. **Results page:** score, per-question explanation, weak tags, "re-read these lessons" links.
8. **Review queue:** short quizzes on weak tags that are due.
9. **Project page:** milestones checklist, repo link field, "what I learned" notes.
10. **Notes:** all lesson notes, searchable.

### Shared components

`AppShell`, `Sidebar`, `ProgressRing`, `LessonCard`, `StatusBadge`, `MarkdownView` (with syntax highlighting), `CodeEditor` (Monaco wrapper), `SandpackPlayground`, `JsRunner` (worker + console), `TestResults`, `QuestionCard`, `QuizTimer`, `LockedOverlay`, `Toast`, `EmptyState`.

### UX requirements

Dark and light mode, keyboard shortcut Ctrl+Enter to run, mobile-friendly reading view, loading and error states on every page.

---

## 6. Folder structure

```
mern-sprint/
  SPEC.md
  CLAUDE.md
  client/        (Vite React app)
    src/ pages/ components/ hooks/ context/ api/ lib/
  server/
    src/ models/ routes/ controllers/ middleware/ services/ seed/
    tests/
  content/
    modules/react/hooks/use-state.json
    modules/react/hooks/use-state.md
    plan/30-day-plan.json
    assessments/react-hooks.json
```

Add a `CLAUDE.md` with: coding conventions, "ask before adding dependencies", "run tests before saying done", "explain what you changed in plain English".

---

## 7. Build phases for Claude Code (do them one at a time)

After each phase: run it, click through it, commit to git, then move on. Ask Claude Code to explain each phase's code to you in plain English before moving on.

**Phase 1: Skeleton (about 1 hour).** Monorepo, Vite client, Express server, Mongo connection, `.env.example`, health route, git init.
*Done when:* `npm run dev` starts both, and `GET /api/health` returns ok.

**Phase 2: Models and seed (about 1 hour).** All Mongoose models above, a seed script that reads `/content` and imports it, and 3 sample lessons plus 1 sample assessment.
*Done when:* `npm run seed` fills the DB and `GET /api/modules` returns data.

**Phase 3: Read-only UI (about 2 hours).** App shell, Dashboard, Roadmap, Module page, Lesson page showing theory and examples (no editor yet).
*Done when:* you can browse from Dashboard to Module to Lesson.

**Phase 4: Editors (about 2 hours).** Monaco plus Sandpack on the lesson page, `JsRunner` with the worker and tests, autosave of code, reset button.
*Done when:* you edit React code and see a live preview, and a JS exercise shows pass/fail.

**Phase 5: Progress and assignments (about 1 hour).** Progress tracking, assignment submission, solution reveal, lesson completion rules, unlock logic.

**Phase 6: Assessments (about 2 hours).** Question rendering for all 4 types, scoring on the server, results page with weak tags, Review Queue.

**Phase 7: Auth and polish (about 2 hours).** Register/login with JWT cookie, protect routes, notes, stats, dark mode, empty/loading/error states.

**Phase 8: Deploy.** Atlas, Render, Vercel, environment variables, README.

**Content generation (separate step).** Ask Claude to write the lessons one topic at a time in the JSON format. Review each one yourself. Start with Week 1 content only and generate the rest as you reach it.

### Your own features (do these by hand during the month)

- Week 2: add a "bookmark lesson" feature.
- Week 3: add a notes search endpoint plus UI.
- Week 4: add a "weak topics" chart on the dashboard.

---

## 8. Curriculum

Every lesson follows this shape: **theory (20 min), worked example, practice (45-90 min), assignment (30 min)**.

### Week 1: Web and JavaScript foundations

| Day | Topics | Practice / assignment |
|---|---|---|
| 1 | Terminal, Git, GitHub, VS Code, Node install, build this app's MVP with Claude Code | Push the project to GitHub |
| 2 | HTML semantics, forms, CSS box model, flexbox | Clone a simple landing page |
| 3 | CSS grid, responsive design, Tailwind basics | Make the page responsive |
| 4 | JS core: variables, types, functions, scope, closures, `this` | 15 function exercises |
| 5 | Arrays and objects: map/filter/reduce, destructuring, spread, modules | Data-transformation exercises |
| 6 | Async JS: callbacks, promises, async/await, event loop, `fetch`, error handling | Fetch and render API data |
| 7 | Review + **Assessment** + mini project: vanilla JS todo with a public API | Explain the event loop out loud |

### Week 2: React

| Day | Topics | Practice / assignment |
|---|---|---|
| 8 | JSX, components, props, composition | Build a card list |
| 9 | State, events, controlled forms, lists and keys | Todo app in React |
| 10 | `useEffect`, data fetching, loading/error states | Movie search app |
| 11 | `useRef`, `useMemo`, `useCallback`, custom hooks | Extract 2 custom hooks |
| 12 | Context, `useReducer`, state design | Shopping cart with context |
| 13 | React Router, forms and validation | Multi-page app with routing |
| 14 | Review + **Assessment** + project: React app consuming a public API | Add a Vitest/RTL test |

### Week 3: Node, Express, MongoDB

| Day | Topics | Practice / assignment |
|---|---|---|
| 15 | Node basics: modules, `fs`, npm, event loop, http | Small CLI tool |
| 16 | Express: routing, middleware, error handling | Notes API in memory |
| 17 | REST design, status codes, validation, Postman or Thunder Client | Document your API |
| 18 | MongoDB: documents, CRUD, queries, indexes, aggregation basics; SQL vs NoSQL concepts | Practice in Atlas |
| 19 | Mongoose: schemas, validation, relations, `populate` | Persist the notes API |
| 20 | Auth: bcrypt, JWT, cookies, CORS, protected routes | Register/login API |
| 21 | Review + **Assessment** + project: REST API with auth and tests (Jest and supertest) | Write 10 API tests |

### Week 4: Full stack, quality, deploy, capstone

| Day | Topics | Practice / assignment |
|---|---|---|
| 22 | Connect React to your API: API client, auth flow, protected routes | Login-enabled front end |
| 23 | Pagination, search, file upload | Add to the capstone |
| 24 | Security basics: env vars, helmet, rate limiting, input validation, OWASP top issues | Security checklist for your API |
| 25 | Testing across the stack | Raise test coverage |
| 26 | Deploy: Atlas, Render, Vercel, env config | Live URL |
| 27-29 | **Capstone** (full-stack app of your choice, e.g. expense tracker or job tracker) | Auth, CRUD, search, deployed |
| 30 | Polish, README, mock interview, final **Module Test** | Record a 5-minute walkthrough |

### Daily routine

1. Morning: read the theory and watch one short video on it.
2. Midday: hands-on practice without AI. Try for 20 minutes before asking for help.
3. Afternoon: assignment, then ask Claude to review your code and explain the mistakes.
4. Evening: 15-minute explain-back. Write "what I learned and what confused me" in the notes.
5. Keep an **error log**: each error, its cause, and its fix.

### How to use Claude while learning

- Ask: "Explain this like I'm new, then give me a small exercise. Don't give the answer."
- After you finish, ask: "Review my code and find bugs or bad habits."
- When stuck: "Give me a hint, not the solution."
- When Claude Code writes something: "Explain every line of this."

---

## 9. Definition of done for the whole app

- All 30 days are visible in the Roadmap with the right unlock rules.
- Every lesson has theory, an example, practice and an assignment.
- Every topic has an assessment, and every module has a test and a project.
- Progress, saved code and attempts survive a refresh.
- Tests pass, and the app is deployed with a README that explains setup.
