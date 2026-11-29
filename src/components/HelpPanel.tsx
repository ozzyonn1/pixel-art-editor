const SHORTCUTS: { keys: string; action: string }[] = [
  { keys: 'Ctrl+Z / ⌘Z', action: 'Undo' },
  { keys: 'Ctrl+Shift+Z / Ctrl+Y', action: 'Redo' },
  { keys: 'P', action: 'Pencil tool' },
  { keys: 'E', action: 'Eraser tool' },
  { keys: 'F', action: 'Fill tool' },
];

export function HelpPanel() {
  return (
    <section id="help-heading" aria-labelledby="help-title" className="flex flex-col gap-3">
      <h2 id="help-title" className="text-sm font-semibold text-slate-800">
        Keyboard shortcuts
      </h2>
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm text-slate-700">
        {SHORTCUTS.map((s) => (
          <div key={s.keys} className="contents">
            <dt>
              <kbd className="rounded border border-slate-300 bg-white px-1.5 py-0.5 font-mono text-xs">
                {s.keys}
              </kbd>
            </dt>
            <dd>{s.action}</dd>
          </div>
        ))}
      </dl>
      <p className="text-sm text-slate-600">
        Drag to draw straight lines with the mouse or touch. Fill replaces a connected area of the same color.
      </p>
    </section>
  );
}
