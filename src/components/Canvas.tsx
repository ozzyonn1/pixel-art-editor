import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { lineCells } from '../editor/tools';
import type { Cell, PixelDocument, Tool } from '../editor/types';

interface CanvasProps {
  artwork: PixelDocument;
  tool: Tool;
  /** Called with the cells touched by one pointer event. */
  onPaint: (cells: Cell[]) => void;
  onEndStroke: () => void;
}

export function PixelCanvas({ artwork, tool, onPaint, onEndStroke }: CanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const lastCell = useRef<Cell | null>(null);
  const activePointer = useRef<number | null>(null);
  const [hover, setHover] = useState<Cell | null>(null);

  // Draw at native resolution (one canvas pixel per cell); CSS scales it up.
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    if (canvas.width !== artwork.size) {
      canvas.width = artwork.size;
      canvas.height = artwork.size;
    }
    ctx.clearRect(0, 0, artwork.size, artwork.size);
    for (let y = 0; y < artwork.size; y++) {
      for (let x = 0; x < artwork.size; x++) {
        const color = artwork.pixels[y * artwork.size + x];
        if (color === null) continue;
        ctx.fillStyle = color;
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }, [artwork]);

  const cellAt = (event: ReactPointerEvent<HTMLCanvasElement>): Cell => {
    const rect = event.currentTarget.getBoundingClientRect();
    const size = artwork.size;
    const x = Math.min(size - 1, Math.max(0, Math.floor(((event.clientX - rect.left) / rect.width) * size)));
    const y = Math.min(size - 1, Math.max(0, Math.floor(((event.clientY - rect.top) / rect.height) * size)));
    return [x, y];
  };

  // Only one pointer draws at a time. A second finger is ignored until the first lifts,
  // so it cannot overwrite the stroke's last cell or end it early.
  const handlePointerDown = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    if (activePointer.current !== null) return;
    activePointer.current = event.pointerId;
    event.currentTarget.setPointerCapture(event.pointerId);
    const cell = cellAt(event);
    lastCell.current = cell;
    onPaint([cell]);
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    const cell = cellAt(event);
    setHover((prev) => (prev && prev[0] === cell[0] && prev[1] === cell[1] ? prev : cell));
    if (activePointer.current !== event.pointerId) return;
    const last = lastCell.current;
    if (!last || tool === 'fill') return;
    if (cell[0] === last[0] && cell[1] === last[1]) return;
    onPaint(lineCells(last, cell));
    lastCell.current = cell;
  };

  const endStroke = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (activePointer.current !== event.pointerId) return;
    activePointer.current = null;
    lastCell.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    onEndStroke();
  };

  return (
    <div className="relative mx-auto w-full max-w-lg">
      {/* Soft shadow "stage" under the artboard */}
      <div className="absolute -inset-2 -z-10 rounded-3xl bg-gradient-to-br from-indigo-100 via-white to-pink-100 opacity-80 blur-sm" aria-hidden="true" />
      <div className="checkerboard relative aspect-square w-full overflow-hidden rounded-2xl border border-slate-300 bg-white shadow-xl shadow-slate-900/10">
        <canvas
          ref={canvasRef}
          role="img"
          aria-label={`Drawing canvas, ${artwork.size} by ${artwork.size} pixels. Tool: ${tool}`}
          className="absolute inset-0 h-full w-full cursor-crosshair touch-none [image-rendering:pixelated]"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={endStroke}
          onPointerCancel={endStroke}
          onPointerLeave={() => setHover(null)}
        />
        <div
          aria-hidden="true"
          className="grid-lines pointer-events-none absolute inset-0"
          style={{ backgroundSize: `${100 / artwork.size}% ${100 / artwork.size}%` }}
        />
        {hover && (
          <div
            aria-hidden="true"
            className="cell-ghost pointer-events-none absolute"
            style={{
              left: `${(hover[0] / artwork.size) * 100}%`,
              top: `${(hover[1] / artwork.size) * 100}%`,
              width: `${100 / artwork.size}%`,
              height: `${100 / artwork.size}%`,
            }}
          />
        )}
      </div>
    </div>
  );
}
