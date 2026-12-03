import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { endpoints } from '../api/client.js';
import { useApi } from '../hooks/useApi.js';
import { ErrorState, Loading } from '../components/PageState.jsx';
import LessonCard from '../components/LessonCard.jsx';
import LockedOverlay from '../components/LockedOverlay.jsx';
import ProgressRing from '../components/ProgressRing.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import EmptyState from '../components/EmptyState.jsx';
import Icon from '../components/Icon.jsx';
import { formatDateTime } from '../lib/format.js';

function AssessmentRow({ a, lockReason }) {
  if (!a) return <p className="px-3 text-sm muted">No assessment for this topic yet.</p>;
  const status = !a.unlocked ? 'locked' : a.passed ? 'passed' : a.attempts > 0 ? 'failed' : 'available';
  return (
    <LockedOverlay locked={!a.unlocked} reason={lockReason}>
      <div className="flex flex-wrap items-center gap-3 rounded-lg border border-slate-200 p-3 dark:border-slate-800">
        <Icon name="flag" className="h-5 w-5 text-indigo-600" />
        <div className="flex-1">
          <p className="font-medium">{a.title}</p>
          <p className="text-xs muted">
            {a.questionCount} questions · pass mark {a.passMark}%{a.timeLimitMin ? ` · ${a.timeLimitMin} min` : ''}
            {a.bestScore !== null ? ` · best ${a.bestScore}%` : ''}
          </p>
          {a.retakeAt && <p className="text-xs text-amber-600">Retake available at {formatDateTime(a.retakeAt)}</p>}
        </div>
        <StatusBadge status={status} />
        {a.unlocked && (
          <Link className="btn-primary" to={`/assessments/${a.id}`}>{a.passed ? 'Retake' : a.attempts ? 'Try again' : 'Start'}</Link>
        )}
      </div>
    </LockedOverlay>
  );
}

export default function ModulePage() {
  const { slug } = useParams();
  const { data, loading, error, reload } = useApi(() => endpoints.module(slug), [slug]);
  const [closed, setClosed] = useState({});
  if (loading && !data) return <Loading />;
  if (error) return <ErrorState error={error} onRetry={reload} />;

  const { module: mod, topics, moduleTest } = data;
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex items-center gap-4">
        <ProgressRing percent={data.percent} size={72} label={mod.title} />
        <div>
          <h1 className="text-2xl font-bold">{mod.title}</h1>
          <p className="muted">{mod.summary}</p>
          <p className="text-xs muted">{data.completedCount}/{data.lessonCount} lessons · about {mod.estimatedHours} hours</p>
        </div>
      </div>

      <div className="space-y-3">
        {topics.map((t, i) => {
          const isOpen = !closed[t.slug];
          return (
            <section key={t.slug} className="card">
              <button className="flex w-full items-center gap-3 p-4 text-left" aria-expanded={isOpen}
                onClick={() => setClosed((c) => ({ ...c, [t.slug]: isOpen }))}>
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-100 text-sm font-semibold dark:bg-slate-800">{i + 1}</span>
                <span className="flex-1">
                  <span className="block font-semibold">{t.title}</span>
                  <span className="text-sm muted">{t.summary}</span>
                </span>
                <span className="text-xs muted">{t.lessons.filter((l) => l.status === 'complete').length}/{t.lessons.length}</span>
                <Icon name="chevronDown" className={`h-4 w-4 transition ${isOpen ? 'rotate-180' : ''}`} />
              </button>
              {isOpen && (
                <div className="space-y-3 border-t border-slate-200 p-3 dark:border-slate-800">
                  {t.lessons.length === 0 ? (
                    <p className="px-3 py-2 text-sm muted">Lessons for this topic are not written yet. Generate them with Claude Code when you reach this week (see the README).</p>
                  ) : (
                    <div>{t.lessons.map((l) => <LessonCard key={l.slug} lesson={l} />)}</div>
                  )}
                  {t.lessons.length > 0 && <AssessmentRow a={t.assessment} lockReason="Complete every lesson in this topic" />}
                </div>
              )}
            </section>
          );
        })}
      </div>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Module test</h2>
        {moduleTest
          ? <AssessmentRow a={moduleTest} lockReason="Pass every topic assessment first" />
          : <EmptyState title="No module test yet">It will appear here once it's written.</EmptyState>}
      </section>

      {mod.projectBrief && (
        <section className="card flex flex-wrap items-center gap-4 p-5">
          <div className="flex-1">
            <p className="text-xs font-semibold uppercase tracking-wide muted">Module project</p>
            <h2 className="text-lg font-semibold">{mod.projectBrief.title}</h2>
            <p className="text-sm muted">{mod.projectBrief.milestones.length} milestones</p>
          </div>
          <Link className="btn-primary" to={`/modules/${mod.slug}/project`}>Open project</Link>
        </section>
      )}
    </div>
  );
}
