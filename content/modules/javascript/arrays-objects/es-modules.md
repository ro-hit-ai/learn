# ES modules: import and export

Real projects are split into many files. **ES modules** (ESM) are JavaScript's built-in way for one file to share code
with another. Every file in this app's `client/` and `server/` folders is an ES module.

## Mental model

Each file is a **shop with a closed door**. Nothing inside is visible outside unless the shop puts it in the **shop window**
(`export`). Another file walks in with a **shopping list** (`import`) naming exactly what it wants from which shop.
Each shop is opened only **once**; everyone who imports from it shares the same shop.

## Named exports

```js
// math.js
export const PI = 3.14159;
export function add(a, b) { return a + b; }
function secret() {}          // not exported: private to this file
```

```js
// app.js
import { add, PI } from './math.js';
import { add as plus } from './math.js';   // rename
import * as math from './math.js';         // everything, as one object: math.add()
```

Names must match exactly (`{ add }`, not `{ Add }`).

## Default export

A module can have **one** default export, usually "the main thing" in the file:

```js
// Button.jsx
export default function Button() { /* ... */ }
```

```js
import Button from './Button.jsx';      // any name works, no braces
import MyButton from './Button.jsx';    // also fine
```

You can mix both: `import React, { useState } from 'react';`

## Paths

- `./file.js` or `../utils/file.js`: **relative** paths to your own files. In Node and the browser you need the `.js` extension
  (bundlers like Vite let you skip it).
- `'react'`, `'express'`: **bare names** are packages from `node_modules`.

## Using modules

- **Node:** add `"type": "module"` to `package.json` (or name files `.mjs`). This app's server does this.
- **Browser:** `<script type="module" src="main.js"></script>`.
- **Vite / React:** works out of the box.

## CommonJS: the older Node system

You'll see this in older tutorials and packages:

```js
const express = require('express');   // import
module.exports = { add };             // export
```

Same idea, different syntax. New code should use `import`/`export`.

## Things that surprise people

- **Imports are hoisted** and run before the rest of the file.
- **Modules run once.** Importing the same file from ten places runs its top-level code once and shares the result.
- **Imports are live, read-only bindings.** You can't reassign an imported variable.
- **Modules are strict mode** automatically, and top-level `this` is `undefined`.
- **Top-level `await`** is allowed in modules.

## Common mistakes

- **Mixing up default and named imports:** `import { Button } from './Button.jsx'` when the file has `export default`. Match the export style.
- **Forgetting the `.js` extension** in Node ESM: `Cannot find module './math'`.
- **`import` in a CommonJS package** (`"type": "commonjs"`, or no `type` on older Node): `SyntaxError: Cannot use import statement outside a module`. Set `"type": "module"`.
- **Mixing `require` and `import`** in the same file.
- **Circular imports** (a imports b, b imports a) giving `undefined` values. Move shared code to a third file.

## Interview questions

**1. What is the difference between named and default exports?**
A module can have many named exports, imported with matching names in braces, and one default export, imported without braces under any name.

**2. What is the difference between ES modules and CommonJS?**
ESM uses `import`/`export`, is static (analyzable at build time), async-capable and the standard. CommonJS uses `require`/`module.exports`, loads synchronously, and is Node's older system.

**3. How do you enable ES modules in Node?**
Set `"type": "module"` in `package.json` or use the `.mjs` extension.

**4. If two files import the same module, does it run twice?**
No. A module is evaluated once and cached; every importer shares the same instance.

**5. Why do bundlers like modules?**
Static `import`/`export` lets tools like Vite build a dependency graph, split code, and remove unused exports (tree shaking).

## Key points

- `export` puts things in the shop window; `import` takes them.
- Many named exports, at most one default export.
- Relative paths for your files, bare names for packages.
- Node needs `"type": "module"`; browsers need `type="module"`.
- Modules run once, in strict mode, with read-only imports.
