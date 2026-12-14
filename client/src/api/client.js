const BASE = import.meta.env.VITE_API_URL || '';

export class ApiError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

let onUnauthorized = () => {};
export function setUnauthorizedHandler(fn) {
  onUnauthorized = fn;
}

// Every request goes through here: JSON in, JSON out, cookies included,
// and errors turned into ApiError using the server's { error: { code, message } } shape.
export async function api(path, { method = 'GET', body } = {}) {
  let res;
  try {
    res = await fetch(BASE + path, {
      method,
      credentials: 'include',
      headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, 'NETWORK', 'Cannot reach the server. Is it running?');
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const e = data?.error;
    // No JSON error body on a 5xx means the API itself didn't answer (in dev, Vite's proxy replies instead).
    if (!e && res.status >= 500) {
      throw new ApiError(res.status, 'API_DOWN', 'The API server is not responding. Start it with npm run dev.');
    }
    const err = new ApiError(res.status, e?.code ?? `HTTP_${res.status}`, e?.message ?? res.statusText, e?.details);
    if (res.status === 401 && !path.startsWith('/api/auth/')) onUnauthorized();
    throw err;
  }
  return data;
}

const tz = () => new Date().getTimezoneOffset();
const enc = encodeURIComponent;

export const endpoints = {
  health: () => api('/api/health'),
  me: () => api('/api/auth/me'),
  login: (body) => api('/api/auth/login', { method: 'POST', body }),
  register: (body) => api('/api/auth/register', { method: 'POST', body }),
  logout: () => api('/api/auth/logout', { method: 'POST' }),

  modules: () => api('/api/modules'),
  module: (slug) => api(`/api/modules/${enc(slug)}`),

  // With a track, Previous/Next of a lesson that track's plan borrows follow the plan, not the lesson's own module.
  lesson: (slug, track) => api(`/api/lessons/${enc(slug)}${track ? `?track=${enc(track)}` : ''}`),
  setReviewLater: (slug, reviewLater) => api(`/api/lessons/${enc(slug)}/review-later`, { method: 'PUT', body: { reviewLater } }),
  saveProgress: (slug, body) => api(`/api/lessons/${enc(slug)}/progress`, { method: 'PATCH', body }),
  submitAssignment: (slug, body) => api(`/api/lessons/${enc(slug)}/submit`, { method: 'POST', body }),

  assessment: (id) => api(`/api/assessments/${enc(id)}`),
  submitAttempt: (id, answers) => api(`/api/assessments/${enc(id)}/attempt`, { method: 'POST', body: { answers } }),
  attempts: (id) => api(`/api/assessments/${enc(id)}/attempts`),
  attempt: (id, attemptId) => api(`/api/assessments/${enc(id)}/attempts/${enc(attemptId)}`),

  // Each track has its own plan. Without a track the server uses the Web plan.
  plan: (track = 'core') => api(`/api/plan?tz=${tz()}&track=${enc(track)}`),
  checkDay: (day, checked, track = 'core') => api(`/api/plan/${day}?track=${enc(track)}`, { method: 'PATCH', body: { checked } }),
  review: () => api('/api/review'),
  answerReview: (id, answers) => api(`/api/review/${enc(id)}/answer`, { method: 'POST', body: { answers } }),
  // With a track, lesson counts and study time cover only that track. The streak is always overall.
  stats: (track) => api(`/api/stats?tz=${tz()}${track ? `&track=${enc(track)}` : ''}`),

  project: (slug) => api(`/api/projects/${enc(slug)}`),
  saveProject: (slug, body) => api(`/api/projects/${enc(slug)}`, { method: 'PUT', body }),
  notes: () => api('/api/notes'),
};
