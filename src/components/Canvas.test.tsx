import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createBlankDocument } from '../editor/document';
import { PixelCanvas } from './Canvas';

// jsdom has no PointerEvent, so pointerId and pointerType would be dropped.
// A MouseEvent subclass that carries them is enough for React's synthetic events.
class FakePointerEvent extends MouseEvent {
  readonly pointerId: number;
  readonly pointerType: string;
  constructor(type: string, init: MouseEventInit & { pointerId?: number; pointerType?: string } = {}) {
    super(type, init);
    this.pointerId = init.pointerId ?? 1;
    this.pointerType = init.pointerType ?? 'mouse';
  }
}
globalThis.PointerEvent = FakePointerEvent as unknown as typeof PointerEvent;

// jsdom has no 2D canvas or pointer-capture implementation; the component
// only needs them to exist, so stub them for these tests.
beforeEach(() => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  HTMLElement.prototype.setPointerCapture = vi.fn();
  HTMLElement.prototype.hasPointerCapture = vi.fn().mockReturnValue(true);
  HTMLElement.prototype.releasePointerCapture = vi.fn();
});

afterEach(() => {
  vi.restoreAllMocks();
});

function renderCanvas(tool: 'pencil' | 'fill' | 'eraser' = 'pencil') {
  const onPaint = vi.fn();
  const onEndStroke = vi.fn();
  render(
    <PixelCanvas artwork={createBlankDocument(16)} tool={tool} onPaint={onPaint} onEndStroke={onEndStroke} />,
  );
  return { canvas: screen.getByRole('application'), onPaint, onEndStroke };
}

describe('PixelCanvas keyboard drawing', () => {
  it('moves the cursor with arrow keys and paints it with Enter', () => {
    const { canvas, onPaint, onEndStroke } = renderCanvas();

    fireEvent.keyDown(canvas, { key: 'ArrowRight' });
    fireEvent.keyDown(canvas, { key: 'ArrowDown' });
    fireEvent.keyDown(canvas, { key: 'Enter' });

    expect(onPaint).toHaveBeenCalledWith([[1, 1]]);
    expect(onEndStroke).toHaveBeenCalledTimes(1);
  });

  it('paints with Space as well as Enter', () => {
    const { canvas, onPaint } = renderCanvas();
    fireEvent.keyDown(canvas, { key: ' ' });
    expect(onPaint).toHaveBeenCalledWith([[0, 0]]);
  });

  it('exposes the cursor position to assistive technology', () => {
    const { canvas } = renderCanvas();
    fireEvent.keyDown(canvas, { key: 'ArrowRight' });
    expect(canvas).toHaveAccessibleName(/Cursor at column 2, row 1/);
  });

  it('ignores arrow keys with modifiers so browser shortcuts still work', () => {
    const { canvas, onPaint } = renderCanvas();
    fireEvent.keyDown(canvas, { key: 'Enter', ctrlKey: true });
    expect(onPaint).not.toHaveBeenCalled();
  });
});

describe('PixelCanvas pointer drawing', () => {
  it('paints the cell under the pointer and ends the stroke on release', () => {
    const { canvas, onPaint, onEndStroke } = renderCanvas();
    vi.spyOn(canvas, 'getBoundingClientRect').mockReturnValue({
      left: 0,
      top: 0,
      width: 160,
      height: 160,
      right: 160,
      bottom: 160,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    } as DOMRect);

    fireEvent.pointerDown(canvas, {
      clientX: 25,
      clientY: 45,
      pointerId: 1,
      button: 0,
      pointerType: 'mouse',
    });
    fireEvent.pointerUp(canvas, { clientX: 25, clientY: 45, pointerId: 1, button: 0, pointerType: 'mouse' });

    expect(onPaint).toHaveBeenCalledWith([[2, 4]]);
    expect(onEndStroke).toHaveBeenCalledTimes(1);
  });

  it('ignores a second pointer while the first is drawing', () => {
    const { canvas, onPaint, onEndStroke } = renderCanvas();
    vi.spyOn(canvas, 'getBoundingClientRect').mockReturnValue({
      left: 0,
      top: 0,
      width: 160,
      height: 160,
      right: 160,
      bottom: 160,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    } as DOMRect);

    fireEvent.pointerDown(canvas, { clientX: 5, clientY: 5, pointerId: 1, button: 0, pointerType: 'touch' });
    fireEvent.pointerDown(canvas, {
      clientX: 125,
      clientY: 125,
      pointerId: 2,
      button: 0,
      pointerType: 'touch',
    });
    fireEvent.pointerUp(canvas, {
      clientX: 125,
      clientY: 125,
      pointerId: 2,
      button: 0,
      pointerType: 'touch',
    });

    expect(onPaint).toHaveBeenCalledTimes(1);
    expect(onEndStroke).not.toHaveBeenCalled();
  });
});
