# Files, paths and command-line tools

Reading files, writing results and taking arguments are enough to build useful tools.

## Mental model

A CLI tool is a **vending machine**: arguments are the buttons, files are the stock, the printed result is the snack, and the **exit code** is the light telling other machines whether it worked.

## fs/promises

```js
import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises';

const text = await readFile('notes.txt', 'utf8');
await mkdir('out', { recursive: true });
await writeFile('out/notes.json', JSON.stringify({ text }, null, 2));
```

## Paths

```js
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const file = path.join(here, 'data', 'todos.json');
```

Relative paths resolve from the **current working directory**, not the script's folder. Anchor to `here` when you mean the latter.

## Arguments and exit codes

```js
const [command, ...rest] = process.argv.slice(2);
if (!command) {
  console.error('Usage: todo <add|list>');
  process.exitCode = 1;
}
```

## Missing files

```js
try {
  return JSON.parse(await readFile(file, 'utf8'));
} catch (err) {
  if (err.code === 'ENOENT') return [];
  throw err;
}
```

## Safety

Never join user input into a path without checking it stays inside your folder (**path traversal**: `../../etc/passwd`).

## Common mistakes

- Using synchronous `readFileSync` inside a server request.
- Concatenating paths with `+`.
- Catching all errors and hiding real problems.
- Forgetting `'utf8'` and getting a Buffer.
- Trusting file names from users.

## Interview questions

**1. Why prefer asynchronous file APIs in servers?**
Synchronous calls block the single thread and stall every request.

**2. What is ENOENT?**
The error code for a file or directory that does not exist.

**3. What does path.join do?**
Combines path parts correctly for the operating system.

**4. What is path traversal?**
Using sequences like ../ to access files outside the intended directory.

**5. What does a non-zero exit code mean?**
The program failed.

## Key points

- `fs/promises` with await.
- Build paths with `path`.
- Handle ENOENT specifically.
- Exit code 1 on failure.
