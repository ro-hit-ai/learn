# React Router

A single-page app shows different screens without reloading. A **router** maps the URL to components.

## Mental model

The URL is an **address**, and the router is the **receptionist**: it reads the address and sends you to the right room, while the hallway (layout) stays the same.

## Setup

```bash
npm install react-router-dom
```

```jsx
import { BrowserRouter, Routes, Route, Link, Outlet, useParams, useNavigate, Navigate } from 'react-router-dom';

<BrowserRouter>
  <Routes>
    <Route element={<Layout />}>
      <Route index element={<Home />} />
      <Route path="products/:id" element={<Product />} />
      <Route path="*" element={<NotFound />} />
    </Route>
  </Routes>
</BrowserRouter>
```

## Layouts

```jsx
function Layout() {
  return (
    <>
      <nav><Link to="/">Home</Link></nav>
      <Outlet />
    </>
  );
}
```

## Params and navigation

```jsx
const { id } = useParams();          // always a string
const navigate = useNavigate();
navigate('/cart', { replace: true });
const [params, setParams] = useSearchParams();  // ?q=chai
```

## Protected routes

```jsx
function RequireAuth({ user, children }) {
  return user ? children : <Navigate to="/login" replace />;
}
```

This protects only the screen. The **server** must still check permissions.

## Hosting

Static hosts must rewrite unknown paths to `index.html`, or refreshing a deep link gives a 404.

## Common mistakes

- Using `<a href>` for internal links, which reloads the app.
- Treating URL params as numbers without converting.
- No catch-all route.
- Believing client-side guards secure data.
- 404 on refresh after deploying.

## Interview questions

**1. What is client-side routing?**
Changing the view based on the URL in the browser without requesting a new page.

**2. Link versus a?**
Link updates history without a full reload.

**3. What is Outlet?**
The place in a layout route where the matched child route renders.

**4. How do you read a dynamic segment?**
With useParams.

**5. Are protected routes secure?**
They only hide UI; the API must enforce access.

## Key points

- Routes map paths to elements.
- Layout + Outlet for shared chrome.
- useParams, useSearchParams, useNavigate.
- Guard on the client, enforce on the server.
