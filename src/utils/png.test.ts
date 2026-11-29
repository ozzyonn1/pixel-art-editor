import { afterEach, describe, expect, it, vi } from 'vitest';
import { createBlankDocument } from '../editor/document';
import { PNG_SCALE, exportPng, renderDocumentCanvas } from './png';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('renderDocumentCanvas', () => {
  it('scales the canvas by PNG_SCALE and paints only filled cells', () => {
    const fillRect = vi.fn();
    const ctx = { fillStyle: '', fillRect } as unknown as CanvasRenderingContext2D;
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(ctx);

    const pixels = [...createBlankDocument(16).pixels];
    pixels[0] = '#ff004d';
    pixels[17] = '#29adff';
    const doc = { size: 16 as const, pixels };

    const canvas = renderDocumentCanvas(doc);
    expect(canvas.width).toBe(16 * PNG_SCALE);
    expect(canvas.height).toBe(16 * PNG_SCALE);
    expect(fillRect).toHaveBeenCalledTimes(2);
    expect(fillRect).toHaveBeenNthCalledWith(2, PNG_SCALE, PNG_SCALE, PNG_SCALE, PNG_SCALE);
  });

  it('throws when no 2D context is available', () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    expect(() => renderDocumentCanvas(createBlankDocument(16))).toThrow('Canvas 2D context');
  });
});

describe('exportPng', () => {
  it('downloads a PNG blob named after the grid size', async () => {
    const ctx = { fillStyle: '', fillRect: vi.fn() } as unknown as CanvasRenderingContext2D;
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(ctx);
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(function (callback) {
      callback(new Blob(['png'], { type: 'image/png' }));
    });
    const createObjectURL = vi.fn().mockReturnValue('blob:test');
    const revokeObjectURL = vi.fn();
    globalThis.URL.createObjectURL = createObjectURL;
    globalThis.URL.revokeObjectURL = revokeObjectURL;
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    await exportPng(createBlankDocument(32));

    expect(createObjectURL).toHaveBeenCalledTimes(1);
    expect(click).toHaveBeenCalledTimes(1);
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:test');
  });

  it('rejects when the browser cannot encode the image', async () => {
    const ctx = { fillStyle: '', fillRect: vi.fn() } as unknown as CanvasRenderingContext2D;
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(ctx);
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(function (callback) {
      callback(null);
    });
    await expect(exportPng(createBlankDocument(16))).rejects.toThrow('PNG encoding failed');
  });
});
