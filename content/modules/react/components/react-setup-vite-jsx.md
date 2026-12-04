# How React apps are built: npm, Vite and JSX

Browsers understand HTML, CSS and JavaScript. They do **not** understand JSX, and they load hundreds of separate files slowly. A React project therefore has a small toolchain that turns the code you write into code the browser runs.

## Mental model

Think of a **bakery**. You write recipes with handy shorthand (JSX). A **translator** (Babel, or the compiler inside Vite) rewrites the shorthand into plain instructions. A **packer** (the bundler) boxes everything into a few tidy parcels for delivery. While you are still cooking, the **dev server** serves each dish the moment you change it.

## The tools

| Tool | Job |
|---|---|
| **Node.js** | runs JavaScript tools on your computer |
| **npm** | downloads packages and runs project scripts |
| **Vite** | dev server with instant reload, and the production build |
| **Transpiler** (Babel / Oxc / esbuild) | turns JSX into plain JavaScript |
| **Bundler** (Rollup / Rolldown in Vite) | combines and minifies files for production |

## Create a project

```bash
npm create vite@latest my-app -- --template react
cd my-app
npm install
npm run dev
```

## What's inside

```
my-app/
  index.html        the single HTML page, with <div id="root">
  package.json      dependencies and scripts
  src/main.jsx      entry point: renders <App /> into #root
  src/App.jsx       your first component
```

```jsx
import { createRoot } from 'react-dom/client';
import App from './App.jsx';

createRoot(document.getElementById('root')).render(<App />);
```

## JSX is syntax for function calls

```jsx
const el = <h1 className="title">Hi {name}</h1>;
```

is compiled to roughly:

```js
import { jsxs } from 'react/jsx-runtime';
const el = jsxs('h1', { className: 'title', children: ['Hi ', name] });
```

The result is a plain **object** describing what should be on screen. React reads those objects and updates the real DOM.

## dependencies vs devDependencies

`dependencies` (react, react-dom) are needed by the running app. `devDependencies` (vite, test tools) are only needed while developing and building. `package-lock.json` records exact versions: commit it.

## Dev vs production

`npm run dev` serves unbundled modules for speed and shows helpful warnings. `npm run build` writes minified files to `dist/`, which is what you deploy. `npm run preview` serves that build locally.

## Common mistakes

- Opening `index.html` directly from disk instead of running the dev server.
- Committing `node_modules/`. It is huge and rebuilt by `npm install`.
- Naming a component file `.js` in a Vite project and getting a JSX parse error. Use `.jsx`.
- Running `npm run dev` in the wrong folder (no `package.json` there).
- Putting secrets in front-end environment variables. Anything in the bundle is public.

## Interview questions

**1. What is JSX?**
A syntax extension that looks like HTML inside JavaScript. A build tool compiles it to function calls that create plain element objects.

**2. Why do we need a bundler?**
To resolve imports, combine and minify files, split code and optimise assets so the browser loads the app efficiently.

**3. What does Babel (or a transpiler) do?**
It converts newer or non-standard syntax such as JSX into JavaScript the target browsers understand.

**4. What is the difference between dependencies and devDependencies?**
Dependencies are needed at runtime; devDependencies only for development and building.

**5. What is Hot Module Replacement?**
The dev server swaps the changed module into the running page without a full reload, usually keeping component state.

## Key points

- Vite gives you a dev server and a production build.
- JSX compiles to function calls that return objects.
- `npm run dev` to develop, `npm run build` to ship.
- Commit `package-lock.json`, never `node_modules`.
