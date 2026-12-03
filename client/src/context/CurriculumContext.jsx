import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { endpoints } from '../api/client.js';

// All modules with their topics and lessons, shared by the sidebar and the dashboard.
// It reloads when you change page, so progress shown in both stays current.
const CurriculumContext = createContext(null);

function reducer(state, action) {
  switch (action.type) {
    case 'loaded':
      return { modules: action.modules, error: null };
    case 'failed':
      return { ...state, error: action.error };
    default:
      return state;
  }
}

export function CurriculumProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, { modules: null, error: null });
  const latest = useRef(0);
  const { pathname } = useLocation();

  const refresh = useCallback(async () => {
    const request = ++latest.current; // only the newest request may update the screen
    try {
      const { modules } = await endpoints.modules();
      const details = await Promise.all(modules.map((m) => endpoints.module(m.slug)));
      if (request === latest.current) dispatch({ type: 'loaded', modules: details });
    } catch (error) {
      if (request === latest.current) dispatch({ type: 'failed', error });
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [pathname, refresh]);

  const value = useMemo(() => ({ ...state, refresh }), [state, refresh]);
  return <CurriculumContext.Provider value={value}>{children}</CurriculumContext.Provider>;
}

export function useCurriculum() {
  const ctx = useContext(CurriculumContext);
  if (!ctx) throw new Error('useCurriculum must be used inside <CurriculumProvider>');
  return ctx;
}
