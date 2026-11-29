import { useEffect, useReducer, useRef, useState } from 'react';
import { PixelCanvas } from './components/Canvas';
import { HelpPanel } from './components/HelpPanel';
import { Logo } from './components/Logo';
import { Palette } from './components/Palette';
import { Toolbar } from './components/Toolbar';
import { FOCUS_RING } from './components/styles';
import { createBlankDocument } from './editor/document';
import { canRedo, canUndo } from './editor/history';
import { createEditorState, editorReducer } from './editor/reducer';
import { DEFAULT_PALETTE } from './editor/palette';
import type { Color, GridSize, PixelDocument, Tool } from './editor/types';
import { artworkUrl, isArtworkId, loadArtwork, saveArtwork } from './utils/api';
import { buildShareUrl, encodeDocument, readDocumentFromHash } from './utils/encoding';
import { exportPng } from './utils/png';
import { loadCustomColors, saveCustomColors } from './utils/palette-storage';

const DEFAULT_SIZE: GridSize = 32;

function initialState() {
  const fromHash = readDocumentFromHash(window.location.hash);
  return createEditorState(fromHash ?? createBlankDocument(DEFAULT_SIZE));
}

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName);
}

export default function App() {
  const [state, dispatch] = useReducer(editorReducer, undefined, initialState);
  const [customColors, setCustomColors] = useState<Color[]>(() => loadCustomColors());
  const [shareStatus, setShareStatus] = useState('');
  const [shareable, setShareable] = useState(true);
  // The last artwork saved to the server, with the document it holds. The server link
  // is used only while the canvas still shows that exact document.
  const [saved, setSaved] = useState<{ id: string; doc: PixelDocument } | null>(null);
  const [saving, setSaving] = useState(false);
  const loadedFromServer = useRef(false);
  const { present } = state.history;
  const serverLinked = saved !== null && saved.doc === present;

  // Opening /?artwork=<id> loads that artwork from the API. If the API is down, the
  // editor keeps working with the default grid or the URL-hash artwork.
  useEffect(() => {
    if (loadedFromServer.current) return;
    loadedFromServer.current = true;
    const id = new URLSearchParams(window.location.search).get('artwork');
    if (!id || !isArtworkId(id)) return;
    loadArtwork(id)
      .then((doc) => {
        dispatch({ type: 'load', document: doc });
        setSaved({ id, doc });
        setShareStatus('Loaded from server.');
      })
      .catch((error: unknown) => {
        setShareStatus(error instanceof Error ? error.message : 'Could not load the artwork.');
      });
  }, []);

  // Keep the URL hash in sync with the artwork. Updates are coalesced to one per
  // animation frame, so a fast drag re-encodes at most once per frame.
  // If the artwork cannot be encoded (more than 255 colors), the last valid hash
  // is kept instead of being cleared, and the UI says the link is paused.
  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      const encoded = encodeDocument(present);
      setShareable(encoded !== null);
      if (encoded === null) return;
      const nextHash = `#${encoded}`;
      if (window.location.hash !== nextHash) {
        window.history.replaceState(
          null,
          '',
          `${window.location.pathname}${window.location.search}${nextHash}`,
        );
      }
    });
    return () => window.cancelAnimationFrame(frame);
  }, [present]);

  useEffect(() => {
    saveCustomColors(customColors);
  }, [customColors]);

  // Status toasts fade out on their own.
  useEffect(() => {
    if (!shareStatus) return;
    const timer = window.setTimeout(() => setShareStatus(''), 2500);
    return () => window.clearTimeout(timer);
  }, [shareStatus]);

  // Global shortcuts. Ignored while typing in form controls.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (isTypingTarget(event.target) || event.altKey) return;
      const mod = event.ctrlKey || event.metaKey;
      const key = event.key.toLowerCase();

      if (mod && key === 'z' && !event.shiftKey) {
        event.preventDefault();
        dispatch({ type: 'undo' });
      } else if (mod && ((key === 'z' && event.shiftKey) || key === 'y')) {
        event.preventDefault();
        dispatch({ type: 'redo' });
      } else if (!mod) {
        const toolByKey: Record<string, Tool> = { p: 'pencil', e: 'eraser', f: 'fill' };
        const tool = toolByKey[key];
        if (tool) dispatch({ type: 'setTool', tool });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleCopyLink = async () => {
    const url = serverLinked && saved ? artworkUrl(saved.id) : buildShareUrl(present, window.location.href);
    if (url === null) {
      setShareStatus('Too many distinct colors to share (max 255).');
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setShareStatus(serverLinked ? 'Server link copied.' : 'Share link copied.');
    } catch {
      setShareStatus('Copy failed. The link is in the address bar.');
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const { id } = await saveArtwork(present);
      setSaved({ id, doc: present });
      setShareStatus('Saved. The share link now points to the server copy.');
    } catch (error: unknown) {
      const reason = error instanceof Error ? error.message : 'Save failed.';
      setShareStatus(`${reason} The URL-hash link still works.`);
    } finally {
      setSaving(false);
    }
  };

  const handleExport = () => {
    void exportPng(present).catch(() => setShareStatus('PNG export failed.'));
  };

  const savedSet = new Set<Color>([...DEFAULT_PALETTE, ...customColors]);

  return (
    <div className="dot-grid min-h-dvh text-slate-900">
      <header className="sticky top-0 z-10 border-b border-slate-200/80 bg-white/80 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3">
          <div className="flex items-center gap-3">
            <Logo />
            <div>
              <h1 className="text-base font-bold leading-none tracking-tight">Pixelsmith</h1>
              <p className="mt-1 hidden text-xs text-slate-500 sm:block">Pixel art in your browser</p>
            </div>
          </div>
          {/* Not an anchor link: "#..." would overwrite the artwork stored in the URL hash. */}
          <button
            type="button"
            onClick={() => document.getElementById('help-heading')?.scrollIntoView({ behavior: 'smooth' })}
            className={`rounded-md px-2 py-1 text-sm font-medium text-slate-600 hover:text-slate-900 ${FOCUS_RING}`}
          >
            Shortcuts
          </button>
        </div>
      </header>

      <main className="mx-auto grid max-w-5xl gap-6 p-4 sm:p-6 lg:grid-cols-[1fr_280px]">
        <section aria-label="Editor" className="flex min-w-0 flex-col gap-4">
          <Toolbar
            size={present.size}
            tool={state.tool}
            canUndo={canUndo(state.history)}
            canRedo={canRedo(state.history)}
            onSizeChange={(size) => dispatch({ type: 'setSize', size })}
            onToolChange={(tool) => dispatch({ type: 'setTool', tool })}
            onUndo={() => dispatch({ type: 'undo' })}
            onRedo={() => dispatch({ type: 'redo' })}
            onClear={() => dispatch({ type: 'clear' })}
            onExportPng={handleExport}
            onCopyLink={() => void handleCopyLink()}
            onSaveToServer={() => void handleSave()}
            saving={saving}
          />
          <PixelCanvas
            artwork={present}
            tool={state.tool}
            onPaint={(cells) => dispatch({ type: 'paint', cells })}
            onEndStroke={() => dispatch({ type: 'endStroke' })}
          />
          <div
            role="status"
            aria-live="polite"
            className="flex min-h-6 items-center justify-center text-sm text-slate-600 transition-opacity"
          >
            {!shareable && (
              <span className="rounded-full bg-amber-100 px-3 py-1 text-amber-900">
                Too many colors for a share link (max 255). The link is paused; PNG export still works.
              </span>
            )}
            {shareStatus && (
              <span className="animate-toast rounded-full bg-slate-900 px-3 py-1 text-white shadow-lg">
                {shareStatus}
              </span>
            )}
          </div>
        </section>

        <aside className="flex min-w-0 flex-col gap-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <Palette
              selected={state.color}
              customColors={customColors}
              onSelect={(color) => dispatch({ type: 'setColor', color })}
              onSaveCustom={(color) => {
                if (!savedSet.has(color)) setCustomColors((prev) => [...prev, color]);
              }}
              onRemoveCustom={(color) => setCustomColors((prev) => prev.filter((c) => c !== color))}
            />
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <HelpPanel />
          </div>
        </aside>
      </main>
    </div>
  );
}
