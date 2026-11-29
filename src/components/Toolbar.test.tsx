import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Toolbar, type ToolbarProps } from './Toolbar';

function renderToolbar(overrides: Partial<ToolbarProps> = {}) {
  const props: ToolbarProps = {
    size: 32,
    tool: 'pencil',
    canUndo: false,
    canRedo: false,
    onSizeChange: vi.fn(),
    onToolChange: vi.fn(),
    onUndo: vi.fn(),
    onRedo: vi.fn(),
    onClear: vi.fn(),
    onExportPng: vi.fn(),
    onCopyLink: vi.fn(),
    onSaveToServer: vi.fn(),
    saving: false,
    ...overrides,
  };
  render(<Toolbar {...props} />);
  return props;
}

describe('Toolbar', () => {
  it('marks the active tool with aria-pressed and reports tool clicks', async () => {
    const user = userEvent.setup();
    const props = renderToolbar({ tool: 'pencil' });

    expect(screen.getByRole('button', { name: 'Pencil' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Eraser' })).toHaveAttribute('aria-pressed', 'false');

    await user.click(screen.getByRole('button', { name: 'Fill' }));
    expect(props.onToolChange).toHaveBeenCalledWith('fill');
  });

  it('disables undo and redo when there is nothing to undo or redo', () => {
    renderToolbar({ canUndo: false, canRedo: false });
    expect(screen.getByRole('button', { name: 'Undo' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Redo' })).toBeDisabled();
  });

  it('exposes the grid size as an accessible select', async () => {
    const user = userEvent.setup();
    const props = renderToolbar({ size: 32 });

    const select = screen.getByRole('combobox', { name: 'Grid size' });
    expect(select).toHaveValue('32');
    await user.selectOptions(select, '64');
    expect(props.onSizeChange).toHaveBeenCalledWith(64);
  });
});
