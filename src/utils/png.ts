import type { PixelDocument } from '../editor/types';

export const PNG_SCALE = 10;

/** Renders the artwork at `scale` pixels per cell. Transparent cells stay transparent. */
export function renderDocumentCanvas(doc: PixelDocument, scale: number = PNG_SCALE): HTMLCanvasElement {
  const canvas = globalThis.document.createElement('canvas');
  canvas.width = doc.size * scale;
  canvas.height = doc.size * scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context is not available');
  for (let y = 0; y < doc.size; y++) {
    for (let x = 0; x < doc.size; x++) {
      const color = doc.pixels[y * doc.size + x];
      if (color === null) continue;
      ctx.fillStyle = color;
      ctx.fillRect(x * scale, y * scale, scale, scale);
    }
  }
  return canvas;
}

export function exportPng(
  doc: PixelDocument,
  filename = `pixel-art-${doc.size}x${doc.size}.png`,
): Promise<void> {
  const canvas = renderDocumentCanvas(doc);
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error('PNG encoding failed'));
        return;
      }
      const url = URL.createObjectURL(blob);
      const link = globalThis.document.createElement('a');
      link.href = url;
      link.download = filename;
      globalThis.document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      resolve();
    }, 'image/png');
  });
}
