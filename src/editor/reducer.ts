import { createBlankDocument } from './document';
import {
  applyStrokeStep,
  commitChange,
  createHistory,
  finishStroke,
  redo,
  undo,
  type History,
} from './history';
import { applyTool } from './tools';
import type { Cell, Color, GridSize, PixelDocument, Tool } from './types';

export interface EditorState {
  readonly history: History;
  readonly tool: Tool;
  readonly color: Color;
}

export type EditorAction =
  | { type: 'paint'; cells: readonly Cell[] }
  | { type: 'endStroke' }
  | { type: 'undo' }
  | { type: 'redo' }
  | { type: 'setTool'; tool: Tool }
  | { type: 'setColor'; color: Color }
  | { type: 'setSize'; size: GridSize }
  | { type: 'clear' }
  | { type: 'load'; document: PixelDocument };

export function createEditorState(document: PixelDocument, color: Color = '#000000'): EditorState {
  return { history: createHistory(document), tool: 'pencil', color };
}

export function editorReducer(state: EditorState, action: EditorAction): EditorState {
  switch (action.type) {
    case 'paint': {
      if (action.cells.length === 0) return state;
      const next = applyTool(state.history.present, state.tool, action.cells, state.color);
      return { ...state, history: applyStrokeStep(state.history, next) };
    }
    case 'endStroke':
      return { ...state, history: finishStroke(state.history) };
    case 'undo':
      return { ...state, history: undo(state.history) };
    case 'redo':
      return { ...state, history: redo(state.history) };
    case 'setTool':
      return state.tool === action.tool ? state : { ...state, tool: action.tool };
    case 'setColor':
      return state.color === action.color ? state : { ...state, color: action.color };
    case 'setSize': {
      if (action.size === state.history.present.size) return state;
      return {
        ...state,
        history: commitChange(state.history, createBlankDocument(action.size)),
      };
    }
    case 'clear': {
      const { size } = state.history.present;
      return { ...state, history: commitChange(state.history, createBlankDocument(size)) };
    }
    case 'load':
      // Loading replaces the document and starts a fresh history.
      return { ...state, history: createHistory(action.document) };
  }
}
