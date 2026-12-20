import { useEffect, useId, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { endpoints } from '../api/client.js';
import { useApi } from '../hooks/useApi.js';
import { ErrorState, Loading } from '../components/PageState.jsx';
import Accordion from '../components/Accordion.jsx';
import LessonCard from '../components/LessonCard.jsx';
import ProgressRing from '../components/ProgressRing.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import EmptyState from '../components/EmptyState.jsx';
import Icon from '../components/Icon.jsx';
import ContinueCard from '../components/ContinueCard.jsx';
import TestOutRow from '../components/TestOutRow.jsx';
import TopicMeta from '../components/TopicMeta.jsx';
import { topicProgress } from '../lib/moduleProgress.js';
import { formatDateTime } from '../lib/format.js';
import { trackOf, trackTitle } from '../lib/track.js';
import { loadOpenTopics, saveOpenTopics } from '../lib/topicAccordionState.js';

const focusRing =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 dark:focus-visible:outline-indigo-400';

// A finished topic's assessment, or the module test. When locked, the row stays readable and focusable,
// says why it is locked, and its action is marked aria-disabled (no link target).
function AssessmentRow({ a, lockedReason }) {
  const reasonId = useId();
  if (!a) return <p className="px-3 text-sm text-slate-600 dark:text-slate-300">No assessment for this topic yet.</p>;

  const locked = !a.unlocked;
  const status = a.passed ? 'passed' : a.attempts > 0 ? 'failed' : 'available';
  const actionLabel = a.passed ? 'Retake' : a.attempts ? 'Try again' : 'Start';

  return (
    <div className={`flex flex-wrap items-center gap-3 rounded-lg border p-3 ${locked
      ? 'border-dashed border-slate-300 bg-slate-50 dark:border-slate-700 dark:bg-slate-900'
      : 'border-slate-200 dark:border-slate-800'}`}>
      <Icon name={locked ? 'lock' : 'flag'} className="h-5 w-5 shrink-0 text-slate-700 dark:text-slate-200" />
      <div className="min-w-0 flex-1">
        <p className="font-medium text-slate-900 dark:text-white">{a.title}</p>
        <p className="text-xs text-slate-600 dark:text-slate-300">
          {a.questionCount} questions · pass mark {a.passMark}%{a.timeLimitMin ? ` · ${a.timeLimitMin} min` : ''}
          {a.bestScore !== null ? ` · best ${a.bestScore}%` : ''}
        </p>
        {locked && (
          <p id={reasonId} className="mt-1 text-sm font-medium text-slate-800 dark:text-slate-100">
            Locked: {lockedReason}
          </p>
        )}
        {a.retakeAt && (
          <p className="text-xs text-amber-800 dark:text-amber-200">Retake available at {formatDateTime(a.retakeAt)}</p>
        )}
      </div>
      {!locked && <StatusBadge status={status} />}
      {locked ? (
        <span
          role="link"
          tabIndex={0}
          aria-disabled="true"
          aria-describedby={reasonId}
          className={`btn cursor-not-allowed border border-slate-300 bg-white text-slate-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 ${focusRing}`}
        >
          <Icon name="lock" className="h-4 w-4" /> {actionLabel}
        </span>
      ) : (
        <Link className={`btn-primary ${focusRing}`} to={`/assessments/${a.id}`}>
          {actionLabel}<span className="sr-only">: {a.title}</span>
        </Link>
      )}
    </div>
  );
}

function TopicPanel({ topic }) {
  const { total, status } = topicProgress(topic);
  const a = topic.assessment;
  return (
    <div className="space-y-3">
      {topic.summary && <p className="px-3 text-sm text-slate-600 dark:text-slate-300">{topic.summary}</p>}
      {total === 0 ? (
        <p className="px-3 py-2 text-sm text-slate-600 dark:text-slate-300">
          Lessons for this topic are not written yet. Generate them with Claude Code when you reach this week (see the README).
        </p>
      ) : (
        <ul aria-label={`Lessons in ${topic.title}`}>
          {topic.lessons.map((l) => <li key={l.slug}><LessonCard lesson={l} /></li>)}
        </ul>
      )}
      {total > 0 && (a && status !== 'complete' ? <TestOutRow a={a} lessonCount={total} /> : <AssessmentRow a={a} />)}
    </div>
  );
}

function TopicList({ moduleSlug, topics }) {
  const [openIds, setOpenIds] = useState(() => loadOpenTopics(moduleSlug, topics));
  useEffect(() => saveOpenTopics(moduleSlug, openIds), [moduleSlug, openIds]);

  // Arriving from the search with ?topic=slug: open that topic and move to it.
  const { search, key } = useLocation();
  useEffect(() => {
    const wanted = new URLSearchParams(search).get('topic');
    if (!topics.some((t) => t.slug === wanted)) return undefined;
    setOpenIds((prev) => new Set([...prev, wanted]));
    const frame = requestAnimationFrame(() => {
      const header = document.querySelector(`[data-item="${wanted}"]`);
      header?.focus({ preventScroll: true });
      header?.scrollIntoView?.({ block: 'start' });
    });
    return () => cancelAnimationFrame(frame);
    // key: choosing the same topic again should jump to it again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const toggle = (id) =>
    setOpenIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const items = topics.map((t, i) => ({
    id: t.slug,
    title: `${i + 1}. ${t.title}`,
    meta: <TopicMeta progress={topicProgress(t)} />,
    content: <TopicPanel topic={t} />,
  }));

  return (
    <section aria-labelledby="topics-heading" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="topics-heading" className="text-lg font-semibold">Topics</h2>
        <div className="flex gap-2">
          <button type="button" className={`btn-secondary ${focusRing}`}
            onClick={() => setOpenIds(new Set(topics.map((t) => t.slug)))}>
            Expand all
          </button>
          <button type="button" className={`btn-secondary ${focusRing}`}
            onClick={() => setOpenIds(new Set())}>
            Collapse all
          </button>
        </div>
      </div>
      <Accordion items={items} openIds={openIds} onToggle={toggle} headingLevel={3} />
    </section>
  );
}

export default function ModulePage() {
  const { slug } = useParams();
  const { data, loading, error, reload } = useApi(() => endpoints.module(slug), [slug]);
  if (loading && !data) return <Loading />;
  if (error) return <ErrorState error={error} onRetry={reload} />;

  const { module: mod, topics, moduleTest } = data;
  const topicTests = topics.map((t) => t.assessment).filter(Boolean);
  const passedTests = topicTests.filter((a) => a.passed).length;

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <div className="flex items-center gap-4">
        <ProgressRing percent={data.percent} size={72} label={mod.title} />
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-indigo-700 dark:text-indigo-300">{trackTitle(trackOf(mod))}</p>
          <h1 className="text-2xl font-bold">{mod.title}</h1>
          <p className="text-slate-600 dark:text-slate-300">{mod.summary}</p>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            {data.completedCount} of {data.lessonCount} lessons complete · about {mod.estimatedHours} hours
          </p>
        </div>
      </div>

      <ContinueCard moduleSlug={mod.slug} topics={topics} />

      {/* key: a different module gets fresh accordion state */}
      <TopicList key={mod.slug} moduleSlug={mod.slug} topics={topics} />

      <section className="space-y-3" aria-labelledby="module-test-heading">
        <h2 id="module-test-heading" className="text-lg font-semibold">Module test</h2>
        {moduleTest ? (
          <AssessmentRow
            a={moduleTest}
            lockedReason={`pass every topic assessment in this module to unlock (${passedTests} of ${topicTests.length} passed).`}
          />
        ) : (
          <EmptyState title="No module test yet">It will appear here once it's written.</EmptyState>
        )}
      </section>

      {/* A module without a project still has an empty brief, so look for its title. */}
      {mod.projectBrief?.title && (
        <section className="card flex flex-wrap items-center gap-4 p-5" aria-labelledby="project-heading">
          <div className="flex-1">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">Module project</p>
            <h2 id="project-heading" className="text-lg font-semibold">{mod.projectBrief.title}</h2>
            <p className="text-sm text-slate-600 dark:text-slate-300">{mod.projectBrief.milestones.length} milestones</p>
          </div>
          <Link className={`btn-primary ${focusRing}`} to={`/modules/${mod.slug}/project`}>Open project</Link>
        </section>
      )}
    </div>
  );
}
