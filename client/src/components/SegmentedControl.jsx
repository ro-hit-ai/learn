// A small row of toggle buttons where exactly one is pressed.
// options: [{ value, label, name?, content? }]  name = accessible name when content is only an icon.
export default function SegmentedControl({ label, options, value, onChange }) {
  return (
    <div role="group" aria-label={label} className="inline-flex gap-0.5 rounded-control border border-line bg-page p-0.5">
      {options.map((o) => {
        const pressed = o.value === value;
        return (
          <button key={o.value} type="button" aria-pressed={pressed} aria-label={o.name} title={o.name}
            onClick={() => onChange(o.value)}
            className={`flex h-7 min-w-8 max-md:h-11 max-md:min-w-11 items-center justify-center gap-1.5 rounded-md px-2.5 text-sm ${pressed
              ? 'bg-surface font-semibold text-ink shadow-sm ring-1 ring-line' : 'text-ink-soft hover:text-ink'}`}>
            {o.content ?? o.label}
          </button>
        );
      })}
    </div>
  );
}
