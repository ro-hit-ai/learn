# Context

Context lets a component provide a value to its whole subtree without passing props through every level.

## Mental model

Props are **hand-delivering** a letter through every person in a queue. Context is a **radio broadcast**: the provider transmits, and any component below can tune in.

## Three steps

```jsx
const ThemeContext = createContext('light');

function App() {
  const [theme, setTheme] = useState('light');
  return (
    <ThemeContext.Provider value={theme}>
      <Page />
      <button onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}>Toggle</button>
    </ThemeContext.Provider>
  );
}

function Button() {
  const theme = useContext(ThemeContext);
  return <button className={theme}>OK</button>;
}
```

## Provider plus hook

```jsx
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const value = useMemo(() => ({ user, setUser }), [user]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
```

This app's `client/src/context` folder uses exactly this shape.

## Costs

Every consumer re-renders when the value changes. Memoise object values, and split unrelated data into separate contexts.

## Before reaching for context

Try passing `children` instead: composition often removes the drilling.

## Common mistakes

- Forgetting the Provider and silently receiving the default value.
- Passing a new object as value every render.
- One giant context for everything.
- Using context for fast-changing data across a large tree.
- Reaching for context when passing two props would do.

## Interview questions

**1. What problem does context solve?**
Passing data to deeply nested components without prop drilling.

**2. What does useContext return without a provider?**
The default value given to createContext.

**3. When do consumers re-render?**
Whenever the provider's value changes.

**4. Is context a state manager?**
No. It transports a value; the state still lives in useState or useReducer.

**5. How can you reduce unnecessary re-renders?**
Memoise the value and split contexts by concern.

## Key points

- createContext, Provider, useContext.
- Wrap in a custom hook.
- Memoise the value.
- Use for widely needed, slowly changing data.
