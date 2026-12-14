import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useOutletContext, useParams } from 'react-router-dom';
import { endpoints } from '../api/client.js';
import { useApi } from '../hooks/useApi.js';
import { useDebouncedCallback } from '../hooks/useDebouncedCallback.js';
import { useToast } from '../context/ToastContext.jsx';
import { useCurriculum } from '../context/CurriculumContext.jsx';
import { useTrack } from '../context/TrackContext.jsx';
import { trackTitle } from '../lib/track.js';
import { runJs } from '../lib/runJs.js';
import { runPython } from '../lib/runPython.js';
import PythonStatus from '../components/PythonStatus.jsx';
import { ErrorState, Loading } from '../components/PageState.jsx';
import MarkdownView from '../components/MarkdownView.jsx';
import ReviewLaterBadge from '../components/ReviewLaterBadge.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import CodeEditor from '../components/CodeEditor.jsx';
import SandpackPlayground from '../components/SandpackPlayground.jsx';
import JsRunner from '../components/JsRunner.jsx';
import LocalLab from '../components/LocalLab.jsx';
import AssignmentPanel from '../components/AssignmentPanel.jsx';
import Icon from '../components/Icon.jsx';
import { saveLastLesson } from '../lib/moduleProgress.js';
import Splitter from '../components/Splitter.jsx';
import TabList, { panelId, tabId } from '../components/TabList.jsx';
import FontSizeControl from '../components/FontSizeControl.jsx';
import PracticeBar from '../components/PracticeBar.jsx';
import { useWideScreen } from '../hooks/useMediaQuery.js';
import { EDITOR_SIZE, READING, THEORY_SIZE, useStoredNumber } from '../lib/storedNumber.js';

const TABS = ['theory', 'examples', 'resources', 'assignment', 'notes'];
const AUTOSAVE_MS = 2000;
const SAVE_TEXT = { saving: 'Saving...', error: 'Not saved', saved: 'All changes saved' };
// Escape leaves Focus mode, except where Escape already means something.
const KEEPS_ESCAPE = '.monaco-editor, .cm-editor, input, textarea, [role=dialog]';

export default function LessonPage() {
  const { slug } = useParams();
  const { track } = useTrack();
  // The track decides Previous/Next for lessons its plan borrows from another track.
  const { data, loading, error, reload, setData } = useApi(() => endpoints.lesson(slug, track), [slug, track]);
  if (loading && !data) return <Loading />;
  if (error) return <ErrorState error={error} onRetry={reload} />;
  // key={slug}: going to the next lesson resets all local state.
  return <LessonView key={slug} data={data} setData={setData} />;
}

function Check({ done, label }) {
  return (
    <span className={`inline-flex items-center gap-1 text-xs ${done ? 'text-emerald-800 dark:text-emerald-300' : 'muted'}`}>
      <span className={`flex h-4 w-4 items-center justify-center rounded-full ${done ? 'bg-emerald-700 text-white dark:bg-emerald-500' : 'border border-slate-300 dark:border-slate-600'}`}>
        {done && <Icon name="check" className="h-3 w-3" />}
      </span>
      {label}
    </span>
  );
}

function LessonView({ data, setData }) {
  const toast = useToast();
  const { lesson, progress, module: mod, topic, prev, next } = data;
  const { track } = useTrack();
  // A lesson this track's plan borrows (the AI plan's Terminal and Git lessons): point back to the plan, not to the other course.
  const borrowed = Boolean(mod.track) && mod.track !== track;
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
  const [pyStatus, setPyStatus] = useState(null);
  const [hintsShown, setHintsShown] = useState(0);
  const [notes, setNotes] = useState(progress.notes);
  const [saveState, setSaveState] = useState('saved');
  const { focus, setFocus } = useOutletContext();
  const wide = useWideScreen();
  const [readingWidth, setReadingWidth] = useStoredNumber(READING.key, READING);
  const [theorySize, setTheorySize] = useStoredNumber(THEORY_SIZE.key, THEORY_SIZE);
  const [editorSize, setEditorSize] = useStoredNumber(EDITOR_SIZE.key, EDITOR_SIZE);
  const panes = useRef(null);
  const hasEditor = practice.mode !== 'local-lab';

  // When this lesson's status changes, refresh the sidebar's ticks and percentages.
  const { refresh: refreshCurriculum } = useCurriculum();
  const lastStatus = useRef(progress.status);
  useEffect(() => {
    if (lastStatus.current === progress.status) return;
    lastStatus.current = progress.status;
    refreshCurriculum();
  }, [progress.status, refreshCurriculum]);

  async function toggleReviewLater() {
    try {
      const { reviewLater } = await endpoints.setReviewLater(lesson.slug, !data.reviewLater);
      setData((d) => ({ ...d, reviewLater }));
      refreshCurriculum(); // the sidebar shows the mark
    } catch (err) {
      toast(`Could not save: ${err.message}`, 'error');
    }
  }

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
    if (practice.mode === 'py-worker') {
      setOutput(null);
      const out = await runPython({ code: Object.values(files).join('\n'), tests: practice.tests }, { onStatus: setPyStatus });
      setOutput(out);
      if (out.loadFailed) setPyStatus({ state: 'failed' });
    } else {
      const code = Object.values(files).join('\n;\n');
      setOutput(await runJs({ code, tests: practice.tests }));
    }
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

  useEffect(() => {
    if (!focus) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape' && !e.defaultPrevented && !e.target.closest?.(KEEPS_ESCAPE)) setFocus(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [focus, setFocus]);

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
    <div style={{ '--reading-size': `${theorySize}px`, '--editor-size': `${editorSize}px` }}
      className={`mx-auto flex flex-col gap-4 ${focus ? 'lg:h-[calc(100vh-2rem)]' : 'max-w-[1600px] lg:h-[calc(100vh-var(--spacing-header)-4rem)]'}`}>
      {/* Header */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <div className="flex-1">
          <p className="text-sm muted">
            {borrowed
              ? <><Link className="hover:underline" to="/roadmap">{trackTitle(track)} plan</Link> / {mod.title}</>
              : <><Link className="hover:underline" to={`/modules/${mod.slug}`}>{mod.title}</Link> / {topic.title}</>}
          </p>
          <h1 className="text-2xl font-bold">{lesson.title}</h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Check done={progress.theoryRead} label="Theory" />
          <Check done={progress.practiceRun} label="Practice" />
          <Check done={progress.assignmentSubmitted} label="Assignment" />
          <StatusBadge status={progress.status} />
          {lesson.canReviewLater && <ReviewLaterBadge />}
          {progress.testedOut && <span className="text-xs muted">Tested out</span>}
          <button type="button" className={data.reviewLater ? 'btn-primary' : 'btn-secondary'} aria-pressed={data.reviewLater}
            onClick={toggleReviewLater} title="Mark this lesson to come back to">
            <Icon name="flag" /> Review later
          </button>
          {/* Focus mode only changes the wide layout, so phones don't get the button. */}
          <span className="hidden lg:contents">
            <button type="button" className="btn-secondary" aria-pressed={focus} onClick={() => setFocus(!focus)}
              title={focus ? 'Show the outline and header again (Esc)' : 'Hide the outline and header'}>
              {focus ? 'Exit focus' : 'Focus mode'}
            </button>
          </span>
        </div>
      </div>

      <div ref={panes} className="flex min-h-0 flex-1 flex-col gap-4 lg:flex-row lg:gap-0">
        {/* Reading pane */}
        <section aria-label="Lesson" style={wide ? { width: `${readingWidth}%` } : undefined} className="card flex min-h-0 min-w-0 flex-col lg:shrink-0">
          <div className="flex items-end gap-2 border-b border-slate-200 px-3 pt-2 dark:border-slate-800">
            <TabList label="Lesson sections" idBase="lesson" tabs={TABS} value={tab} onChange={setTab} className="min-w-0 flex-1" />
            <div className="pb-1"><FontSizeControl label="Text" value={theorySize} range={THEORY_SIZE} onChange={setTheorySize} /></div>
          </div>
          <div id={panelId('lesson', tab)} role="tabpanel" aria-labelledby={tabId('lesson', tab)} tabIndex={0}
            className="min-h-0 flex-1 overflow-y-auto p-5 focus-visible:-outline-offset-2">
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
                language={practice.mode === 'py-worker' ? 'python' : 'javascript'}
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
              <div className="flex h-full flex-col gap-2">
                <p className="text-sm muted">Explain-back: what did you learn, and what confused you? Saved automatically.</p>
                <textarea className="input min-h-80 flex-1 resize-none font-mono" aria-label="Lesson notes" value={notes}
                  onChange={(e) => { setNotes(e.target.value); setSaveState('saving'); saveNotes(e.target.value); }}
                  placeholder={'What I learned:\n\nWhat confused me:\n\nErrors I hit (and the fix):'} />
              </div>
            )}
          </div>
        </section>

        {wide && (
          <Splitter label="Resize lesson and practice" value={readingWidth} range={READING} step={2}
            fromPointer={(x) => {
              const box = panes.current.getBoundingClientRect();
              return ((x - box.left) / box.width) * 100;
            }}
            onChange={setReadingWidth} className="mx-0.5" />
        )}

        {/* Practice pane */}
        <section aria-label="Practice" className="sized-editor flex min-h-[600px] min-w-0 flex-1 flex-col gap-3 lg:min-h-0 lg:overflow-y-auto">
          {hasEditor && (
            <PracticeBar prompt={practice.prompt}>
              <FontSizeControl label="Code" value={editorSize} range={EDITOR_SIZE} onChange={setEditorSize} />
            </PracticeBar>
          )}
          <div className="flex min-h-0 flex-1 flex-col">
            {practice.mode === 'sandpack' && (
              <SandpackPlayground key={editorKey} files={sandpackFiles} tests={practice.tests} dependencies={practice.dependencies} onChange={onFilesChange} runSignal={runSignal} />
            )}
            {practice.mode === 'py-worker' && <div className="mb-3"><PythonStatus status={pyStatus} /></div>}
            {(practice.mode === 'js-worker' || practice.mode === 'py-worker') && (
              <div className={`grid min-h-0 flex-1 gap-3 ${output || running ? 'grid-rows-[minmax(0,3fr)_minmax(9rem,1fr)]' : 'grid-rows-[minmax(0,1fr)_auto]'}`}>
                <CodeEditor key={editorKey} files={files} activePath={activePath} onSelect={setActivePath}
                  onChange={(path, code) => onFilesChange({ ...files, [path]: code })} onRun={run} />
                <JsRunner output={output} running={running}
                  runningText={practice.mode === 'py-worker' && pyStatus?.state === 'loading' ? 'Loading Python...' : pyStatus?.state === 'packages' ? 'Downloading packages...' : 'Running...'} />
              </div>
            )}
            {practice.mode === 'local-lab' && (
              <div className="card min-h-0 flex-1 p-4">
                <LocalLab practice={practice} stepsDone={progress.stepsDone} onToggle={toggleStep} />
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Footer bar */}
      <div data-assistant-avoid className="card flex flex-wrap items-center gap-2 p-2">
        <button className="btn-secondary" onClick={() => saveProgress({ theoryRead: !progress.theoryRead })}>
          <Icon name="check" /> {progress.theoryRead ? 'Theory read' : 'Mark theory read'}
        </button>
        {hasEditor && (
          <>
            <button className="btn-primary" onClick={run} title="Ctrl+Enter"><Icon name="play" /> Run <kbd className="hidden text-xs opacity-70 2xl:inline">Ctrl+Enter</kbd></button>
            <button className="btn-secondary" onClick={reset}><Icon name="reset" /> Reset code</button>
          </>
        )}
        <button className="btn-secondary" onClick={showHint}><Icon name="bulb" /> Show hint</button>
        <span role="status" className={`flex items-center gap-1 text-xs ${saveState === 'error' ? 'font-semibold text-red-700 dark:text-red-300' : 'muted'}`}>
          {saveState === 'saved' && <Icon name="check" className="h-3.5 w-3.5" />}
          {SAVE_TEXT[saveState]}
        </span>
        <div className="ml-auto flex gap-2">
          {prev && <Link className="btn-ghost" to={`/lessons/${prev.slug}`}><Icon name="chevronLeft" /> Previous</Link>}
          {next ? (
            <Link className="btn-primary" to={`/lessons/${next.slug}`}>Next lesson <Icon name="chevronRight" /></Link>
          ) : (
            borrowed
              ? <Link className="btn-secondary" to="/roadmap">Back to the plan</Link>
              : <Link className="btn-secondary" to={`/modules/${mod.slug}`}>Back to module</Link>
          )}
        </div>
      </div>
    </div>
  );
}
