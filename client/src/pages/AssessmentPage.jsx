import { useCallback, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { endpoints } from '../api/client.js';
import { react } from '../lib/assistant.js';
import { useApi } from '../hooks/useApi.js';
import { useToast } from '../context/ToastContext.jsx';
import { useCurriculum } from '../context/CurriculumContext.jsx';
import { ErrorState, Loading } from '../components/PageState.jsx';
import QuestionCard from '../components/QuestionCard.jsx';
import QuizTimer from '../components/QuizTimer.jsx';
import EmptyState from '../components/EmptyState.jsx';
import Icon from '../components/Icon.jsx';
import { PLACEMENT_SCORE } from '../lib/moduleProgress.js';
import { formatAnswer, formatDateTime } from '../lib/format.js';

const isAnswered = (v) => v !== undefined && v !== null && v !== '' && !(Array.isArray(v) && v.length === 0);

export default function AssessmentPage() {
  const { id } = useParams();
  const { data, loading, error, reload } = useApi(() => endpoints.assessment(id), [id]);
  if (loading && !data) return <Loading />;
  if (error?.code === 'LOCKED') {
    return (
      <div className="mx-auto max-w-md py-12">
        <EmptyState title="This assessment is locked" action={<Link className="btn-secondary" to="/">Back to dashboard</Link>}>
          <Icon name="lock" className="mx-auto my-2 h-6 w-6" />
          {error.message}.
        </EmptyState>
      </div>
    );
  }
  if (error) return <ErrorState error={error} onRetry={reload} />;
  return <Runner assessment={data.assessment} access={data.access} />;
}

function Runner({ assessment, access }) {
  const navigate = useNavigate();
  const toast = useToast();
  const { refresh: refreshCurriculum } = useCurriculum();
  const { questions } = assessment;
  const [stage, setStage] = useState('intro'); // intro | question | review
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [endsAt, setEndsAt] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const answersRef = useRef(answers);
  answersRef.current = answers;

  const submit = useCallback(async () => {
    setSubmitting(true);
    try {
      const result = await endpoints.submitAttempt(assessment.id, answersRef.current);
      refreshCurriculum(); // a passed topic test can complete lessons
      if (result.attempt.passed) react('test');
      navigate(`/assessments/${assessment.id}/attempts/${result.attempt.id}`, { state: result, replace: true });
    } catch (err) {
      const when = err.details?.retakeAt ? ` (after ${formatDateTime(err.details.retakeAt)})` : '';
      toast(err.message + when, 'error');
      setSubmitting(false);
    }
  }, [assessment.id, navigate, toast, refreshCurriculum]);

  const onExpire = useCallback(() => {
    toast("Time's up! Submitting your answers.", 'info');
    submit();
  }, [submit, toast]);

  const answeredCount = questions.filter((q) => isAnswered(answers[q.key])).length;

  if (stage === 'intro') {
    return (
      <div className="mx-auto max-w-xl py-6">
        <div className="card space-y-4 p-6">
          <h1 className="text-2xl font-bold">{assessment.title}</h1>
          <ul className="space-y-1 text-sm">
            <li>{questions.length} questions, one at a time</li>
            <li>Pass mark: {assessment.passMark}%</li>
            {assessment.timeLimitMin && <li>Time limit: {assessment.timeLimitMin} minutes (submits automatically)</li>}
            {assessment.scope === 'topic' && <li>Scoring {PLACEMENT_SCORE}% or more marks every lesson in this topic complete</li>}
            <li>If you don't pass, you can retake it after 1 hour. Weak topics go to your review queue.</li>
          </ul>
          {access.retakeAt ? (
            <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
              You can retake this at {formatDateTime(access.retakeAt)}. Use the time to re-read the lessons.
            </p>
          ) : (
            <button className="btn-primary" onClick={() => {
              if (assessment.timeLimitMin) setEndsAt(Date.now() + assessment.timeLimitMin * 60_000);
              setStage('question');
            }}>Start</button>
          )}
        </div>
      </div>
    );
  }

  const header = (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <h1 className="font-semibold">{assessment.title}</h1>
        {endsAt && <QuizTimer endsAt={endsAt} onExpire={onExpire} />}
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800" role="progressbar"
        aria-valuenow={answeredCount} aria-valuemax={questions.length} aria-label="Questions answered">
        <div className="h-full bg-indigo-600 transition-all" style={{ width: `${(answeredCount / questions.length) * 100}%` }} />
      </div>
      <p className="text-xs muted">{answeredCount} of {questions.length} answered</p>
    </div>
  );

  if (stage === 'review') {
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        {header}
        <div className="card divide-y divide-slate-200 dark:divide-slate-800">
          {questions.map((q, i) => (
            <button key={q.key} className="flex w-full items-center gap-3 p-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800"
              onClick={() => { setIndex(i); setStage('question'); }}>
              <span className="w-6 font-semibold">{i + 1}.</span>
              <span className="flex-1 truncate text-sm">{q.prompt.replace(/[`*]/g, '')}</span>
              <span className={`text-xs ${isAnswered(answers[q.key]) ? 'muted' : 'font-semibold text-amber-600'}`}>
                {isAnswered(answers[q.key]) ? formatAnswer(q, answers[q.key]) : 'Not answered'}
              </span>
            </button>
          ))}
        </div>
        <div className="flex justify-between">
          <button className="btn-secondary" onClick={() => setStage('question')}>Back to questions</button>
          <button className="btn-primary" disabled={submitting} onClick={() => {
            if (answeredCount < questions.length && !window.confirm('Some questions are not answered. Submit anyway?')) return;
            submit();
          }}>{submitting ? 'Submitting...' : 'Submit answers'}</button>
        </div>
      </div>
    );
  }

  const q = questions[index];
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      {header}
      <div className="card p-6">
        <QuestionCard key={q.key} question={q} number={index + 1} value={answers[q.key]}
          onChange={(v) => setAnswers((a) => ({ ...a, [q.key]: v }))} />
      </div>
      <div className="flex justify-between">
        <button className="btn-secondary" disabled={index === 0} onClick={() => setIndex(index - 1)}>
          <Icon name="chevronLeft" /> Previous
        </button>
        {index < questions.length - 1 ? (
          <button className="btn-primary" onClick={() => setIndex(index + 1)}>Next <Icon name="chevronRight" /></button>
        ) : (
          <button className="btn-primary" onClick={() => setStage('review')}>Review answers</button>
        )}
      </div>
    </div>
  );
}
