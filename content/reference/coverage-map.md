# Coverage map

How our 30-day curriculum lines up with well-known public MERN courses. It is used as a **topic map only**:
every lesson in `/content` is written from scratch. No lessons, transcripts, slides, paid material or
third-party notes repos were used, only public syllabus pages and episode titles.

Last researched: 3 Dec 2026.

## Sources read

| Code | Source | What was read | Confidence |
|---|---|---|---|
| NJS1 | Namaste JavaScript, Season 1 (YouTube, free) | Public playlist: 19 episode titles | Confirmed |
| NJS2 | Namaste JavaScript, Season 2 (YouTube, free) | Public playlist: 6 episode titles + trailer | Confirmed |
| NR | Namaste React (namastedev.com, paid) | Episode titles. namastedev.com blocks automated reading, so titles come from search results and its public blog. 8 of 13 confirmed: Inception, Igniting our App, Laying the Foundation, Let's get Classy, Optimising our App, Jo Dikhta Hai Vo Bikta Hai, Let's Build our Store, Time for the Test. Talk is Cheap, Let's get Hooked, Exploring the World, Finding the Path and Data is the New Oil are **unverified** | Partial |
| 100x | 100xDevs Complete Web Development Cohort | Public course page topic list (100xdevs.com/new-courses/15) | Confirmed (high level only) |
| FSO | Full Stack Open, parts 0-7 (fullstackopen.com) | Section titles. Parts 6-7 moved to courses.mooc.fi; their titles were read from FSO's own repository | Confirmed |
| TOP | The Odin Project: Foundations + Full Stack JavaScript path | Course and lesson titles | Confirmed |
| MDN | MDN "Learn web development" curriculum | Module and section titles | Confirmed |
| RD | react.dev "Learn" | Section titles | Confirmed |
| NODE | nodejs.org "Learn" | Section titles | Confirmed |

## Legend

- **CORE**: needed to be a job-ready junior MERN developer in 30 days. Must have a lesson.
- **STRETCH**: useful and common in interviews or bigger courses, but optional in 30 days.
- **Status**: `written` (or `W1`, or `have`) = the lesson exists; `GAP` = was missing (fixed below).

---

## Module 1: Web Foundations

### tooling (Day 1)

| Subtopic | Seen in | Level | Status |
|---|---|---|---|
| Terminal: navigation, files, paths | TOP, MDN | CORE | W1 `terminal-basics` |
| Git: init, add, commit, status, log, diff | TOP | CORE | W1 `git-basics` |
| Git branches and merging | TOP | CORE | W1 `git-basics` |
| GitHub: remotes, push, pull, clone, pull requests | TOP, FSO | CORE | W1 `github-basics` |
| Commit messages, .gitignore | TOP | CORE | W1 `git-basics` |
| Rebase, stash, reset, resolving conflicts in depth | TOP | STRETCH | (mentioned only) |

### html-css (Day 2)

| Subtopic | Seen in | Level | Status |
|---|---|---|---|
| How the web works: client/server, DNS, HTTP request/response | FSO part 0, TOP, MDN | CORE | **GAP** -> W1 `how-the-web-works` |
| HTML boilerplate, elements, semantic HTML | TOP, MDN | CORE | W1 `html-semantics-forms` |
| Forms and built-in validation, labels, accessibility basics | TOP, MDN | CORE | W1 `html-semantics-forms` |
| CSS basics: selectors, cascade, specificity, inheritance, units | TOP, MDN | CORE | **GAP** -> W1 `css-basics` |
| Box model, block vs inline, DevTools inspection | TOP, MDN | CORE | W1 `css-box-model` |
| Flexbox: axes, alignment, grow and shrink | TOP, MDN | CORE | W1 `flexbox` |
| Positioning, custom properties, CSS functions | TOP | STRETCH | (positioning mentioned in layout) |
| Accessibility in depth: WCAG, ARIA, keyboard navigation | TOP | STRETCH | - |
| Transforms, transitions, animations | TOP | STRETCH | - |

### layout (Day 3)

| Subtopic | Seen in | Level | Status |
|---|---|---|---|
| CSS Grid: tracks, `fr`, `repeat`, placement, areas | TOP, MDN | CORE | W1 `css-grid` |
| Flexbox vs Grid: when to use which | TOP | CORE | W1 `css-grid` |
| Responsive design: viewport, mobile first, media queries, fluid units, responsive images | TOP, MDN | CORE | W1 `responsive-design` |
| Tailwind CSS basics | NR (Ep 10), 100x (styling) | CORE | W1 `tailwind-basics` |
| Component libraries (MUI, shadcn/ui) | NR, FSO part 5 | STRETCH | - |

---

## Module 2: JavaScript

### functions (Day 4)

| Subtopic | Seen in | Level | Status |
|---|---|---|---|
| Variables, types, operators, `==` vs `===`, conditionals | TOP, MDN | CORE | W1 `js-variables-types-functions` |
| Functions: declaration vs expression vs arrow, parameters, return | TOP, NJS1 Ep 13 | CORE | W1 `js-variables-types-functions` |
| First-class functions, anonymous functions | NJS1 Ep 13 | CORE | W1 `js-variables-types-functions` |
| Execution context, call stack | NJS1 Ep 1, 2, 4 | CORE | W1 `execution-context-hoisting` |
| Hoisting, `undefined` vs "not defined" | NJS1 Ep 3, 6 | CORE | W1 `execution-context-hoisting` |
| `let`/`const`, temporal dead zone | NJS1 Ep 8 | CORE | W1 `execution-context-hoisting` |
| Scope chain, lexical environment | NJS1 Ep 7 | CORE | W1 `scope-and-lexical-environment` |
| Block scope and shadowing | NJS1 Ep 9 | CORE | W1 `scope-and-lexical-environment` |
| Closures, setTimeout + closures questions | NJS1 Ep 10-12 | CORE | have `closures` (rewritten W1) |
| `this` keyword, call/apply/bind | NJS1 Ep 5, NJS2 Ep 6 | CORE | W1 `this-keyword` |
| JS engine internals (V8, JIT, garbage collection) | NJS1 Ep 16, NODE | STRETCH | (mentioned only) |
| Prototypes, constructors, classes, OOP principles | TOP | STRETCH | - (classes come up again in React class components, also STRETCH) |
| Recursion, data structures, complexity | TOP | STRETCH | - |

### arrays-objects (Day 5)

| Subtopic | Seen in | Level | Status |
|---|---|---|---|
| Objects and arrays, reference vs value, copying | TOP, MDN | CORE | W1 `objects-and-arrays` |
| Higher-order functions | NJS1 Ep 18 | CORE | W1 `higher-order-functions` |
| `map`, `filter`, `reduce` (and `find`, `some`, `every`, `sort`) | NJS1 Ep 19, FSO part 1 | CORE | W1 `higher-order-functions` |
| Destructuring, spread, rest | FSO part 1, TOP | CORE | W1 `destructuring-spread-rest` |
| ES modules: import/export | TOP, FSO part 2, NODE | CORE | W1 `es-modules` |
| JSON | TOP | CORE | W1 `objects-and-arrays` + `async-await-fetch` |
| npm, bundlers (Vite, webpack) | TOP, NR Ep 2 | CORE | written (Day 8) |

### async (Day 6)

| Subtopic | Seen in | Level | Status |
|---|---|---|---|
| Event loop, call stack, web APIs, task and microtask queues | NJS1 Ep 15, NODE | CORE | W1 `event-loop` |
| `setTimeout` "trust issues" (minimum delay, not exact) | NJS1 Ep 17 | CORE | W1 `event-loop` |
| Callbacks, callback hell, inversion of control | NJS1 Ep 14, NJS2 Ep 1, NODE | CORE | W1 `callbacks-and-callback-hell` |
| Promises: create, consume, chaining, error handling | NJS2 Ep 2-3, TOP | CORE | W1 `promises` |
| `Promise.all` / `allSettled` / `race` / `any` | NJS2 Ep 5 | CORE | W1 `promise-apis` |
| `async`/`await`, `try`/`catch` | NJS2 Ep 4, TOP | CORE | W1 `async-await-fetch` |
| `fetch`, working with APIs, loading/error states | TOP, FSO part 2 | CORE | W1 `async-await-fetch` |
| `process.nextTick`, `setImmediate` | NODE | STRETCH | (mentioned only) |

### dom (Day 7) - **new topic**

| Subtopic | Seen in | Level | Status |
|---|---|---|---|
| DOM: selecting, creating, updating elements | TOP, 100x ("Simple frontend, DOM"), MDN | CORE | **GAP** -> W1 `dom-and-events` |
| Events, event listeners, event object, bubbling and delegation | TOP, NJS1 Ep 14 | CORE | **GAP** -> W1 `dom-and-events` |

The Day 7 project (vanilla JS todo app) needs the DOM, but no lesson taught it. This was the biggest CORE gap.

---

## Module 3: React

| Subtopic | Seen in | Level | Status |
|---|---|---|---|
| How React apps are built: npm, Vite, Babel/JSX transform, bundling | NR Ep 1-2, FSO part 7, TOP | CORE | written (Day 8) |
| JSX, components, props, composition, `children` | NR Ep 3, RD, FSO part 1/5, TOP | CORE | written (Day 8) |
| Conditional rendering, lists and keys | RD, TOP | CORE | written (Day 9) |
| State, events, state as a snapshot | RD, FSO part 1 | CORE | have `use-state` |
| Lifting state up | RD ("Sharing State Between Components") | CORE | written (Day 9) |
| Controlled vs uncontrolled inputs, forms | RD, FSO part 2 | CORE | written (Day 9) |
| Virtual DOM and reconciliation, render and commit | NR, RD ("Render and Commit", "Preserving and Resetting State") | CORE | written (Day 11) |
| `useEffect`, dependencies, cleanup, "You might not need an effect" | RD, TOP, FSO part 2 | CORE | written (Day 10) |
| Data fetching, loading/error states | FSO part 2, TOP | CORE | written (Day 10) |
| React Query (TanStack Query) intro | FSO part 6 | CORE | written (Day 10) |
| `useRef`, `useMemo`, `useCallback` | RD, TOP ("Refs and Memoization") | CORE | written (Day 11) |
| Custom hooks | RD, NR Ep 9, FSO part 7 | CORE | written (Day 11) |
| Context, `useReducer` | RD, TOP, FSO part 6 | CORE | written (Day 12) |
| Redux Toolkit basics | NR Ep 12 | CORE | written (Day 12) |
| Zustand / Recoil | FSO part 6, 100x | STRETCH | - |
| React Router | NR, TOP, FSO part 5/7 | CORE | written (Day 13) |
| Lazy loading, `Suspense`, code splitting | NR Ep 9 | CORE | written (Day 13) |
| Styling React apps, Tailwind in React | NR Ep 10, TOP, FSO part 2 | CORE | written (Day 8) |
| Testing with React Testing Library | NR Ep 13, TOP, FSO part 5 | CORE | written (Day 14) |
| End-to-end testing (Playwright/Cypress) | FSO part 5 | STRETCH | - |
| Class components and lifecycle methods | NR Ep 8, TOP, FSO part 7 | STRETCH | - |
| Next.js | 100x | STRETCH | - |

---

## Module 4: Node, Express and MongoDB

| Subtopic | Seen in | Level | Status |
|---|---|---|---|
| Node basics: runtime vs browser, modules (CommonJS and ESM), `fs`, `path`, npm | NODE, TOP, 100x | CORE | written (Day 15) |
| Node event loop, blocking vs non-blocking | NODE | CORE | written (Day 15) |
| Environment variables | NODE, TOP | CORE | written (Day 15) |
| HTTP: methods, status codes, headers, request/response | FSO part 0/3, NODE, 100x | CORE | written (Day 17) |
| REST design | FSO part 3, TOP | CORE | written (Day 17) |
| Express: routing, middleware, controllers, error handling | FSO part 3, TOP | CORE | written (Day 16) |
| Validation | FSO part 3, TOP | CORE | written (Day 17) |
| MongoDB: documents, CRUD, queries, indexes, aggregation basics | FSO part 3, 100x | CORE | written (Day 18) |
| Mongoose: schemas, validation, relations, `populate` | FSO part 3-4 | CORE | written (Day 19) |
| SQL basics and ORMs vs ODMs (PostgreSQL, Prisma) | TOP, 100x | STRETCH | written inside `mongodb-indexes-aggregation` |
| Auth: bcrypt, JWT, cookies | FSO part 4, TOP | CORE | written (Day 20) |
| Sessions vs JWT | TOP ("Authentication Basics") | CORE | written (Day 20) |
| CORS | FSO part 3 | CORE | written (Day 20) |
| API testing with Jest/supertest | FSO part 4, TOP | CORE | written (Day 21) |
| Security basics: helmet, rate limiting, input validation, OWASP | NODE ("Security Best Practices"), TOP ("API Security") | CORE | written (Day 24) |
| WebSockets intro | 100x, NODE | STRETCH | written `websockets-intro` |

---

## Module 5: Full Stack, Quality and Deploy

| Subtopic | Seen in | Level | Status |
|---|---|---|---|
| Connecting React to an API, login flow, protected routes | FSO part 5, TOP | CORE | written (Day 22) |
| Pagination, search, file upload | TOP | CORE | written (Day 23) |
| Testing across the stack | FSO part 4-5, TOP | CORE | written (Day 25) |
| Deployment, environment config, dev vs production | FSO part 3, TOP, NODE | CORE | written (Day 26) |
| Linting (ESLint) | FSO part 3, TOP | CORE | written (Day 25) |
| TypeScript intro | 100x, NODE, RD | STRETCH | written `typescript-intro` |
| Monorepos, CI/CD, Docker | 100x | STRETCH | - |

---

## What changed in the plan

Only CORE gaps changed the plan. It is still 30 days.

| Day | Change |
|---|---|
| 2 | Added *How the web works* and *CSS basics* lessons |
| 7 | Added the **DOM and events** lesson before the vanilla JS todo project (new topic `javascript/dom`) |
| 8 | Goals now include how Vite and the JSX transform work |
| 9 | Goals now include lifting state up and controlled vs uncontrolled inputs |
| 10 | Goals now include effect cleanup and an intro to React Query |
| 11 | Goals now include the virtual DOM, reconciliation and render/commit |
| 12 | Goals now include Redux Toolkit basics |
| 13 | Goals now include lazy loading and Suspense |
| 15 | Goals now include environment variables |
| 20 | Goals now include sessions vs JWT |
| 25 | Goals now include linting |

## Platform limits found while writing

- The browser JS runner (`js-worker`) reports results as soon as the synchronous code ends, so output from
  `setTimeout`, promises and `await` never appears, and it can't run `import`/`export`. Async and ES-modules
  lessons therefore use **Local Labs** with `node`. Fixing this needs an app change (not done; ask first).
- Sandpack lessons always use the React template, so plain HTML/CSS lessons use Local Labs.
