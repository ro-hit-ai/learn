import { useState } from 'react';

// Shared layout for the login and register pages.
export default function AuthForm({ title, fields, submitLabel, onSubmit, footer }) {
  const [values, setValues] = useState(Object.fromEntries(fields.map((f) => [f.name, ''])));
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await onSubmit(values);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <form onSubmit={handleSubmit} className="card w-full max-w-sm space-y-4 p-6" noValidate>
        <div className="flex items-center gap-2">
          <img src="/favicon.svg" alt="" className="h-8 w-8" />
          <h1 className="text-xl font-bold">{title}</h1>
        </div>
        {fields.map((f) => (
          <label key={f.name} className="block">
            <span className="label">{f.label}</span>
            <input className="input" type={f.type ?? 'text'} name={f.name} autoComplete={f.autoComplete}
              value={values[f.name]} required minLength={f.minLength}
              onChange={(e) => setValues((v) => ({ ...v, [f.name]: e.target.value }))} />
            {f.help && <span className="mt-1 block text-xs muted">{f.help}</span>}
          </label>
        ))}
        {error && <p className="rounded-lg bg-red-50 p-2 text-sm text-red-700 dark:bg-red-950/50 dark:text-red-300" role="alert">{error}</p>}
        <button className="btn-primary w-full py-2" disabled={busy}>{busy ? 'Please wait...' : submitLabel}</button>
        <p className="text-center text-sm muted">{footer}</p>
      </form>
    </div>
  );
}

