# Login flow and protected routes

The front end needs to know whether someone is logged in, and react when that changes.

## Mental model

Think of three traffic-light states: **checking** (amber: don't decide yet), **signed in** (green) and **guest** (red). Most auth bugs come from treating amber as red.

## Auth state

```jsx
const [status, setStatus] = useState('loading');   // loading | authed | guest
const [user, setUser] = useState(null);

useEffect(() => {
  api('/api/auth/me')
    .then((r) => { setUser(r.user); setStatus('authed'); })
    .catch(() => setStatus('guest'));
}, []);
```

An httpOnly cookie can't be read by JavaScript, so you **ask the server**.

## Guard

```jsx
function Protected({ children }) {
  const { status } = useAuth();
  const location = useLocation();
  if (status === 'loading') return <p>Checking session...</p>;
  if (status === 'guest') return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return children;
}
```

After login, navigate back to `from`.

## Expiry

If any request returns 401, set status to guest in the API client's handler.

## Logout

Call the endpoint (clears the cookie) and reset local state, including cached user data.

This app's `AuthContext.jsx` and `ProtectedRoute.jsx` implement exactly this.

## Common mistakes

- Redirecting to login while still loading.
- Storing the password or token in localStorage.
- Not handling expired sessions.
- Leaving the previous user's data on screen after logout.
- Relying on the client guard for security.

## Interview questions

**1. How does a React app know the user is logged in with httpOnly cookies?**
By calling an endpoint such as /me and checking the response.

**2. Why have a loading state in auth?**
To avoid redirecting before the session check finishes.

**3. How handle an expired session?**
Detect 401 centrally, clear user state and redirect.

**4. Where should authorisation happen?**
On the server.

**5. How return a user to the page they wanted?**
Pass the original location to the login page and navigate there after success.

## Key points

- Three statuses.
- Ask the server on load.
- Handle 401 centrally.
- Client guards are convenience only.
