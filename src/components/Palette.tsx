import { DEFAULT_PALETTE } from '../editor/palette';
import type { Color } from '../editor/types';
import { FOCUS_RING } from './styles';

export interface PaletteProps {
  selected: Color;
  customColors: readonly Color[];
  onSelect: (color: Color) => void;
  onSaveCustom: (color: Color) => void;
  onRemoveCustom: (color: Color) => void;
}

function Swatch({
  color,
  selected,
  onSelect,
}: {
  color: Color;
  selected: boolean;
  onSelect: (c: Color) => void;
}) {
  return (
    <button
      type="button"
      aria-label={`Color ${color}`}
      aria-pressed={selected}
      title={color}
      onClick={() => onSelect(color)}
      className={`h-8 w-8 rounded-lg border border-black/10 shadow-sm transition motion-safe:hover:-translate-y-0.5 motion-safe:active:scale-95 aria-pressed:scale-110 aria-pressed:ring-2 aria-pressed:ring-indigo-600 aria-pressed:ring-offset-2 ${FOCUS_RING}`}
      style={{ backgroundColor: color }}
    />
  );
}

export function Palette({ selected, customColors, onSelect, onSaveCustom, onRemoveCustom }: PaletteProps) {
  const alreadySaved = DEFAULT_PALETTE.includes(selected) || customColors.includes(selected);

  return (
    <section aria-labelledby="palette-heading" className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h2 id="palette-heading" className="text-sm font-semibold text-slate-800">
          Palette
        </h2>
        <span className="inline-flex items-center gap-2 rounded-full bg-slate-100 py-1 pl-1 pr-3 font-mono text-xs text-slate-600">
          <span
            className="h-4 w-4 rounded-full border border-black/10"
            style={{ backgroundColor: selected }}
            aria-hidden="true"
          />
          {selected.toUpperCase()}
        </span>
      </div>

      <div role="group" aria-label="Default colors" className="grid grid-cols-8 justify-items-center gap-2">
        {DEFAULT_PALETTE.map((color) => (
          <Swatch key={color} color={color} selected={color === selected} onSelect={onSelect} />
        ))}
      </div>

      {customColors.length > 0 && (
        <div
          role="group"
          aria-label="Custom colors"
          className="grid grid-cols-8 justify-items-center gap-2 border-t border-slate-100 pt-3"
        >
          {customColors.map((color) => (
            <div key={color} className="group relative">
              <Swatch color={color} selected={color === selected} onSelect={onSelect} />
              <button
                type="button"
                aria-label={`Remove ${color} from palette`}
                onClick={() => onRemoveCustom(color)}
                className={`absolute -right-1.5 -top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-slate-800 text-[10px] leading-none text-white opacity-0 transition group-hover:opacity-100 focus-visible:opacity-100 ${FOCUS_RING}`}
              >
                ×
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="flex items-center gap-2">
        <label
          className={`flex h-9 flex-1 cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white pl-1 pr-3 text-sm text-slate-700 hover:bg-slate-50 ${FOCUS_RING}`}
        >
          <input
            type="color"
            aria-label="Pick a custom color"
            value={selected}
            onChange={(e) => onSelect(e.target.value.toLowerCase())}
            className="h-7 w-7 cursor-pointer rounded border-0 bg-transparent p-0"
          />
          Custom color
        </label>
        <button
          type="button"
          disabled={alreadySaved}
          onClick={() => onSaveCustom(selected)}
          className={`h-9 rounded-lg bg-slate-900 px-3 text-sm font-medium text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:bg-slate-300 ${FOCUS_RING}`}
        >
          Save
        </button>
      </div>
    </section>
  );
}
