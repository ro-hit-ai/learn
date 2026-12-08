import { useCallback, useEffect, useRef, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import CodeEditor from '../components/CodeEditor.jsx';
import JsRunner from '../components/JsRunner.jsx';
import SandpackPlayground from '../components/SandpackPlayground.jsx';
import SegmentedControl from '../components/SegmentedControl.jsx';
import FontSizeControl from '../components/FontSizeControl.jsx';
import Icon from '../components/Icon.jsx';
import StudyBuddy from '../components/StudyBuddy.jsx';
import ErrorCoach from '../components/ErrorCoach.jsx';
import { react } from '../lib/assistant.js';
import { runJs } from '../lib/runJs.js';
import { SCRATCHPAD_TIPS, tipOfTheDay } from '../lib/studyBuddy.js';
import { EDITOR_SIZE, useStoredNumber } from '../lib/storedNumber.js';
import { hasUnsavedWork, loadScratch, loadSnippets, newDraft, storeScratch, storeSnippets, upsertSnippet } from '../lib/snippets.js';

const KINDS = [
  { value: 'js', label: 'JavaScript' },
  { value: 'react', label: 'React' },
];
const kindLabel = Object.fromEntries(KINDS.map((k) => [k.value, k.label]));

// A free playground, not tied to any lesson. Everything is kept in this browser.
export default function ScratchpadPage() {
  const { user } = useAuth();
  const userId = user?._id ?? user?.id ?? 'me';
  const toast = useToast();
  const { focus } = useOutletContext() ?? {};
  const [scratch, setScratch] = useState(() => loadScratch(userId));
  const [snippets, setSnippets] = useState(() => loadSnippets(userId));
  const { kind } = scratch;
  const draft = scratch[kind];
  const [output, setOutput] = useState(null);
  const [running, setRunning] = useState(false);
  // The error the coach explains. null when there is none or it was closed.
  const [coached, setCoached] = useState(null);
  const [runSignal, setRunSignal] = useState(0);
  const [editorSize, setEditorSize] = useStoredNumber(EDITOR_SIZE.key, EDITOR_SIZE);
  // Sandpack owns its files while you edit; it gets new ones only when it is remounted.
  const [sandpack, setSandpack] = useState(() => ({ key: 0, files: { '/App.js': scratch.react.code } }));
  const showInSandpack = (code) => setSandpack((s) => ({ key: s.key + 1, files: { '/App.js': code } }));

  useEffect(() => { storeScratch(userId, scratch); }, [userId, scratch]);

  const patchDraft = useCallback((target, patch) => setScratch((s) => ({ ...s, [target]: { ...s[target], ...patch } })), []);
  const onReactChange = useCallback((files) => patchDraft('react', { code: files['/App.js'] }), [patchDraft]);

  function switchKind(next) {
    if (next === 'react') showInSandpack(scratch.react.code);
    setCoached(null);
    setScratch((s) => ({ ...s, kind: next }));
  }

  async function run() {
    if (kind === 'react') {
      setRunSignal((n) => n + 1);
      return;
    }
    setRunning(true);
    const result = await runJs({ code: draft.code });
    setOutput(result);
    setRunning(false);
    setCoached(result.error ?? null);
    if (result.error) react('error');
  }

  // Sandpack recompiles as you type, so wait until an error has stayed for a moment.
  const reactTimer = useRef(null);
  const onReactError = useCallback((message) => {
    clearTimeout(reactTimer.current);
    if (!message) {
      setCoached(null);
      return;
    }
    reactTimer.current = setTimeout(() => {
      setCoached(message);
      react('error');
    }, 1500);
  }, []);
  useEffect(() => () => clearTimeout(reactTimer.current), []);

  const runRef = useRef(run);
  runRef.current = run;
  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && !e.target.closest?.('.monaco-editor')) {
        e.preventDefault();
        runRef.current();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  function keep(list) {
    setSnippets(list);
    if (storeSnippets(userId, list)) return true;
    toast('This browser would not save it (storage is full or turned off).', 'error');
    return false;
  }

  function save(asNew) {
    const { snippet, list } = upsertSnippet(snippets, kind, draft, { asNew });
    if (keep(list)) toast(`Saved "${snippet.name}"`, 'success');
    patchDraft(kind, { id: snippet.id, name: snippet.name });
  }

  const mayReplace = (target) =>
    !hasUnsavedWork(snippets, target, scratch[target]) || window.confirm('Your current code is not saved as a snippet. Replace it?');

  function open(next, target) {
    if (!mayReplace(target)) return;
    setScratch((s) => ({ ...s, kind: target, [target]: next }));
    setOutput(null);
    setCoached(null);
    if (target === 'react') showInSandpack(next.code);
  }

  function remove(snippet) {
    if (!window.confirm(`Delete "${snippet.name}"? This cannot be undone.`)) return;
    keep(snippets.filter((s) => s.id !== snippet.id));
  }

  return (
    <div style={{ '--editor-size': `${editorSize}px` }}
      className={`mx-auto flex max-w-[1600px] flex-col gap-4 ${focus ? '' : 'lg:h-[calc(100vh-var(--spacing-header)-4rem)]'}`}>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="mr-auto text-2xl font-bold">Scratchpad</h1>
        <SegmentedControl label="Language" options={KINDS} value={kind} onChange={switchKind} />
      </div>

      <div className="card flex flex-wrap items-center gap-2 p-2">
        <input className="input min-w-0 flex-1 basis-full sm:max-w-64 sm:basis-auto" aria-label="Snippet name" placeholder="Snippet name" value={draft.name}
          onChange={(e) => patchDraft(kind, { name: e.target.value })} />
        <button className="btn-secondary" onClick={() => save(false)}>Save snippet</button>
        {draft.id && <button className="btn-ghost" onClick={() => save(true)}>Save as copy</button>}
        <button className="btn-ghost" onClick={() => open(newDraft(kind), kind)}>New</button>
        <div className="ml-auto flex items-center gap-2">
          <FontSizeControl label="Code" value={editorSize} range={EDITOR_SIZE} onChange={setEditorSize} />
          <button className="btn-primary" onClick={run} title="Ctrl+Enter"><Icon name="play" /> Run</button>
        </div>
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-4 lg:flex-row">
        <div className="flex min-h-0 flex-col gap-4 lg:w-60 lg:shrink-0">
          <section aria-labelledby="snippets-heading" className="card flex max-h-60 min-h-0 flex-col p-3 lg:max-h-none lg:flex-1">
            <h2 id="snippets-heading" className="mb-2 text-sm font-semibold">Saved snippets</h2>
            {snippets.length === 0 ? (
              <p className="text-sm muted">Nothing saved yet. Name your code and choose Save snippet. Snippets stay in this browser only.</p>
            ) : (
              <ul className="min-h-0 space-y-1 overflow-y-auto">
                {snippets.map((s) => (
                  <li key={s.id} className={`flex items-center gap-1 rounded-control ${scratch[s.kind].id === s.id && s.kind === kind ? 'bg-indigo-50 dark:bg-indigo-950/60' : ''}`}>
                    <button className="min-w-0 flex-1 rounded-control px-2 py-1.5 text-left hover:bg-slate-100 dark:hover:bg-slate-800"
                      aria-current={scratch[s.kind].id === s.id && s.kind === kind ? 'true' : undefined}
                      onClick={() => open({ id: s.id, name: s.name, code: s.code }, s.kind)}>
                      <span className="block truncate text-sm">{s.name}</span>
                      <span className="block text-xs muted">{kindLabel[s.kind]}</span>
                    </button>
                    <button className="btn-ghost px-1.5" onClick={() => remove(s)} aria-label={`Delete ${s.name}`}><Icon name="x" /></button>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <StudyBuddy label="Scratchpad tip" tip={tipOfTheDay(SCRATCHPAD_TIPS)} />
        </div>

        <section aria-label="Editor" className="sized-editor flex min-h-[560px] min-w-0 flex-1 flex-col lg:min-h-0">
          {kind === 'js' ? (
            <div className={`grid min-h-0 flex-1 gap-3 ${output || running ? 'grid-rows-[minmax(0,3fr)_minmax(9rem,1fr)]' : 'grid-rows-[minmax(0,1fr)_auto]'}`}>
              <CodeEditor files={{ 'scratch.js': draft.code }} activePath="scratch.js"
                onChange={(_, code) => patchDraft('js', { code })} onRun={run} />
              <JsRunner output={output} running={running} consoleOnly />
            </div>
          ) : (
            <SandpackPlayground key={sandpack.key} files={sandpack.files} onChange={onReactChange} runSignal={runSignal} onError={onReactError} />
          )}
          <ErrorCoach message={coached} onClose={() => setCoached(null)} />
        </section>
      </div>
    </div>
  );
}
