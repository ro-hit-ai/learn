# Testing React with Vitest and Testing Library

Tests let you change code without fear. For React, test **what the user sees and does**, not internal state.

## Mental model

A test is a **robot user**. It looks at the screen, finds things by their labels, clicks and types, then checks what changed. It doesn't peek behind the curtain.

## Setup

```bash
npm install -D vitest jsdom @testing-library/react @testing-library/jest-dom @testing-library/user-event
```

```js
// vite.config.js
test: { environment: 'jsdom', globals: true, setupFiles: './src/setup.js' }
// src/setup.js
import '@testing-library/jest-dom/vitest';
```

## A test

```jsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Counter from './Counter';

it('increments when clicked', async () => {
  const user = userEvent.setup();
  render(<Counter />);                                  // arrange
  await user.click(screen.getByRole('button', { name: /add/i }));  // act
  expect(screen.getByText('Count: 1')).toBeInTheDocument();        // assert
});
```

## Queries

| Prefix | Not found |
|---|---|
| `getBy` | throws |
| `queryBy` | returns null (use to assert absence) |
| `findBy` | waits, returns a promise |

Prefer `getByRole` and `getByLabelText`; use test ids last.

## Mocking requests

Replace `fetch` in the test so it is fast and predictable, and restore it afterwards. For larger apps use Mock Service Worker.

## What to test

Behaviour that matters: validation, conditional UI, user flows. Not implementation details.

## Common mistakes

- Testing internal state or class names.
- Forgetting `await` with userEvent and findBy.
- Using `getBy` to check something is absent.
- Tests depending on a real network.
- Tests that depend on each other's order.

## Interview questions

**1. What is React Testing Library's philosophy?**
Test components the way users use them.

**2. getBy vs queryBy vs findBy?**
getBy throws, queryBy returns null, findBy waits asynchronously.

**3. Why prefer getByRole?**
It matches how assistive technology and users perceive elements and encourages accessible markup.

**4. What is mocking?**
Replacing a dependency with a controlled fake.

**5. What is arrange-act-assert?**
Set up, perform the action, check the outcome.

## Key points

- Render, interact, assert.
- Query by role and label.
- Await async things.
- Mock the network.
