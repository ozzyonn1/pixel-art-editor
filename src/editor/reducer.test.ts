import { describe, expect, it } from 'vitest';
import { createBlankDocument } from './document';
import { canRedo, canUndo } from './history';
import { createEditorState, editorReducer, type EditorAction, type EditorState } from './reducer';
import type { PixelDocument } from './types';

const RED = '#ff0000';
const BLUE = '#0000ff';

function run(state: EditorState, ...actions: EditorAction[]): EditorState {
  return actions.reduce(editorReducer, state);
}

function paintAt(x: number, y: number): EditorAction {
  return { type: 'paint', cells: [[x, y]] };
}

function startState(size: 16 | 32 | 64 = 16): EditorState {
  return createEditorState(createBlankDocument(size), RED);
}

function pixelAt(doc: PixelDocument, x: number, y: number) {
  return doc.pixels[y * doc.size + x];
}

describe('editor reducer: pencil and undo/redo', () => {
  it('paints a cell and undoes it', () => {
    let state = run(startState(), paintAt(2, 3), { type: 'endStroke' });
    expect(pixelAt(state.history.present, 2, 3)).toBe(RED);

    state = editorReducer(state, { type: 'undo' });
    expect(pixelAt(state.history.present, 2, 3)).toBeNull();
    expect(canUndo(state.history)).toBe(false);
    expect(canRedo(state.history)).toBe(true);
  });

  it('redoes an undone stroke', () => {
    const state = run(startState(), paintAt(1, 1), { type: 'endStroke' }, { type: 'undo' }, { type: 'redo' });
    expect(pixelAt(state.history.present, 1, 1)).toBe(RED);
    expect(canRedo(state.history)).toBe(false);
  });

  it('groups a whole drag into a single undo step', () => {
    const state = run(
      startState(),
      { type: 'paint', cells: [[0, 0]] },
      { type: 'paint', cells: [[1, 0]] },
      { type: 'paint', cells: [[2, 0]] },
      { type: 'endStroke' },
    );
    expect(state.history.past).toHaveLength(1);

    const undone = editorReducer(state, { type: 'undo' });
    expect(undone.history.present.pixels.every((p) => p === null)).toBe(true);
  });

  it('does not create an undo step for a stroke that changed nothing', () => {
    const state = run(
      startState(),
      { type: 'endStroke' },
      { type: 'paint', cells: [] },
      { type: 'endStroke' },
    );
    expect(state.history.past).toHaveLength(0);
  });

  it('clears the redo stack when a new stroke starts after undo', () => {
    const state = run(startState(), paintAt(0, 0), { type: 'endStroke' }, { type: 'undo' }, paintAt(5, 5), {
      type: 'endStroke',
    });
    expect(canRedo(state.history)).toBe(false);
    expect(pixelAt(state.history.present, 0, 0)).toBeNull();
    expect(pixelAt(state.history.present, 5, 5)).toBe(RED);
  });

  it('undo with an empty history is a no-op', () => {
    const state = startState();
    expect(editorReducer(state, { type: 'undo' }).history).toBe(state.history);
  });

  it('keeps at most 100 undo steps', () => {
    let state = startState();
    for (let i = 0; i < 150; i++) {
      state = run(state, paintAt(i % 16, Math.floor(i / 16) % 16), { type: 'endStroke' });
    }
    expect(state.history.past.length).toBeLessThanOrEqual(100);
  });

  it('erases with the eraser tool and undoes that too', () => {
    let state = run(startState(), paintAt(4, 4), { type: 'endStroke' }, { type: 'setTool', tool: 'eraser' });
    state = run(state, paintAt(4, 4), { type: 'endStroke' });
    expect(pixelAt(state.history.present, 4, 4)).toBeNull();

    state = editorReducer(state, { type: 'undo' });
    expect(pixelAt(state.history.present, 4, 4)).toBe(RED);
  });
});

describe('editor reducer: flood fill', () => {
  it('fills a connected region of the same color', () => {
    let state = run(startState(16), { type: 'setTool', tool: 'fill' }, paintAt(0, 0), { type: 'endStroke' });
    const filled = state.history.present;
    expect(filled.pixels.every((p) => p === RED)).toBe(true);

    state = editorReducer(state, { type: 'undo' });
    expect(state.history.present.pixels.every((p) => p === null)).toBe(true);
  });

  it('fills only inside a closed wall', () => {
    // Draw a vertical wall at x=2 (full height), then fill the left side.
    let state = startState(16);
    for (let y = 0; y < 16; y++) state = run(state, paintAt(2, y));
    state = run(
      state,
      { type: 'endStroke' },
      { type: 'setColor', color: BLUE },
      { type: 'setTool', tool: 'fill' },
    );
    state = run(state, paintAt(0, 0), { type: 'endStroke' });

    const doc = state.history.present;
    expect(pixelAt(doc, 0, 15)).toBe(BLUE);
    expect(pixelAt(doc, 1, 7)).toBe(BLUE);
    expect(pixelAt(doc, 3, 7)).toBeNull();
  });

  it('does nothing when filling with the color already present', () => {
    const state = run(
      startState(),
      { type: 'setTool', tool: 'fill' },
      paintAt(0, 0),
      { type: 'endStroke' },
      { type: 'setColor', color: RED },
      paintAt(3, 3),
      { type: 'endStroke' },
    );
    expect(state.history.past).toHaveLength(1);
  });

  it('is a single undo step even when it fills many cells', () => {
    const state = run(startState(64), { type: 'setTool', tool: 'fill' }, paintAt(10, 10), {
      type: 'endStroke',
    });
    expect(state.history.past).toHaveLength(1);
    expect(canUndo(state.history)).toBe(true);
  });
});

describe('editor reducer: document-level actions', () => {
  it('resizing resets the artwork and is undoable', () => {
    let state = run(startState(16), paintAt(1, 1), { type: 'endStroke' }, { type: 'setSize', size: 32 });
    expect(state.history.present.size).toBe(32);
    expect(state.history.present.pixels.every((p) => p === null)).toBe(true);

    state = editorReducer(state, { type: 'undo' });
    expect(state.history.present.size).toBe(16);
    expect(pixelAt(state.history.present, 1, 1)).toBe(RED);
  });

  it('clear empties the grid and is undoable', () => {
    const state = run(startState(16), paintAt(7, 7), { type: 'endStroke' }, { type: 'clear' });
    expect(state.history.present.pixels.every((p) => p === null)).toBe(true);
    expect(editorReducer(state, { type: 'undo' }).history.present.pixels[7 * 16 + 7]).toBe(RED);
  });

  it('load replaces the document and resets history', () => {
    const loaded: PixelDocument = { size: 16, pixels: new Array<string | null>(256).fill(BLUE) };
    const state = run(
      startState(16),
      paintAt(0, 0),
      { type: 'endStroke' },
      { type: 'load', document: loaded },
    );
    expect(state.history.present).toBe(loaded);
    expect(state.history.past).toHaveLength(0);
  });
});
