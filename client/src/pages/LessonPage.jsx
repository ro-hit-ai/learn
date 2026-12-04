import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { endpoints } from '../api/client.js';
import { useApi } from '../hooks/useApi.js';
import { useDebouncedCallback } from '../hooks/useDebouncedCallback.js';
import { useToast } from '../context/ToastContext.jsx';
import { useCurriculum } from '../context/CurriculumContext.jsx';
import { runJs } from '../lib/runJs.js';
import { ErrorState, Loading } from '../components/PageState.jsx';
import MarkdownView from '../components/MarkdownView.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import CodeEditor from '../components/CodeEditor.jsx';
import SandpackPlayground from '../components/SandpackPlayground.jsx';
import JsRunner from '../components/JsRunner.jsx';
import LocalLab from '../components/LocalLab.jsx';
import AssignmentPanel from '../components/AssignmentPanel.jsx';
import Icon from '../components/Icon.jsx';
import { saveLastLesson } from '../lib/moduleProgress.js';

const TABS = ['theory', 'examples', 'resources', 'assignment', 'notes'];
const AUTOSAVE_MS = 2000;

export default function LessonPage() {
  const { slug } = useParams();
  const { data, loading, error, reload, setData } = useApi(() => endpoints.lesson(slug), [slug]);
  if (loading && !data) return <Loading />;
  if (error) return <ErrorState error={error} onRetry={reload} />;
  // key={slug}: going to the next lesson resets all local state.
  return <LessonView key={slug} data={data} setData={setData} />;
}

function Check({ done, label }) {
  return (
    <span className={`inline-flex items-center gap-1 text-xs ${done ? 'text-emerald-600 dark:text-emerald-400' : 'muted'}`}>
      <span className={`flex h-4 w-4 items-center justify-center rounded-full ${done ? 'bg-emerald-500 text-white' : 'border border-slate-300 dark:border-slate-600'}`}>
        {done && <Icon name="check" className="h-3 w-3" />}
      </span>
      {label}
    </span>
  );
}

function LessonView({ data, setData }) {
  const toast = useToast();
  const { lesson, progress, module: mod, topic, prev, next } = data;
  const { practice } = lesson;
  const starter = practice.starterFiles;

  useEffect(() => saveLastLesson(mod.slug, lesson.slug), [mod.slug, lesson.slug]);

  const [tab, setTab] = useState('theory');
  const [files, setFiles] = useState(() => data.savedCode ?? starter);
  // Sandpack owns its files while you edit; it only receives files on mount and on reset.
  const [sandpackFiles, setSandpackFiles] = useState(files);
  const [activePath, setActivePath] = useState(() => Object.keys(starter)[0]);
  const [editorKey, setEditorKey] = useState(0);
  const [runSignal, setRunSignal] = useState(0);
  const [output, setOutput] = useState(null);
  const [running, setRunning] = useState(false);
  const [hintsShown, setHintsShown] = useState(0);
  const [notes, setNotes] = useState(progress.notes);
  const [saveState, setSaveState] = useState('saved');

  // When this lesson's status changes, refresh the sidebar's ticks and percentages.
  const { refresh: refreshCurriculum } = useCurriculum();
  const lastStatus = useRef(progress.status);
  useEffect(() => {
    if (lastStatus.current === progress.status) return;
    lastStatus.current = progress.status;
    refreshCurriculum();
  }, [progress.status, refreshCurriculum]);

  const setProgress = useCallback((p) => setData((d) => ({ ...d, progress: p })), [setData]);

  const saveProgress = useCallback(
    async (patch) => {
      try {
        const res = await endpoints.saveProgress(lesson.slug, patch);
        setProgress(res.progress);
        return true;
      } catch (err) {
        toast(`Could not save: ${err.message}`, 'error');
        return false;
      }
    },
    [lesson.slug, setProgress, toast],
  );

  // Autosave code and notes a couple of seconds after you stop typing.
  const [saveCode] = useDebouncedCallback(async (f) => {
    setSaveState((await saveProgress({ savedCode: f })) ? 'saved' : 'error');
  }, AUTOSAVE_MS);
  const [saveNotes] = useDebouncedCallback(async (n) => {
    setSaveState((await saveProgress({ notes: n })) ? 'saved' : 'error');
  }, 1500);

  const onFilesChange = useCallback((nextFiles) => {
    setFiles(nextFiles);
    setSaveState('saving');
    saveCode(nextFiles);
  }, [saveCode]);

  const markPracticeRun = () => {
    if (!progress.practiceRun) saveProgress({ practiceRun: true });
  };

  async function run() {
    if (practice.mode === 'local-lab') {
      toast('This is a Local Lab: run the commands in your own terminal.', 'info');
      return;
    }
    markPracticeRun();
    if (practice.mode === 'sandpack') {
      setRunSignal((n) => n + 1);
      return;
    }
    setRunning(true);
    const code = Object.values(files).join('\n;\n');
    setOutput(await runJs({ code, tests: practice.tests }));
    setRunning(false);
  }

  // Ctrl/Cmd+Enter runs the code from anywhere on the page.
  // (Inside Monaco the editor handles it itself, see CodeEditor.)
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

  function reset() {
    if (!window.confirm('Reset the code to the starter files? Your changes will be lost.')) return;
    setFiles(starter);
    setSandpackFiles(starter);
    setActivePath(Object.keys(starter)[0]);
    setEditorKey((k) => k + 1);
    setOutput(null);
    saveProgress({ savedCode: starter });
  }

  const hints = lesson.assignment.hints ?? [];
  function showHint() {
    setTab('assignment');
    if (!hints.length) toast('This assignment has no hints.', 'info');
    else setHintsShown((h) => Math.min(h + 1, hints.length));
  }

  function toggleStep(i) {
    const stepsDone = progress.stepsDone.includes(i) ? progress.stepsDone.filter((x) => x !== i) : [...progress.stepsDone, i];
    setProgress({ ...progress, stepsDone }); // update the UI right away
    saveProgress({ stepsDone });
  }

  return (
    <div className="mx-auto flex max-w-[1600px] flex-col gap-4 lg:h-[calc(100vh-var(--spacing-header)-4rem)]">
      {/* Header */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <div className="flex-1">
          <p className="text-sm muted">
            <Link className="hover:underline" to={`/modules/${mod.slug}`}>{mod.title}</Link> / {topic.title}
          </p>
          <h1 className="text-2xl font-bold">{lesson.title}</h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Check done={progress.theoryRead} label="Theory" />
          <Check done={progress.practiceRun} label="Practice" />
          <Check done={progress.assignmentSubmitted} label="Assignment" />
          <StatusBadge status={progress.status} />
          {progress.testedOut && <span className="text-xs muted">Tested out</span>}
        </div>
      </div>

      <div className="grid min-h-0 flex-1 gap-4 lg:grid-cols-2">
        {/* Left: reading panel */}
        <section className="card flex min-h-0 flex-col">
          <div className="flex gap-1 overflow-x-auto border-b border-slate-200 px-3 pt-2 dark:border-slate-800" role="tablist">
            {TABS.map((t) => (
              <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)}
                className={`border-b-2 px-3 py-2 text-sm font-medium capitalize ${tab === t
                  ? 'border-indigo-600 text-indigo-700 dark:text-indigo-300' : 'border-transparent muted hover:text-slate-900 dark:hover:text-white'}`}>
                {t}
              </button>
            ))}
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto p-5">
            {tab === 'theory' && (
              <div className="space-y-6">
                {lesson.objectives?.length > 0 && (
                  <div className="rounded-lg bg-indigo-50 p-4 text-sm dark:bg-indigo-950/40">
                    <p className="mb-1 font-semibold">By the end you can:</p>
                    <ul className="list-disc pl-5">{lesson.objectives.map((o) => <li key={o}>{o}</li>)}</ul>
                    {lesson.estMinutes && <p className="mt-2 text-xs muted">About {lesson.estMinutes} minutes</p>}
                  </div>
                )}
                <MarkdownView>{lesson.theoryMd}</MarkdownView>
                {!progress.theoryRead && (
                  <button className="btn-primary" onClick={() => saveProgress({ theoryRead: true })}>
                    <Icon name="check" /> I've read the theory
                  </button>
                )}
              </div>
            )}
            {tab === 'examples' && (
              <div className="space-y-8">
                {lesson.examples.length === 0 && <p className="muted">No examples for this lesson.</p>}
                {lesson.examples.map((ex) => (
                  <div key={ex.title}>
                    <h3 className="mb-2 font-semibold">{ex.title}</h3>
                    <MarkdownView>{'```' + ex.language + '\n' + ex.code + '\n```'}</MarkdownView>
                    {ex.explanation && <MarkdownView compact className="mt-2">{ex.explanation}</MarkdownView>}
                  </div>
                ))}
              </div>
            )}
            {tab === 'resources' && (
              <ul className="space-y-2">
                {lesson.resources.length === 0 && <p className="muted">No extra resources.</p>}
                {lesson.resources.map((r) => (
                  <li key={r.url}>
                    <a className="inline-flex items-center gap-1 text-indigo-600 hover:underline dark:text-indigo-400" href={r.url} target="_blank" rel="noreferrer">
                      {r.title} <Icon name="external" className="h-3.5 w-3.5" />
                    </a>
                  </li>
                ))}
              </ul>
            )}
            {tab === 'assignment' && (
              <AssignmentPanel
                slug={lesson.slug}
                assignment={lesson.assignment}
                progress={progress}
                lastSubmission={data.lastSubmission}
                hintsShown={hintsShown}
                onShowHint={showHint}
                onSubmitted={(res) => setData((d) => ({
                  ...d, progress: res.progress, lastSubmission: res.submission, lesson: { ...d.lesson, assignment: res.assignment },
                }))}
              />
            )}
            {tab === 'notes' && (
              <div className="space-y-2">
                <p className="text-sm muted">Explain-back: what did you learn, and what confused you? Saved automatically.</p>
                <textarea className="input min-h-80 font-mono" value={notes}
                  onChange={(e) => { setNotes(e.target.value); setSaveState('saving'); saveNotes(e.target.value); }}
                  placeholder={'What I learned:\n\nWhat confused me:\n\nErrors I hit (and the fix):'} />
                <p className="text-xs muted">{saveState === 'saving' ? 'Saving...' : saveState === 'error' ? 'Not saved' : 'Saved'}</p>
              </div>
            )}
          </div>
        </section>

        {/* Right: practice panel */}
        <section className="flex min-h-[600px] flex-col gap-3 lg:min-h-0 lg:overflow-y-auto">
          {practice.mode !== 'local-lab' && (
            <details className="card px-4 py-2 text-sm" open>
              <summary className="cursor-pointer font-semibold">Practice</summary>
              <MarkdownView compact className="mt-2">{practice.prompt}</MarkdownView>
            </details>
          )}
          <div className="min-h-0 flex-1">
            {practice.mode === 'sandpack' && (
              <SandpackPlayground key={editorKey} files={sandpackFiles} tests={practice.tests} onChange={onFilesChange} runSignal={runSignal} />
            )}
            {practice.mode === 'js-worker' && (
              <div className="grid h-full min-h-0 grid-rows-[minmax(280px,1fr)_200px] gap-3">
                <CodeEditor key={editorKey} files={files} activePath={activePath} onSelect={setActivePath}
                  onChange={(path, code) => onFilesChange({ ...files, [path]: code })} onRun={run} />
                <JsRunner output={output} running={running} />
              </div>
            )}
            {practice.mode === 'local-lab' && (
              <div className="card h-full p-4">
                <LocalLab practice={practice} stepsDone={progress.stepsDone} onToggle={toggleStep} />
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Footer bar */}
      <div className="card flex flex-wrap items-center gap-2 p-2">
        <button className="btn-secondary" onClick={() => saveProgress({ theoryRead: !progress.theoryRead })}>
          <Icon name="check" /> {progress.theoryRead ? 'Theory read' : 'Mark theory read'}
        </button>
        {practice.mode !== 'local-lab' && (
          <>
            <button className="btn-primary" onClick={run} title="Ctrl+Enter"><Icon name="play" /> Run <kbd className="hidden text-xs opacity-70 sm:inline">Ctrl+Enter</kbd></button>
            <button className="btn-secondary" onClick={reset}><Icon name="reset" /> Reset code</button>
            <span className="text-xs muted">{saveState === 'saving' ? 'Saving...' : saveState === 'error' ? 'Not saved' : 'All changes saved'}</span>
          </>
        )}
        <button className="btn-secondary" onClick={showHint}><Icon name="bulb" /> Show hint</button>
        <div className="ml-auto flex gap-2">
          {prev && <Link className="btn-ghost" to={`/lessons/${prev.slug}`}><Icon name="chevronLeft" /> Previous</Link>}
          {next ? (
            <Link className="btn-primary" to={`/lessons/${next.slug}`}>Next lesson <Icon name="chevronRight" /></Link>
          ) : (
            <Link className="btn-secondary" to={`/modules/${mod.slug}`}>Back to module</Link>
          )}
        </div>
      </div>
    </div>
  );
}
