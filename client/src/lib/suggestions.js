// The assistant's suggestions, from simple rules over data the app already has. No AI, no service.
// Each suggestion: { id, text, link?: { to, label } }. The text always says everything on its own.
import { formatMinutes, nextLesson } from './dashboard.js';

export const BREAK_AFTER_MINUTES = 50;

const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

// Lessons on earlier plan days that are not finished, and how many of those days still have work.
function behindPlan(days, today, index) {
  const late = days.filter((d) => d.day < today)
    .map((d) => ({ day: d.day, open: d.lessons.map((l) => index.get(l.slug)).filter((l) => l && l.status !== 'complete') }))
    .filter((d) => d.open.length > 0);
  const lessons = [...new Set(late.flatMap((d) => d.open.map((l) => l.slug)))].map((s) => index.get(s));
  return { days: late.length, lessons: lessons.length, minutes: lessons.reduce((sum, l) => sum + (l.estMinutes ?? 0), 0) };
}

// minutes: study time in this session. plan/review: the API answers. index: lessonIndex() of the core track.
export function buildSuggestions({ minutes = 0, plan, review, index }) {
  const out = [];

  if (minutes >= BREAK_AFTER_MINUTES) {
    out.push({
      id: 'break',
      text: `You have studied for ${formatMinutes(minutes)}. Take a 10-minute break: stand up, drink some water and look away from the screen.`,
    });
  }

  const reviews = review?.due ?? [];
  if (reviews.length > 0) {
    out.push({
      id: 'review',
      text: `You have ${plural(reviews.length, 'review card')} due. A few minutes now helps it stick.`,
      link: { to: '/review', label: 'Open reviews' },
    });
  }

  if (plan && index) {
    const behind = behindPlan(plan.days, plan.today, index);
    if (behind.days > 0) {
      out.push({
        id: 'behind',
        text: `You are ${plural(behind.days, 'day')} behind the plan, with ${plural(behind.lessons, 'lesson')} to finish. About ${formatMinutes(behind.minutes)} will catch you up.`,
        link: { to: '/roadmap', label: 'See the roadmap' },
      });
    }
  }

  const weak = reviews.find((r) => r.lessons?.length > 0);
  if (weak) {
    const lesson = weak.lessons[0];
    out.push({
      id: 'weak',
      text: `Weak topic from an assessment: ${weak.tag}. Read "${lesson.title}" again.`,
      link: { to: `/lessons/${lesson.slug}`, label: 'Open lesson' },
    });
  }

  const next = plan && index ? nextLesson(plan.days, index) : null;
  if (next) {
    // Name the plan day, not the module: the AI plan borrows a few lessons (Terminal, Git) from
    // modules that are hidden in AI-only mode, and their module name would point at the old course.
    const day = plan.days.find((d) => d.lessons.some((l) => l.slug === next.slug));
    const where = day ? `day ${day.day}${day.title ? `, ${day.title}` : ''}` : next.moduleTitle;
    out.push({
      id: 'next',
      text: `Next on your plan (${where}): "${next.title}"${next.estMinutes ? `, about ${formatMinutes(next.estMinutes)}` : ''}.`,
      link: { to: `/lessons/${next.slug}`, label: 'Open lesson' },
    });
  }

  if (out.length === 0) {
    out.push({ id: 'done', text: 'Nothing is waiting for you. Every lesson is done and no reviews are due.' });
  }
  return out;
}
