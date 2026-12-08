# Node.js, npm and environment variables

**Node.js** runs JavaScript outside the browser, so the same language can build your server, scripts and tools.

## Mental model

The browser and Node share the **same engine** (the language) but sit in **different vehicles**. The browser has a dashboard for pages (`document`, `window`). Node has a workshop for the computer (`fs`, `process`, network).

## Browser vs Node

| Browser | Node |
|---|---|
| `window`, `document` | `process`, `globalThis` |
| sandboxed | full file and network access |
| the DOM | `fs`, `path`, `http` |

## Modules

```js
import fs from 'node:fs/promises';     // ES modules ("type": "module")
const fs = require('node:fs');         // CommonJS, the older style
```

The `node:` prefix marks built-ins.

## npm

```bash
npm init -y
npm install express            # dependency
npm install -D nodemon         # dev dependency
npm run dev                    # run a script
```

*CMD does not treat `#` as a comment: type only the part before it.*

Version ranges: `^5.1.0` allows newer minor and patch releases. The lock file pins exact versions.

## Environment variables

Configuration and secrets stay outside the code:

```js
const port = Number(process.env.PORT) || 3000;
if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET is required');
```

Put them in `.env` (git-ignored), load with `node --env-file=.env index.js` or the `dotenv` package, and commit a `.env.example` listing the names.

## process

`process.argv` (arguments), `process.exitCode`, `process.on('SIGINT', ...)`.

## Common mistakes

- Committing `.env` with real secrets.
- Treating env values as numbers or booleans: they are always strings (`'false'` is truthy).
- Installing everything globally.
- Using `window` or `localStorage` in Node.
- Mixing `require` and `import` in one file.

## Interview questions

**1. What is Node.js?**
A JavaScript runtime built on the V8 engine for running JavaScript outside the browser.

**2. What is npm?**
Node's package manager and registry, used to install libraries and run scripts.

**3. Why use environment variables?**
To keep secrets and per-environment settings out of source code.

**4. CommonJS vs ES modules?**
require/module.exports and synchronous, versus standard import/export that can be analysed statically.

**5. What is package-lock.json for?**
It records exact installed versions so installs are reproducible.

## Key points

- Node has system APIs, no DOM.
- Prefer ES modules.
- Secrets live in env variables.
- Commit the lock file, never `.env`.
