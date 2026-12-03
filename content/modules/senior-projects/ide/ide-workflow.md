# IDE workflow: debug, navigate and read unfamiliar code

## 5-minute revision card

**Key rules**

- Reproduce first, then narrow, then fix, then add a test.
- A breakpoint shows facts; a guess shows hopes.
- Read the tests and the entry point before the details.
- Search for strings the user sees to find the code behind them.
- Commit small, reviewable steps.

**3 gotchas**

- Debugging the built file instead of your source.
- An `await` missing inside `map` gives an array of promises.
- Changing code before you can reproduce the bug.

**3 interview one-liners**

- *How do you start on an unknown repo?* README, scripts, entry point, one request traced end to end.
- *Conditional breakpoint?* One that pauses only when an expression is true.
- *Why bisect?* It finds the breaking commit in logarithmic steps.

---

**Track:** Senior · **Level:** CORE. Speed at a senior level comes less from typing than from finding out what is actually happening.

## Mental model

Debugging is **detective work**: observe, form one suspect, find evidence that clears or convicts them, repeat. Breakpoints are your witnesses.

## VS Code setup

- Extensions: ESLint, Prettier, an error highlighter, MongoDB for VS Code, Thunder Client or Postman.
- Keys: `Ctrl+P` open file, `Ctrl+Shift+F` search all, `F12` definition, `Shift+F12` references, `F2` rename, `` Ctrl+` `` terminal.

## Debugging Node

Open the **JavaScript Debug Terminal** and run your command: breakpoints just work. Or create `.vscode/launch.json` (not run here):

```json
{
  "version": "0.2.0",
  "configurations": [
    { "type": "node", "request": "launch", "name": "API", "program": "${workspaceFolder}/src/index.js", "envFile": "${workspaceFolder}/.env" }
  ]
}
```

Use **F9** to toggle, **F5** continue, **F10** step over, **F11** step into. Add conditions and logpoints on a breakpoint's right-click menu. The Watch and Call Stack panels answer most questions.

## Browser

DevTools **Sources** for breakpoints, **Network** for requests and cookies, **Performance** and **Memory** when slow.

## Git as a tool

`git log -p -S "text"` finds when a string appeared. `git blame` shows who changed a line and why (read the commit). `git bisect` finds the commit that broke something.

## Reading an unfamiliar codebase

```text
1. README and package.json scripts  -> how it runs
2. Run it and its tests             -> what "working" means
3. Entry point                      -> routes, providers
4. Trace ONE request end to end     -> route -> controller -> data
5. Write down a 10-line map
```

```js
const trace = ['route', 'validate', 'service', 'model'];
console.log(trace.join(' -> '));   // -> route -> validate -> service -> model
```

## Common mistakes

- - Scattering logs and never removing them.
- - Fixing the symptom without finding the cause.
- - Not writing a regression test.
- - Reading a repo file by file from the top.
- - Rewriting code you have not understood.

## Interview questions

**1. How do you debug an issue you cannot reproduce locally?**
Gather logs, inputs, versions and timing, form hypotheses, add targeted instrumentation, and recreate the environment or data safely.

**2. How would you approach a large unfamiliar codebase?**
Run it, read the entry points and tests, trace one feature end to end, and make a small change with a test to confirm understanding.

**3. Breakpoints or logs?**
Breakpoints for local interactive investigation; structured logs for production and timing-sensitive issues.

**4. What is git bisect?**
A binary search over history: mark a good and a bad commit and test the midpoints.

**5. What do you check first when something that worked stops working?**
What changed: code, dependencies, configuration, data or environment.
