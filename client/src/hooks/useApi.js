import { useCallback, useEffect, useReducer, useState } from 'react';

function reducer(state, action) {
  switch (action.type) {
    case 'start':
      return { ...state, loading: true, error: null };
    case 'success':
      return { data: action.data, loading: false, error: null };
    case 'error':
      return { ...state, loading: false, error: action.error };
    case 'set':
      return { ...state, data: typeof action.data === 'function' ? action.data(state.data) : action.data };
    default:
      return state;
  }
}

// Loads data when the component mounts (and when deps change).
// Returns { data, loading, error, reload, setData }.
export function useApi(fetcher, deps = []) {
  const [state, dispatch] = useReducer(reducer, { data: null, loading: true, error: null });
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false; // ignore answers that arrive after we navigated away
    dispatch({ type: 'start' });
    fetcher()
      .then((data) => !cancelled && dispatch({ type: 'success', data }))
      .catch((error) => !cancelled && dispatch({ type: 'error', error }));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, reloadKey]);

  const reload = useCallback(() => setReloadKey((k) => k + 1), []);
  const setData = useCallback((data) => dispatch({ type: 'set', data }), []);
  return { ...state, reload, setData };
}
