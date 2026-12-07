import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { endpoints } from '../api/client.js';

// All modules with their topics and lessons, shared by the sidebar, dashboard and search.
// Loaded once and kept: pages that change progress call refresh() (a lesson whose status
// changes, an assessment attempt). As a safety net it also reloads on a page change once
// it is more than STALE_MS old.
export const STALE_MS = 5 * 60_000;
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
  const loadedAt = useRef(0);
  const loading = useRef(false);
  const { pathname } = useLocation();

  const refresh = useCallback(async () => {
    const request = ++latest.current; // only the newest request may update the screen
    loading.current = true;
    try {
      const { modules } = await endpoints.modules();
      const details = await Promise.all(modules.map((m) => endpoints.module(m.slug)));
      if (request === latest.current) {
        loadedAt.current = Date.now();
        dispatch({ type: 'loaded', modules: details });
      }
    } catch (error) {
      if (request === latest.current) dispatch({ type: 'failed', error });
    } finally {
      if (request === latest.current) loading.current = false;
    }
  }, []);

  useEffect(() => {
    if (!loading.current && Date.now() - loadedAt.current > STALE_MS) refresh();
  }, [pathname, refresh]);

  const value = useMemo(() => ({ ...state, refresh }), [state, refresh]);
  return <CurriculumContext.Provider value={value}>{children}</CurriculumContext.Provider>;
}

export function useCurriculum() {
  const ctx = useContext(CurriculumContext);
  if (!ctx) throw new Error('useCurriculum must be used inside <CurriculumProvider>');
  return ctx;
}
