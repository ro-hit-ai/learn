import { useEffect, useState } from 'react';
import { endpoints } from '../api/client.js';

// Checks the API and the database once, so we can explain problems before you even type.
function useServerStatus() {
  const [status, setStatus] = useState('checking'); // checking | ok | api-down | db-down
  useEffect(() => {
    let cancelled = false;
    endpoints
      .health()
      .then((h) => !cancelled && setStatus(h.db === 'up' ? 'ok' : 'db-down'))
      .catch(() => !cancelled && setStatus('api-down'));
    return () => {
      cancelled = true;
    };
  }, []);
  return status;
}

const statusMessage = {
  'api-down': 'The API server is not running. Start everything with npm run dev in the mern-sprint folder.',
  'db-down': 'The API is running but cannot reach MongoDB. npm run dev starts a local database for you; or check MONGO_URL in server/.env.',
};

// Shared layout for the login and register pages.
// fields: [{ name, label, type?, autoComplete?, help?, validate?: (value) => errorMessage | null }]
export default function AuthForm({ title, subtitle, fields, submitLabel, onSubmit, footer }) {
  const [values, setValues] = useState(() => Object.fromEntries(fields.map((f) => [f.name, ''])));
  const [fieldErrors, setFieldErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const serverStatus = useServerStatus();

  const validateField = (f, value) => f.validate?.(value) ?? null;

  function validateAll() {
    const errors = {};
    for (const f of fields) {
      const msg = validateField(f, values[f.name]);
      if (msg) errors[f.name] = msg;
    }
    return errors;
  }

  function handleChange(f, value) {
    setValues((v) => ({ ...v, [f.name]: value }));
    // Re-check a field as you fix it, but only after you've left it once (no nagging while typing).
    if (touched[f.name]) setFieldErrors((e) => ({ ...e, [f.name]: validateField(f, value) }));
  }

  function handleBlur(f) {
    setTouched((t) => ({ ...t, [f.name]: true }));
    setFieldErrors((e) => ({ ...e, [f.name]: validateField(f, values[f.name]) }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError('');
    const errors = validateAll();
    setFieldErrors(errors);
    setTouched(Object.fromEntries(fields.map((f) => [f.name, true])));
    if (Object.keys(errors).length) {
      document.querySelector(`[name="${Object.keys(errors)[0]}"]`)?.focus();
      return;
    }

    setBusy(true);
    try {
      await onSubmit(values);
    } catch (err) {
      // Server-side field errors (e.g. "email already registered") go next to their input.
      if (err.details?.fields) setFieldErrors((fe) => ({ ...fe, ...err.details.fields }));
      setFormError(err.message);
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-sm space-y-4">
        {statusMessage[serverStatus] && (
          <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-100" role="alert">
            <strong>Can't sign in right now.</strong> {statusMessage[serverStatus]}
          </div>
        )}

        <form onSubmit={handleSubmit} className="card space-y-4 p-6" noValidate>
          <div>
            <div className="flex items-center gap-2">
              <img src="/favicon.svg" alt="" className="h-8 w-8" />
              <h1 className="text-xl font-bold">{title}</h1>
            </div>
            {subtitle && <p className="mt-1 text-sm muted">{subtitle}</p>}
          </div>

          {fields.map((f, i) => {
            const error = fieldErrors[f.name];
            const isPassword = f.type === 'password';
            const id = `field-${f.name}`;
            return (
              <div key={f.name}>
                <label htmlFor={id} className="label">{f.label}</label>
                <div className="relative">
                  <input
                    id={id}
                    className={`input ${isPassword ? 'pr-16' : ''} ${error ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20' : ''}`}
                    type={isPassword && showPassword ? 'text' : f.type ?? 'text'}
                    name={f.name}
                    autoComplete={f.autoComplete}
                    autoFocus={i === 0}
                    value={values[f.name]}
                    aria-invalid={Boolean(error)}
                    aria-describedby={error ? `${id}-error` : f.help ? `${id}-help` : undefined}
                    onChange={(e) => handleChange(f, e.target.value)}
                    onBlur={() => handleBlur(f)}
                  />
                  {isPassword && (
                    <button type="button" onClick={() => setShowPassword((s) => !s)}
                      className="absolute inset-y-0 right-2 my-auto h-7 rounded px-2 text-xs font-medium text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}>
                      {showPassword ? 'Hide' : 'Show'}
                    </button>
                  )}
                </div>
                {error ? (
                  <p id={`${id}-error`} className="mt-1 text-xs text-red-600 dark:text-red-400">{error}</p>
                ) : (
                  f.help && <p id={`${id}-help`} className="mt-1 text-xs muted">{f.help}</p>
                )}
              </div>
            );
          })}

          {formError && (
            <p className="rounded-lg bg-red-50 p-2 text-sm text-red-700 dark:bg-red-950/50 dark:text-red-300" role="alert">{formError}</p>
          )}

          <button className="btn-primary w-full py-2" disabled={busy}>
            {busy && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />}
            {busy ? 'Please wait...' : submitLabel}
          </button>
          <p className="text-center text-sm muted">{footer}</p>
        </form>
      </div>
    </div>
  );
}

// Shared validation rules (they match the server's zod schemas).
export const rules = {
  required: (label) => (v) => (v.trim() ? null : `${label} is required`),
  email: (v) => (!v.trim() ? 'Email is required' : /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) ? null : 'Enter a valid email, like you@example.com'),
  newPassword: (v) => (v.length >= 8 ? null : `Password must be at least 8 characters (${v.length}/8)`),
};
