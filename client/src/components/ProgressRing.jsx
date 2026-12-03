export default function ProgressRing({ percent = 0, size = 56, stroke = 6, label }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const p = Math.max(0, Math.min(100, percent));
  return (
    <div className="relative inline-flex shrink-0 items-center justify-center" style={{ width: size, height: size }}
      role="img" aria-label={`${label ?? 'Progress'}: ${p}%`}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} strokeWidth={stroke} fill="none" className="stroke-slate-200 dark:stroke-slate-800" />
        <circle cx={size / 2} cy={size / 2} r={r} strokeWidth={stroke} fill="none" strokeLinecap="round"
          className="stroke-indigo-600 transition-all dark:stroke-indigo-400"
          strokeDasharray={c} strokeDashoffset={c - (p / 100) * c} />
      </svg>
      <span className="absolute text-xs font-semibold">{p}%</span>
    </div>
  );
}
