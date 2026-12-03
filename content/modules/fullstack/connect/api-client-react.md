# Connecting React to your API

Now the two halves meet. Keep every request going through one small module.

## Mental model

The API client is the **single front door** between your React house and the server. Everything goes through it, so headers, cookies and error handling are defined once.

## One function

```js
export async function api(path, { method = 'GET', body } = {}) {
  const res = await fetch(path, {
    method,
    credentials: 'include',
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.error?.message ?? `HTTP ${res.status}`);
  return data;
}

export const notesApi = {
  list: () => api('/api/notes'),
  create: (note) => api('/api/notes', { method: 'POST', body: note }),
  remove: (id) => api(`/api/notes/${id}`, { method: 'DELETE' }),
};
```

## Proxy in development

```js
server: { proxy: { '/api': 'http://localhost:3000' } }
```

## After writing

Either refetch, or update local state with the server's response. **Optimistic updates** change the UI first and roll back on failure.

## Always show

Loading, error with retry, empty state, and disabled buttons while saving.

Read `client/src/api/client.js` in this app for a fuller version.

## Common mistakes

- `fetch` calls scattered through components.
- Hard-coded `http://localhost` URLs that break in production.
- Parsing JSON from a 204 response.
- Updating the UI as if the request succeeded when it failed.
- Ignoring the server's error message.

## Interview questions

**1. Why centralise API calls?**
One place for base URL, credentials, parsing and errors.

**2. What is a dev proxy for?**
To forward API requests so the browser sees one origin during development.

**3. What is an optimistic update?**
Updating the UI before the server confirms, with rollback on failure.

**4. How send cookies with fetch?**
Set credentials to include (needed cross-origin).

**5. Why handle 204 separately?**
It has no body to parse.

## Key points

- One client module.
- Relative `/api` paths plus a proxy.
- Throw on non-OK.
- Reflect server truth after writes.
