# Lazy loading and Suspense

Users should not download your whole app to see the login page. **Code splitting** sends code when it is needed.

## Mental model

Instead of carrying the **whole library** home, you borrow each book when you want to read it. While the librarian fetches it, you see a "just a moment" card: the Suspense fallback.

## lazy and Suspense

```jsx
import { lazy, Suspense } from 'react';

const Reports = lazy(() => import('./Reports.jsx'));

<Suspense fallback={<p>Loading...</p>}>
  <Reports />
</Suspense>
```

The module needs a **default export**. Declare `lazy` outside components.

## Where to split

By route first. Then heavy parts such as editors or charts. This app loads its lesson page lazily because the code editors are large.

## Errors

If the chunk fails to download, Suspense does not catch it. Wrap with an **error boundary** (a class component or a library such as react-error-boundary).

## Check the result

`npm run build` prints each chunk and its size.

## Common mistakes

- Calling `lazy` inside a component, which resets state each render.
- No Suspense boundary above the lazy component.
- Lazy loading tiny components.
- No error handling for failed downloads.
- One boundary around the whole app, blanking the screen on every navigation.

## Interview questions

**1. What is code splitting?**
Breaking the bundle into chunks loaded on demand.

**2. What does React.lazy return?**
A component that loads its code the first time it renders.

**3. What is Suspense for?**
Showing a fallback while something below it is not ready.

**4. Does Suspense handle errors?**
No, use an error boundary.

**5. Where is a good place to split?**
At route boundaries and around heavy features.

## Key points

- `lazy(() => import(...))` plus `Suspense`.
- Default export required.
- Split by route.
- Add an error boundary.
