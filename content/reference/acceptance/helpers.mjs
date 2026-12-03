// Shared helpers for the acceptance tests. Copy into your project's acceptance/ folder.
import assert from 'node:assert/strict';

export const BASE = process.env.BASE_URL ?? 'http://localhost:4000';

// A tiny HTTP client that remembers cookies, so each client is "one browser".
export function client() {
  let cookie = '';
  return async function call(path, { method = 'GET', body, raw, headers = {} } = {}) {
    const hasBody = body !== undefined || raw !== undefined;
    const res = await fetch(BASE + path, {
      method,
      headers: { ...(hasBody ? { 'Content-Type': 'application/json' } : {}), ...(cookie ? { Cookie: cookie } : {}), ...headers },
      body: raw ?? (body !== undefined ? JSON.stringify(body) : undefined),
    });
    const set = res.headers.getSetCookie();
    if (set.length) cookie = set.map((c) => c.split(';')[0]).join('; ');
    const text = await res.text();
    let data = null;
    try { data = text ? JSON.parse(text) : null; } catch { data = text; }
    return { status: res.status, data, setCookie: set, headers: res.headers };
  };
}

export const unique = () => `u${Date.now()}${Math.random().toString(36).slice(2, 8)}@test.dev`;

export async function signUp(call, { name = 'Tester', email = unique(), password = 'password123' } = {}) {
  const res = await call('/api/auth/register', { method: 'POST', body: { name, email, password } });
  assert.equal(res.status, 201, `register failed: ${JSON.stringify(res.data)}`);
  return { email, password, user: res.data.user, res };
}
