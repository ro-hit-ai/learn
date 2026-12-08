import { createContext, useCallback, useContext, useEffect, useMemo, useReducer } from 'react';
import { endpoints, setUnauthorizedHandler } from '../api/client.js';
import { react } from '../lib/assistant.js';

const AuthContext = createContext(null);

// status: 'loading' (checking the cookie) | 'authed' | 'guest'
function reducer(state, action) {
  switch (action.type) {
    case 'loaded':
      return { user: action.user, status: action.user ? 'authed' : 'guest' };
    case 'logout':
      return { user: null, status: 'guest' };
    default:
      throw new Error(`Unknown action ${action.type}`);
  }
}

export function AuthProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, { user: null, status: 'loading' });

  useEffect(() => {
    endpoints
      .me()
      .then((r) => dispatch({ type: 'loaded', user: r.user }))
      .catch(() => dispatch({ type: 'loaded', user: null }));
    // If any request says "not logged in", drop to the login page.
    setUnauthorizedHandler(() => dispatch({ type: 'logout' }));
  }, []);

  const login = useCallback(async (body) => {
    const r = await endpoints.login(body);
    react('login');
    dispatch({ type: 'loaded', user: r.user });
  }, []);

  const register = useCallback(async (body) => {
    const r = await endpoints.register(body);
    react('login');
    dispatch({ type: 'loaded', user: r.user });
  }, []);

  const logout = useCallback(async () => {
    await endpoints.logout().catch(() => {});
    dispatch({ type: 'logout' });
  }, []);

  const value = useMemo(() => ({ ...state, login, register, logout }), [state, login, register, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
