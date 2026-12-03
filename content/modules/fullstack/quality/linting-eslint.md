# Linting with ESLint

A **linter** reads your code and points out likely bugs before you run it.

## Mental model

ESLint is a **proofreader** for logic slips; Prettier is a **typesetter** for layout. Let each do its own job.

## Setup

```bash
npm init @eslint/config@latest
npx eslint .
npx eslint . --fix
```

```js
// eslint.config.js
import js from '@eslint/js';
import hooks from 'eslint-plugin-react-hooks';

export default [
  js.configs.recommended,
  { plugins: { 'react-hooks': hooks }, rules: { ...hooks.configs.recommended.rules } },
  { ignores: ['dist/'] },
];
```

## What it catches

Unused variables, undefined names, missing hook dependencies, hooks called conditionally, accidental assignments.

## Prettier

```bash
npx prettier --write .
```

## Automate

Add `"lint": "eslint ."` to scripts, run it in CI, and show warnings in VS Code.

## Common mistakes

- Disabling rules to silence real bugs.
- Letting hundreds of warnings accumulate.
- ESLint and Prettier fighting over style.
- Linting `dist` and `node_modules`.
- Never running lint in CI.

## Interview questions

**1. What is linting?**
Static analysis that finds likely errors and style problems.

**2. ESLint vs Prettier?**
ESLint checks code quality; Prettier formats.

**3. What does the exhaustive-deps rule check?**
That effect and memo dependencies include everything used.

**4. Why run lint in CI?**
So problems can't be merged.

**5. When is disabling a rule acceptable?**
Rarely, on one line, with a comment explaining why.

## Key points

- Lint finds bugs early.
- Format automatically.
- Fix, don't mute.
- Run in CI.
