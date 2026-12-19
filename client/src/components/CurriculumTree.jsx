import { useEffect, useId, useRef, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import Icon from './Icon.jsx';
import { lessonStatus } from './LessonCard.jsx';
import ReviewLaterBadge from './ReviewLaterBadge.jsx';
import { findLocation, loadSidebarOpen, saveSidebarOpen } from '../lib/sidebarState.js';
import { trackOf, trackTitle } from '../lib/track.js';

const focusRing =
  'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-indigo-600 dark:focus-visible:outline-indigo-400';
const soft = 'text-slate-600 dark:text-slate-300';
const rowLink = (isActive) =>
  isActive
    ? 'bg-indigo-50 font-semibold text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-200'
    : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800';

const chevron = (open) =>
  `h-4 w-4 shrink-0 transition-transform duration-200 motion-reduce:transition-none ${open ? '' : '-rotate-90'}`;

function TopicBranch({ moduleSlug, topic, open, onToggle }) {
  const buttonId = useId();
  const panelId = useId();
  const done = topic.lessons.filter((l) => l.status === 'complete').length;
  const a = topic.assessment;
  return (
    <li>
      <h4>
        <button id={buttonId} type="button" aria-expanded={open} aria-controls={panelId}
          onClick={() => onToggle(`${moduleSlug}/${topic.slug}`)}
          className={`flex w-full items-start gap-1.5 rounded-md px-1.5 py-1.5 text-left text-[13px] text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800 ${focusRing}`}>
          <Icon name="chevronDown" className={`mt-0.5 ${chevron(open)}`} />
          <span className="flex-1">{topic.title}</span>
          <span className={`text-xs ${soft}`}>
            <span aria-hidden="true">{done}/{topic.lessons.length}</span>
            <span className="sr-only">, {done} of {topic.lessons.length} complete</span>
          </span>
        </button>
      </h4>
      <ul id={panelId} aria-labelledby={buttonId} hidden={!open} className="pb-1 pl-5">
        {topic.lessons.length === 0 && <li className={`px-1.5 py-1 text-xs ${soft}`}>No lessons yet</li>}
        {topic.lessons.map((lesson) => {
          const status = lessonStatus[lesson.status] ?? lessonStatus.not_started;
          return (
            <li key={lesson.slug}>
              <NavLink to={`/lessons/${lesson.slug}`}
                className={({ isActive }) => `flex items-start gap-1.5 rounded-md px-1.5 py-1 text-xs ${focusRing} ${rowLink(isActive)}`}>
                <Icon name={status.icon} className={`mt-px h-3.5 w-3.5 shrink-0 ${status.className}`} />
                <span className="flex-1">
                  {lesson.title}
                  {(lesson.reviewLater || lesson.canReviewLater) && <ReviewLaterBadge mine={lesson.reviewLater} className="mt-0.5 block w-fit" />}
                </span>
                <span className="sr-only">: {status.label}</span>
              </NavLink>
            </li>
          );
        })}
        {a && topic.lessons.length > 0 && (
          <li className="px-1.5 py-1 text-xs">
            {a.unlocked ? (
              <Link to={`/assessments/${a.id}`}
                className={`tap gap-1.5 rounded font-medium text-indigo-700 hover:underline dark:text-indigo-300 ${focusRing}`}>
                <Icon name={a.passed ? 'checkCircle' : 'flag'} className="h-3.5 w-3.5" />
                {a.passed ? 'Assessment: passed' : done === topic.lessons.length ? 'Assessment: ready' : 'Test out of this topic'}
              </Link>
            ) : (
              <span aria-disabled="true" className={`flex items-start gap-1.5 ${soft}`}>
                <Icon name="lock" className="mt-px h-3.5 w-3.5 shrink-0" /> Assessment: finish all lessons to unlock
              </span>
            )}
          </li>
        )}
      </ul>
    </li>
  );
}

// Sidebar accordion: module -> topics -> lessons.
// The module name is a link to its page; the chevron button beside it opens the dropdown.
// expandAll: open every dropdown (while the sidebar filter is in use).
export default function CurriculumTree({ modules, pathname, expandAll = false }) {
  const baseId = useId();
  const toggles = useRef([]);
  const [open, setOpen] = useState(loadSidebarOpen);
  const { moduleSlug, topicKey } = findLocation(modules, pathname);

  useEffect(() => saveSidebarOpen(open), [open]);

  // Arriving on a module or lesson page opens the matching dropdowns.
  useEffect(() => {
    const wanted = [moduleSlug, topicKey].filter(Boolean);
    if (wanted.length) setOpen((prev) => new Set([...prev, ...wanted]));
  }, [moduleSlug, topicKey]);

  const toggle = (key) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  function onKeyDown(event, index) {
    const last = modules.length - 1;
    const target = {
      ArrowDown: index === last ? 0 : index + 1,
      ArrowUp: index === 0 ? last : index - 1,
      Home: 0,
      End: last,
    }[event.key];
    if (target === undefined) return;
    event.preventDefault();
    toggles.current[target]?.focus();
  }

  // A heading above the first module of each track (modules arrive grouped by track).
  const startsTrack = (i) => i === 0 || trackOf(modules[i].module) !== trackOf(modules[i - 1].module);

  return (
    <ul className="space-y-0.5">
      {modules.map(({ module: mod, topics, percent }, i) => {
        const isOpen = expandAll || open.has(mod.slug);
        const buttonId = `${baseId}-m${i}`;
        const panelId = `${baseId}-p${i}`;
        return (
          <li key={mod.slug}>
            {startsTrack(i) && (
              <h2 data-track-heading={trackOf(mod)} className={`mb-1 px-2 text-xs font-semibold uppercase tracking-wide ${soft} ${i > 0 ? 'mt-3 border-t border-slate-200 pt-3 dark:border-slate-700' : ''}`}>
                {trackTitle(trackOf(mod))}
              </h2>
            )}
            <div className="flex items-center gap-1">
              <h3>
                <button
                  ref={(el) => { toggles.current[i] = el; }}
                  id={buttonId}
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  aria-label={`${mod.title} topics`}
                  onClick={() => toggle(mod.slug)}
                  onKeyDown={(e) => onKeyDown(e, i)}
                  className={`flex h-8 w-7 items-center justify-center rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 ${soft} ${focusRing}`}
                >
                  <Icon name="chevronDown" className={chevron(isOpen)} />
                </button>
              </h3>
              <NavLink to={`/modules/${mod.slug}`}
                className={({ isActive }) => `flex min-w-0 flex-1 items-center gap-2 rounded-lg px-2 py-1.5 text-sm ${focusRing} ${rowLink(isActive)}`}>
                <span className="flex-1">{mod.title}</span>
                <span className={`text-xs ${soft}`}>{percent}%</span>
              </NavLink>
            </div>
            <div id={panelId} role="region" aria-labelledby={buttonId} hidden={!isOpen}
              className="ml-3.5 border-l border-slate-200 pl-2 dark:border-slate-700">
              <ul className="space-y-0.5 py-1">
                {topics.map((topic) => (
                  <TopicBranch key={topic.slug} moduleSlug={mod.slug} topic={topic}
                    open={expandAll || open.has(`${mod.slug}/${topic.slug}`)} onToggle={toggle} />
                ))}
              </ul>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
