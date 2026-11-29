import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import { bytesToBase64Url } from './utils/encoding';

beforeEach(() => {
  // jsdom has no 2D canvas; the canvas component handles a null context.
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
});

// Start every test from a clean URL and a clean palette.
afterEach(() => {
  window.history.replaceState(null, '', '/');
  window.localStorage.clear();
  vi.restoreAllMocks();
});

function canvas() {
  return screen.getByRole('application');
}

const SERVER_ID = '3f1c2a7e-8b1d-4c3a-9e2f-5a6b7c8d9e0f';

describe('App server integration', () => {
  it('saves to the server and points the share link at the saved artwork', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ id: SERVER_ID }), {
        status: 201,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    vi.stubGlobal('fetch', fetchMock);
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: 'Save to server' }));
    expect(await screen.findByText(/Saved\. The share link now points/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Share link' }));
    expect(await screen.findByText('Server link copied.')).toBeInTheDocument();
    expect(writeText).toHaveBeenCalledWith(`http://localhost:3000/artworks/${SERVER_ID}`);
    vi.unstubAllGlobals();
  });

  it('keeps the URL-hash link when the server is unreachable', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: 'Save to server' }));
    expect(await screen.findByText(/The server is unreachable/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Share link' })).toBeEnabled();
    vi.unstubAllGlobals();
  });

  it('loads an artwork named in the ?artwork= query parameter', async () => {
    window.history.replaceState(null, '', `/?artwork=${SERVER_ID}`);
    const payload = {
      id: SERVER_ID,
      width: 16,
      height: 16,
      palette: ['#ff004d'],
      pixels: Buffer.alloc(256, 1).toString('base64url'),
      createdAt: '2024-01-01T00:00:00.000Z',
    };
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(payload), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    vi.stubGlobal('fetch', fetchMock);
    render(<App />);

    expect(await screen.findByText('Loaded from server.')).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Grid size' })).toHaveValue('16');
    expect(fetchMock.mock.calls[0][0]).toBe(`http://localhost:3000/artworks/${SERVER_ID}`);
    vi.unstubAllGlobals();
  });

  it('shows a message when the requested artwork does not exist', async () => {
    window.history.replaceState(null, '', `/?artwork=${SERVER_ID}`);
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{}', { status: 404 })));
    render(<App />);

    expect(await screen.findByText(/could not be loaded \(404\)/)).toBeInTheDocument();
    vi.unstubAllGlobals();
  });
});

describe('App', () => {
  it('renders the editor with a default 32x32 grid', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: 'Pixelsmith' })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Grid size' })).toHaveValue('32');
    expect(canvas()).toHaveAccessibleName(/32 by 32/);
  });

  it('undoes a keyboard paint with Ctrl+Z and redoes it with Ctrl+Shift+Z', () => {
    render(<App />);
    fireEvent.keyDown(canvas(), { key: 'Enter' });
    expect(screen.getByRole('button', { name: 'Undo' })).toBeEnabled();

    fireEvent.keyDown(window, { key: 'z', ctrlKey: true });
    expect(screen.getByRole('button', { name: 'Undo' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Redo' })).toBeEnabled();

    fireEvent.keyDown(window, { key: 'z', ctrlKey: true, shiftKey: true });
    expect(screen.getByRole('button', { name: 'Redo' })).toBeDisabled();
  });

  it('switches tools with P, E and F', () => {
    render(<App />);
    fireEvent.keyDown(window, { key: 'e' });
    expect(screen.getByRole('button', { name: 'Eraser' })).toHaveAttribute('aria-pressed', 'true');
    fireEvent.keyDown(window, { key: 'f' });
    expect(screen.getByRole('button', { name: 'Fill' })).toHaveAttribute('aria-pressed', 'true');
    fireEvent.keyDown(window, { key: 'p' });
    expect(screen.getByRole('button', { name: 'Pencil' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('writes the artwork into the URL hash after a change', async () => {
    render(<App />);
    fireEvent.keyDown(canvas(), { key: 'Enter' });
    // The hash update is scheduled on the next animation frame.
    await act(() => new Promise((resolve) => requestAnimationFrame(() => resolve(undefined))));
    expect(window.location.hash).toMatch(/^#v2\.32\./);
  });

  it('copies the share link and reports success', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: 'Share link' }));

    expect(await screen.findByText('Share link copied.')).toBeInTheDocument();
    expect(writeText.mock.calls[0][0]).toMatch(/#v2\.32\./);
  });

  it('reports when the clipboard is unavailable', async () => {
    const writeText = vi.fn().mockRejectedValue(new Error('denied'));
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: 'Share link' }));

    expect(await screen.findByText(/Copy failed/)).toBeInTheDocument();
  });

  it('saves a custom color to the palette and removes it again', () => {
    render(<App />);
    fireEvent.change(screen.getByLabelText('Pick a custom color'), { target: { value: '#123456' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(screen.getByRole('group', { name: 'Custom colors' })).toBeInTheDocument();
    expect(JSON.parse(window.localStorage.getItem('pixel-art-editor:custom-palette:v1')!)).toEqual([
      '#123456',
    ]);

    fireEvent.click(screen.getByRole('button', { name: 'Remove #123456 from palette' }));
    expect(screen.queryByRole('group', { name: 'Custom colors' })).not.toBeInTheDocument();
  });

  it('changes grid size, clears, and undoes or redoes from the toolbar', () => {
    render(<App />);
    fireEvent.change(screen.getByRole('combobox', { name: 'Grid size' }), { target: { value: '16' } });
    expect(screen.getByRole('combobox', { name: 'Grid size' })).toHaveValue('16');

    fireEvent.keyDown(canvas(), { key: 'Enter' });
    fireEvent.click(screen.getByRole('button', { name: 'Clear canvas' }));
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
    expect(screen.getByRole('button', { name: 'Undo' })).toBeEnabled();
    fireEvent.click(screen.getByRole('button', { name: 'Redo' }));
    expect(screen.getByRole('button', { name: 'Redo' })).toBeDisabled();
  });

  it('selects tools from the toolbar buttons', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Fill' }));
    expect(screen.getByRole('button', { name: 'Fill' })).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(screen.getByRole('button', { name: 'Eraser' }));
    expect(screen.getByRole('button', { name: 'Eraser' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('exports a PNG from the toolbar', () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
      fillStyle: '',
      fillRect: vi.fn(),
      clearRect: vi.fn(),
    } as unknown as CanvasRenderingContext2D);
    const createObjectURL = vi.fn().mockReturnValue('blob:x');
    globalThis.URL.createObjectURL = createObjectURL;
    globalThis.URL.revokeObjectURL = vi.fn();
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(function (callback) {
      callback(new Blob(['png'], { type: 'image/png' }));
    });
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: 'PNG' }));
    return vi.waitFor(() => expect(createObjectURL).toHaveBeenCalledTimes(1));
  });

  it('restores artwork from a share link on load', () => {
    // One run covering all 256 pixels as transparent.
    window.history.replaceState(null, '', `/#v2.16..${bytesToBase64Url(Uint8Array.from([255, 0, 1, 0]))}`);
    render(<App />);
    expect(screen.getByRole('combobox', { name: 'Grid size' })).toHaveValue('16');
  });
});
