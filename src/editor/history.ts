import type { PixelDocument } from './types';

/**
 * Undo history as two stacks of immutable snapshots.
 *
 * - `past` / `future` hold whole documents. Documents are never mutated, so
 *   storing a reference is a valid snapshot.
 * - `pending` is the snapshot taken when a pointer stroke starts. Every paint
 *   step during the stroke updates `present` only; `finishStroke` pushes the
 *   pending snapshot once, so one stroke = one undo step.
 */

export const HISTORY_LIMIT = 100;

export interface History {
  readonly past: readonly PixelDocument[];
  readonly present: PixelDocument;
  readonly future: readonly PixelDocument[];
  readonly pending: PixelDocument | null;
}

export function createHistory(present: PixelDocument): History {
  return { past: [], present, future: [], pending: null };
}

function pushPast(past: readonly PixelDocument[], snapshot: PixelDocument): PixelDocument[] {
  const next = [...past, snapshot];
  return next.length > HISTORY_LIMIT ? next.slice(next.length - HISTORY_LIMIT) : next;
}

/** Mid-stroke update: changes the present document, remembers the pre-stroke snapshot. */
export function applyStrokeStep(history: History, next: PixelDocument): History {
  if (next === history.present) return history;
  return { ...history, present: next, pending: history.pending ?? history.present };
}

/** Ends a stroke. Records one undo step if the stroke changed anything. */
export function finishStroke(history: History): History {
  const { pending, present } = history;
  if (pending === null) return history;
  if (pending === present) return { ...history, pending: null };
  return { past: pushPast(history.past, pending), present, future: [], pending: null };
}

/** Discrete change (resize, clear, load): commits any open stroke first. */
export function commitChange(history: History, next: PixelDocument): History {
  const base = finishStroke(history);
  if (next === base.present) return base;
  return { past: pushPast(base.past, base.present), present: next, future: [], pending: null };
}

export function undo(history: History): History {
  const base = finishStroke(history);
  const previous = base.past[base.past.length - 1];
  if (previous === undefined) return base;
  return {
    past: base.past.slice(0, -1),
    present: previous,
    future: [base.present, ...base.future],
    pending: null,
  };
}

export function redo(history: History): History {
  const base = finishStroke(history);
  const [next, ...rest] = base.future;
  if (next === undefined) return base;
  return {
    past: pushPast(base.past, base.present),
    present: next,
    future: rest,
    pending: null,
  };
}

export const canUndo = (history: History): boolean => history.past.length > 0;
export const canRedo = (history: History): boolean => history.future.length > 0;
