import { Link } from 'react-router-dom';
import { endpoints } from '../api/client.js';
import { useApi } from '../hooks/useApi.js';
import { useAuth } from '../context/AuthContext.jsx';
import { ErrorState, Loading } from '../components/PageState.jsx';
import ProgressRing from '../components/ProgressRing.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import Icon from '../components/Icon.jsx';

function Stat({ label, value, icon, to }) {
  const body = (
    <div className="card flex items-center gap-3 p-4">
      <span className="rounded-lg bg-indigo-50 p-2 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-300"><Icon name={icon} className="h-5 w-5" /></span>
      <div>
        <p className="text-2xl font-bold">{value}</p>
        <p className="text-xs muted">{label}</p>
      </div>
    </div>
  );
  return to ? <Link to={to} className="block hover:opacity-90">{body}</Link> : body;
}

export default function Dashboard() {
  const { user } = useAuth();
  const { data, loading, error, reload } = useApi(
    () => Promise.all([endpoints.plan(), endpoints.stats()]).then(([plan, stats]) => ({ plan, stats })),
    [],
  );
  if (loading && !data) return <Loading />;
  if (error) return <ErrorState error={error} onRetry={reload} />;

  const { plan, stats } = data;
  const today = plan.days.find((d) => d.day === plan.today);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Hi {user.name.split(' ')[0]}, this is Day {plan.today} of 30</h1>
        <p className="muted">Theory, then practice without AI for 20 minutes, then the assignment, then explain it back.</p>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Day streak" value={stats.streak} icon="fire" />
        <Stat label="Hours (completed lessons)" value={stats.hoursStudied} icon="clock" />
        <Stat label="Lessons completed" value={stats.lessonsCompleted} icon="check" />
        <Stat label="Reviews due" value={stats.reviewDue} icon="refresh" to="/review" />
      </div>

      {today && (
        <section className="card p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-semibold">Today's plan: {today.title}</h2>
            <Link to="/roadmap" className="text-sm text-indigo-600 hover:underline dark:text-indigo-400">Full roadmap</Link>
          </div>
          <div className="mt-4 grid gap-6 md:grid-cols-3">
            <div>
              <h3 className="mb-2 text-sm font-semibold muted">Goals</h3>
              <ul className="list-disc space-y-1 pl-5 text-sm">{today.goals.map((g) => <li key={g}>{g}</li>)}</ul>
            </div>
            <div>
              <h3 className="mb-2 text-sm font-semibold muted">Lessons</h3>
              {today.lessons.length === 0 ? (
                <p className="text-sm muted">No app lessons today. Follow the goals with docs and videos.</p>
              ) : (
                <ul className="space-y-2">
                  {today.lessons.map((l) => (
                    <li key={l.slug} className="flex items-center justify-between gap-2 text-sm">
                      {l.available ? (
                        <Link className="font-medium text-indigo-600 hover:underline dark:text-indigo-400" to={`/lessons/${l.slug}`}>{l.title}</Link>
                      ) : (
                        <span className="muted" title="Generate this lesson with Claude Code (see README)">{l.title} (not written yet)</span>
                      )}
                      {l.available && <StatusBadge status={l.status} />}
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div>
              <h3 className="mb-2 text-sm font-semibold muted">Practice</h3>
              <ul className="list-disc space-y-1 pl-5 text-sm">{today.practiceTasks.map((t) => <li key={t}>{t}</li>)}</ul>
            </div>
          </div>
        </section>
      )}

      <section>
        <h2 className="mb-3 text-lg font-semibold">Modules</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {stats.modules.map((m) => (
            <Link key={m.slug} to={`/modules/${m.slug}`} className="card flex items-center gap-4 p-4 hover:border-indigo-400">
              <ProgressRing percent={m.percent} label={m.title} />
              <div>
                <p className="font-medium">{m.title}</p>
                <p className="text-xs muted">{m.completedCount}/{m.lessonCount} lessons</p>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
