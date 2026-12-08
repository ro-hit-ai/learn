import { createContext, useCallback, useContext, useMemo, useReducer } from 'react';
import Toast from '../components/Toast.jsx';

const ToastContext = createContext(null);
let nextId = 1;

function reducer(toasts, action) {
  switch (action.type) {
    case 'add':
      return [...toasts, action.toast].slice(-4);
    case 'remove':
      return toasts.filter((t) => t.id !== action.id);
    default:
      return toasts;
  }
}

export function ToastProvider({ children }) {
  const [toasts, dispatch] = useReducer(reducer, []);

  const dismiss = useCallback((id) => dispatch({ type: 'remove', id }), []);
  // type: 'success' | 'error' | 'info'
  const toast = useCallback(
    (message, type = 'info') => {
      const id = nextId++;
      dispatch({ type: 'add', toast: { id, message, type } });
      setTimeout(() => dismiss(id), type === 'error' ? 6000 : 3500);
    },
    [dismiss],
  );

  const value = useMemo(() => ({ toast }), [toast]);
  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="fixed bottom-20 right-4 z-50 flex w-80 flex-col gap-2" aria-live="polite">
        {toasts.map((t) => (
          <Toast key={t.id} {...t} onClose={() => dismiss(t.id)} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside <ToastProvider>');
  return ctx.toast;
}
