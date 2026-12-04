// The Scratchpad's saved snippets and unsaved drafts. They stay in this browser
// (localStorage), kept separately for each account.
const snippetsKey = (userId) => `mern-sprint:snippets:${userId}`;
const draftKey = (userId) => `mern-sprint:scratch:${userId}`;

export const STARTERS = {
  js: "// Try something out, then press Run (Ctrl+Enter).\nconst squares = [1, 2, 3].map((n) => n * n);\nconsole.log(squares);\n",
  react: "import { useState } from 'react';\n\nexport default function App() {\n  const [count, setCount] = useState(0);\n  return <button onClick={() => setCount(count + 1)}>Clicked {count} times</button>;\n}\n",
};
export const newDraft = (kind) => ({ id: null, name: '', code: STARTERS[kind] });

function read(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

// false when the browser refuses (storage full or disabled), so the page can say so.
function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export const loadSnippets = (userId) => {
  const list = read(snippetsKey(userId), []);
  return Array.isArray(list) ? list : [];
};
export const storeSnippets = (userId, list) => write(snippetsKey(userId), list);

export function loadScratch(userId) {
  const saved = read(draftKey(userId), {});
  return { kind: saved.kind === 'react' ? 'react' : 'js', js: saved.js ?? newDraft('js'), react: saved.react ?? newDraft('react') };
}
export const storeScratch = (userId, scratch) => write(draftKey(userId), scratch);

// Saves the draft as a snippet: updates the one it came from, or adds a new one at the top.
export function upsertSnippet(list, kind, draft, { asNew = false, id = crypto.randomUUID(), now = Date.now() } = {}) {
  const existing = !asNew && list.some((s) => s.id === draft.id);
  const snippet = {
    id: existing ? draft.id : id,
    kind,
    name: draft.name.trim() || (kind === 'js' ? 'Untitled script' : 'Untitled component'),
    code: draft.code,
    updatedAt: now,
  };
  return { snippet, list: [snippet, ...list.filter((s) => s.id !== snippet.id)] };
}

// Would replacing the draft throw work away?
export function hasUnsavedWork(list, kind, draft) {
  const saved = list.find((s) => s.id === draft.id);
  return draft.code !== (saved ? saved.code : STARTERS[kind]);
}
