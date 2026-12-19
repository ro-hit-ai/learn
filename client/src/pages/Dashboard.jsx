import { Link } from 'react-router-dom';
import { endpoints } from '../api/client.js';
import { useApi } from '../hooks/useApi.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useCurriculum } from '../context/CurriculumContext.jsx';
import { useTrack } from '../context/TrackContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { ErrorState, Loading } from '../components/PageState.jsx';
import DayStrip from '../components/DayStrip.jsx';
import StudyBuddy from '../components/StudyBuddy.jsx';
import Icon from '../components/Icon.jsx';
import { lessonStatus } from '../components/LessonCard.jsx';
import { formatDate, formatDateTime } from '../lib/format.js';
import { MOTIVATION_TIPS, tipOfTheDay } from '../lib/studyBuddy.js';
import { borrowedLessons, formatMinutes, nextLesson, pace, totals, studyIndex } from '../lib/dashboard.js';
import { modulesOfTrack, trackTitle } from '../lib/track.js';

const textLink = 'tap font-medium text-indigo-700 hover:underline dark:text-indigo-300';
const soft = 'text-slate-600 dark:text-slate-300';

function Section({ title, action, children, className = '' }) {
  return (
    <section className={`card p-5 ${className}`}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

// A single headline number with its label and a line of context.
function StatTile({ label, value, detail, icon, to }) {
  const body = (
    <div className="card h-full p-4">
      <p className={`flex items-center gap-2 text-sm ${soft}`}><Icon name={icon} className="h-4 w-4" /> {label}</p>
      <p className="mt-1 text-2xl font-bold">{value}</p>
      <p className={`text-xs ${soft}`}>{detail}</p>
    </div>
  );
  return to ? (
    <Link to={to} className="block rounded-xl hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600">{body}</Link>
  ) : body;
}

// One measure (share of lessons complete) per module: one colour, with the numbers written out.
// shared: lessons the plan borrows from another track. They get one row of their own, linked to the plan.
function ModuleProgress({ modules, shared = [] }) {
  const sharedDone = shared.filter((l) => l.status === 'complete').length;
  const sharedPercent = shared.length ? Math.round((sharedDone / shared.length) * 100) : 0;
  const sharedNext = shared.find((l) => l.status !== 'complete');
  return (
    <ul className="space-y-4">
      {shared.length > 0 && (
        <li>
          <div className="flex items-baseline justify-between gap-2 text-sm">
            <Link to="/roadmap" className={textLink}>Setup and shared lessons</Link>
            <span className={`shrink-0 tabular-nums ${soft}`}>{sharedDone} of {shared.length} · {sharedPercent}%</span>
          </div>
          <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800" role="progressbar"
            aria-label="Setup and shared lessons progress" aria-valuenow={sharedPercent} aria-valuemin={0} aria-valuemax={100}>
            <div className="h-full rounded-r-full bg-indigo-600 dark:bg-indigo-400" style={{ width: `${sharedPercent}%` }} />
          </div>
          <p className={`mt-1 text-xs ${soft}`}>{sharedNext ? `Next: ${sharedNext.title}` : 'All lessons complete'}</p>
        </li>
      )}
      {modules.map((m) => {
        const next = m.topics.find((t) => t.lessons.some((l) => l.status !== 'complete'));
        return (
          <li key={m.module.slug}>
            <div className="flex items-baseline justify-between gap-2 text-sm">
              <Link to={`/modules/${m.module.slug}`} className={textLink}>{m.module.title}</Link>
              <span className={`shrink-0 tabular-nums ${soft}`}>{m.completedCount} of {m.lessonCount} · {m.percent}%</span>
            </div>
            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800" role="progressbar"
              aria-label={`${m.module.title} progress`} aria-valuenow={m.percent} aria-valuemin={0} aria-valuemax={100}>
              <div className="h-full rounded-r-full bg-indigo-600 dark:bg-indigo-400" style={{ width: `${m.percent}%` }} />
            </div>
            <p className={`mt-1 text-xs ${soft}`}>{m.lessonCount === 0 ? 'No lessons yet' : next ? `Next topic: ${next.title}` : 'All lessons complete'}</p>
          </li>
        );
      })}
    </ul>
  );
}

function TodayPanel({ day, index, onTick, reviewsDue }) {
  const heading = `text-sm font-semibold ${soft}`;
  return (
    <Section title={`Today's plan: ${day.title}`} className="lg:col-span-3">
      {reviewsDue > 0 && (
        <p className="mb-4 flex flex-wrap items-center gap-2 rounded-control bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:bg-amber-950/40 dark:text-amber-100">
          <Icon name="refresh" className="h-4 w-4" />
          {reviewsDue} review {reviewsDue === 1 ? 'question is' : 'questions are'} due.
          <Link to="/review" className="font-semibold underline">Open the review queue</Link>
        </p>
      )}
      <h3 className={heading}>Goals</h3>
      <ul className="mb-4 mt-1 list-disc space-y-0.5 pl-5 text-sm">{day.goals.map((g) => <li key={g}>{g}</li>)}</ul>

      <h3 className={heading}>Lessons</h3>
      {day.lessons.length === 0 ? (
        <p className={`mb-4 mt-1 text-sm ${soft}`}>No app lessons today. Work on your project.</p>
      ) : (
        <ul className="mb-4 mt-1 divide-y divide-slate-200 dark:divide-slate-800">
          {day.lessons.map((l) => {
            const minutes = index.get(l.slug)?.estMinutes;
            const s = lessonStatus[l.status] ?? lessonStatus.not_started;
            return (
              <li key={l.slug} className="flex items-center gap-2 py-1.5 text-sm">
                <Icon name={s.icon} className={`h-4 w-4 shrink-0 ${s.className}`} />
                {l.available === false
                  ? <span className={`min-w-0 flex-1 ${soft}`}>{l.title} (not written yet)</span>
                  : <Link className={`min-w-0 flex-1 ${textLink}`} to={`/lessons/${l.slug}`}>{l.title}</Link>}
                {minutes && <span className={`hidden text-xs sm:inline ${soft}`}>{formatMinutes(minutes)}</span>}
                <span className={`w-20 shrink-0 text-right text-xs font-semibold ${s.className}`}>{s.label}</span>
              </li>
            );
          })}
        </ul>
      )}

      <h3 className={heading}>Practice</h3>
      <ul className="mb-4 mt-1 list-disc pl-5 text-sm">{day.practiceTasks.map((x) => <li key={x}>{x}</li>)}</ul>

      <h3 className={heading}>Day checklist ({day.checked.length} of {day.checklist.length})</h3>
      <ul className="mt-1 space-y-1">
        {day.checklist.map((item, i) => (
          <li key={item}>
            <label className="flex cursor-pointer items-center gap-2 text-sm">
              <input type="checkbox" checked={day.checked.includes(i)} onChange={() => onTick(i)} />
              <span className={day.checked.includes(i) ? `line-through ${soft}` : ''}>{item}</span>
            </label>
          </li>
        ))}
      </ul>
    </Section>
  );
}

// The study buddy shows the next lesson's tip (loaded from the lesson) plus a motivational tip.
// While it loads, or if the lesson has no tip, the motivational tip is shown on its own.
function DashboardBuddy({ lesson }) {
  const motivation = tipOfTheDay(MOTIVATION_TIPS);
  const { data } = useApi(() => (lesson ? endpoints.lesson(lesson.slug) : Promise.resolve(null)), [lesson?.slug]);
  const tip = data?.lesson?.teacherTip;
  if (!tip) return <StudyBuddy tip={motivation} />;
  return <StudyBuddy label={`Tip for ${lesson.title}`} tip={tip} nextStep={data.lesson.nextStep} extra={motivation} />;
}

export default function Dashboard() {
  const { user } = useAuth();
  const toast = useToast();
  const { modules, error: curriculumError, refresh } = useCurriculum();
  const { track } = useTrack();
  // Plan, progress and study time follow the chosen track; reviews and notes are shared.
  const { data, loading, error, reload } = useApi(
    () => Promise.all([endpoints.plan(track), endpoints.stats(track), endpoints.review(), endpoints.notes()])
      .then(([plan, stats, review, notes]) => ({ track, plan, stats, review, notes: notes.notes })),
    [track],
  );

  if (error || (curriculumError && !modules)) {
    return <ErrorState error={error ?? curriculumError} onRetry={() => { reload(); refresh(); }} />;
  }
  if (!data || data.track !== track || !modules) return <Loading />;

  const { plan, stats, review, notes } = data;
  const today = plan.days.find((d) => d.day === plan.today);
  const mods = modulesOfTrack(modules, track);
  const hasPlan = plan.days.length > 0;
  const index = studyIndex(modules, mods, plan.days);
  const next = nextLesson(plan.days, index);
  const shared = borrowedLessons(index, mods);
  // A lesson the plan borrows from another track (Terminal, Git) is described by its plan day,
  // so the card doesn't name a module that is hidden in AI-only mode.
  const nextDay = next && shared.some((l) => l.slug === next.slug)
    ? plan.days.find((d) => d.lessons.some((l) => l.slug === next.slug)) : null;
  const t = totals(mods, shared);
  const p = pace(plan.days, plan.today, index);

  async function tick(i) {
    const checked = today.checked.includes(i) ? today.checked.filter((x) => x !== i) : [...today.checked, i];
    try {
      await endpoints.checkDay(today.day, checked, track);
      reload();
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <header>
        <p className={`text-xs font-semibold uppercase tracking-wide ${soft}`}>{trackTitle(track)} track</p>
        {hasPlan ? (
          <>
            <h1 className="text-2xl font-bold">Hi {user.name.split(' ')[0]}, this is Day {plan.today} of {plan.length}</h1>
            <p className={soft}>
              Started {formatDate(plan.startedAt)}.{' '}
              {p.behind > 0 ? `${p.behind} ${p.behind === 1 ? 'lesson' : 'lessons'} from earlier days still open.` : 'You are up to date with earlier days.'}{' '}
              {p.todayOpen > 0 ? `Today: ${p.todayOpen} to finish, about ${formatMinutes(p.todayMinutes)}.` : 'No lessons left for today.'}
            </p>
          </>
        ) : (
          <>
            <h1 className="text-2xl font-bold">Hi {user.name.split(' ')[0]}</h1>
            <p className={soft}>This track has no day plan. Work through its modules in any order.</p>
          </>
        )}
      </header>

      {t.lessons === 0 ? (
        <section className="card p-5">
          <h2 className="text-lg font-semibold">The {trackTitle(track)} lessons are being written</h2>
          <p className={`text-sm ${soft}`}>The modules and the day-by-day plan are ready. Lessons appear here as each module is added.</p>
          {hasPlan && <Link className={`mt-2 inline-flex text-sm ${textLink}`} to="/roadmap">See the plan</Link>}
        </section>
      ) : next ? (
        <section className="card flex flex-wrap items-center gap-4 border-indigo-300 p-5 dark:border-indigo-800" aria-labelledby="next-heading">
          <div className="min-w-0 flex-1">
            <p className={`text-xs font-semibold uppercase tracking-wide ${soft}`}>{next.status === 'in_progress' ? 'Continue where you left off' : 'Up next'}</p>
            <h2 id="next-heading" className="text-xl font-bold">{next.title}</h2>
            <p className={`text-sm ${soft}`}>{nextDay ? `Day ${nextDay.day} · ${nextDay.title}` : `${next.moduleTitle} · ${next.topicTitle}`}{next.estMinutes ? ` · about ${formatMinutes(next.estMinutes)}` : ''}</p>
          </div>
          <Link className="btn-primary px-5 py-2" to={`/lessons/${next.slug}`}>
            {next.status === 'in_progress' ? 'Continue' : 'Start lesson'} <Icon name="chevronRight" />
          </Link>
        </section>
      ) : (
        <section className="card p-5"><h2 className="text-lg font-semibold">Every lesson is complete. Time for your capstone.</h2></section>
      )}

      <DashboardBuddy lesson={next} />

      <div className="grid gap-5 lg:grid-cols-5">
        {today && <TodayPanel day={today} index={index} onTick={tick} reviewsDue={review.due.length} />}
        <Section title="Module progress" className={today ? 'lg:col-span-2' : 'lg:col-span-5'}>
          <ModuleProgress modules={mods} shared={shared} />
        </Section>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <StatTile label="Lessons" icon="book" value={`${t.completed} / ${t.lessons}`} detail={`${t.inProgress} in progress`} />
        <StatTile label="Study time" icon="clock" value={`${stats.hoursStudied} h`} detail={`About ${Math.round(t.minutesLeft / 60)} h of lessons left`} />
        <StatTile label="Day streak" icon="fire" value={stats.streak} detail={`${stats.activeDays} active ${stats.activeDays === 1 ? 'day' : 'days'} in total`} />
        <StatTile label="Assessments" icon="flag" value={`${t.passed} / ${t.assessments}`} detail={t.ready.length ? `${t.ready.length} ready to take` : 'Test out from any module page'} />
        <StatTile label="Reviews due" icon="refresh" value={review.due.length} detail={review.upcoming.length ? `${review.upcoming.length} coming up` : 'Queue is clear'} to="/review" />
      </div>

      {hasPlan && (
        <Section title={`Your ${plan.length} days`} action={<Link to="/roadmap" className={`text-sm ${textLink}`}>Full roadmap</Link>}>
          <DayStrip days={plan.days} today={plan.today} />
        </Section>
      )}

      <div className="grid gap-5 md:grid-cols-3">
        <Section title="Assessments ready">
          {t.ready.length === 0 ? (
            <p className={`text-sm ${soft}`}>None waiting. Finish a topic's lessons, or test out of a topic from its module page.</p>
          ) : (
            <ul className="space-y-2 text-sm">
              {t.ready.slice(0, 4).map((a) => (
                <li key={a.id}>
                  <Link className={textLink} to={`/assessments/${a.id}`}>{a.title}</Link>
                  <p className={`text-xs ${soft}`}>
                    {a.retakeAt ? `Retake after ${formatDateTime(a.retakeAt)}` : a.attempts ? `Best so far ${a.bestScore}%, pass mark ${a.passMark}%` : `${a.questionCount} questions, pass mark ${a.passMark}%`}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section title="Review queue" action={<Link to="/review" className={`text-sm ${textLink}`}>Open</Link>}>
          {review.due.length === 0 && review.upcoming.length === 0 ? (
            <p className={`text-sm ${soft}`}>Nothing queued. Topics you miss in an assessment appear here.</p>
          ) : (
            <ul className="space-y-1 text-sm">
              {review.due.slice(0, 4).map((r) => <li key={r.id} className="flex justify-between gap-2"><span>{r.tag}</span><strong>Due now</strong></li>)}
              {review.upcoming.slice(0, 4).map((r) => <li key={r.tag} className="flex justify-between gap-2"><span>{r.tag}</span><span className={soft}>{formatDate(r.dueAt)}</span></li>)}
            </ul>
          )}
        </Section>

        <Section title="Recent notes" action={<Link to="/notes" className={`text-sm ${textLink}`}>All notes</Link>}>
          {notes.length === 0 ? (
            <p className={`text-sm ${soft}`}>No notes yet. Use the Notes tab in a lesson to explain it back.</p>
          ) : (
            <ul className="space-y-2 text-sm">
              {notes.slice(0, 3).map((n) => (
                <li key={n.lesson.slug}>
                  <Link className={textLink} to={`/lessons/${n.lesson.slug}`}>{n.lesson.title}</Link>
                  <p className={`line-clamp-2 text-xs ${soft}`}>{n.notes}</p>
                </li>
              ))}
            </ul>
          )}
        </Section>
      </div>
    </div>
  );
}
