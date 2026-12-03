import Icon from './Icon.jsx';

// Shows its children dimmed with a lock message on top when `locked` is true.
export default function LockedOverlay({ locked, reason, children }) {
  if (!locked) return children;
  return (
    <div className="relative">
      <div className="pointer-events-none select-none opacity-40 blur-[1px]" aria-hidden="true">{children}</div>
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="flex items-center gap-2 rounded-lg bg-white/90 px-3 py-2 text-sm font-medium shadow dark:bg-slate-900/90">
          <Icon name="lock" /> {reason}
        </div>
      </div>
    </div>
  );
}
