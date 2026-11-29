import { GRID_SIZES, type GridSize, type Tool } from '../editor/types';
import {
  DownloadIcon,
  EraserIcon,
  FillIcon,
  LinkIcon,
  PencilIcon,
  RedoIcon,
  TrashIcon,
  UndoIcon,
  UploadIcon,
} from './icons';
import { FOCUS_RING, SELECT } from './styles';

const TOOLS: { id: Tool; label: string; key: string; Icon: typeof PencilIcon }[] = [
  { id: 'pencil', label: 'Pencil', key: 'P', Icon: PencilIcon },
  { id: 'eraser', label: 'Eraser', key: 'E', Icon: EraserIcon },
  { id: 'fill', label: 'Fill', key: 'F', Icon: FillIcon },
];

const ICON_BUTTON = `inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent aria-pressed:bg-indigo-600 aria-pressed:text-white aria-pressed:shadow-sm motion-safe:active:scale-95 ${FOCUS_RING}`;

const TEXT_BUTTON = `inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 shadow-sm transition hover:border-slate-300 hover:bg-slate-50 motion-safe:active:scale-95 ${FOCUS_RING}`;

const PRIMARY_BUTTON = `inline-flex h-9 items-center gap-2 rounded-lg bg-indigo-600 px-3 text-sm font-semibold text-white shadow-sm shadow-indigo-600/30 transition hover:bg-indigo-700 motion-safe:active:scale-95 ${FOCUS_RING}`;

export interface ToolbarProps {
  size: GridSize;
  tool: Tool;
  canUndo: boolean;
  canRedo: boolean;
  onSizeChange: (size: GridSize) => void;
  onToolChange: (tool: Tool) => void;
  onUndo: () => void;
  onRedo: () => void;
  onClear: () => void;
  onExportPng: () => void;
  onCopyLink: () => void;
  onSaveToServer: () => void;
  saving: boolean;
}

export function Toolbar(props: ToolbarProps) {
  const { size, tool, canUndo, canRedo } = props;

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl border border-slate-200 bg-white/80 p-2 shadow-sm backdrop-blur">
      {/* Tools: segmented group */}
      <div
        role="toolbar"
        aria-label="Drawing tools"
        className="flex items-center gap-1 rounded-xl bg-slate-100 p-1"
      >
        {TOOLS.map(({ id, label, key, Icon }) => (
          <button
            key={id}
            type="button"
            className={ICON_BUTTON}
            aria-pressed={tool === id}
            aria-keyshortcuts={key}
            aria-label={label}
            title={`${label} (${key})`}
            onClick={() => props.onToolChange(id)}
          >
            <Icon />
          </button>
        ))}
      </div>

      {/* History */}
      <div role="group" aria-label="History" className="flex items-center gap-1">
        <button
          type="button"
          className={ICON_BUTTON}
          disabled={!canUndo}
          onClick={props.onUndo}
          aria-label="Undo"
          title="Undo (Ctrl+Z)"
          aria-keyshortcuts="Control+Z"
        >
          <UndoIcon />
        </button>
        <button
          type="button"
          className={ICON_BUTTON}
          disabled={!canRedo}
          onClick={props.onRedo}
          aria-label="Redo"
          title="Redo (Ctrl+Shift+Z)"
          aria-keyshortcuts="Control+Shift+Z"
        >
          <RedoIcon />
        </button>
        <button
          type="button"
          className={`${ICON_BUTTON} hover:bg-rose-50 hover:text-rose-600`}
          onClick={props.onClear}
          aria-label="Clear canvas"
          title="Clear canvas (undoable)"
        >
          <TrashIcon />
        </button>
      </div>

      {/* Grid size */}
      <label className="flex items-center gap-2 text-sm font-medium text-slate-600">
        <span className="hidden sm:inline">Grid</span>
        <select
          aria-label="Grid size"
          className={SELECT}
          value={size}
          onChange={(e) => props.onSizeChange(Number(e.target.value) as GridSize)}
        >
          {GRID_SIZES.map((s) => (
            <option key={s} value={s}>
              {s} × {s}
            </option>
          ))}
        </select>
      </label>

      {/* Output: pushed to the right */}
      <div className="ml-auto flex items-center gap-2">
        <button
          type="button"
          className={TEXT_BUTTON}
          onClick={props.onSaveToServer}
          disabled={props.saving}
          aria-busy={props.saving}
          aria-label="Save to server"
          title="Save to server"
        >
          <UploadIcon />
          <span>{props.saving ? 'Saving…' : 'Save'}</span>
        </button>
        <button type="button" className={TEXT_BUTTON} onClick={props.onExportPng}>
          <DownloadIcon />
          <span>PNG</span>
        </button>
        <button type="button" className={PRIMARY_BUTTON} onClick={props.onCopyLink}>
          <LinkIcon />
          <span>Share link</span>
        </button>
      </div>
    </div>
  );
}
