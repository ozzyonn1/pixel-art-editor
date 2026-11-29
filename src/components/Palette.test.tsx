import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Palette, type PaletteProps } from './Palette';

function renderPalette(overrides: Partial<PaletteProps> = {}) {
  const props: PaletteProps = {
    selected: '#000000',
    customColors: [],
    onSelect: vi.fn(),
    onSaveCustom: vi.fn(),
    onRemoveCustom: vi.fn(),
    ...overrides,
  };
  render(<Palette {...props} />);
  return props;
}

describe('Palette', () => {
  it('shows the 16 default colors and marks the selected one', () => {
    renderPalette({ selected: '#ff004d' });
    const group = screen.getByRole('group', { name: 'Default colors' });
    expect(group.querySelectorAll('button')).toHaveLength(16);
    expect(screen.getByRole('button', { name: 'Color #ff004d' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('selects a swatch when it is clicked', async () => {
    const user = userEvent.setup();
    const props = renderPalette();
    await user.click(screen.getByRole('button', { name: 'Color #29adff' }));
    expect(props.onSelect).toHaveBeenCalledWith('#29adff');
  });

  it('disables Save for colors that are already in the palette', () => {
    renderPalette({ selected: '#000000' });
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
  });

  it('saves a new custom color and lets the user remove it', async () => {
    const user = userEvent.setup();
    const props = renderPalette({ selected: '#123456', customColors: ['#123456'] });
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Remove #123456 from palette' }));
    expect(props.onRemoveCustom).toHaveBeenCalledWith('#123456');
  });

  it('saves the selected color when it is new', async () => {
    const user = userEvent.setup();
    const props = renderPalette({ selected: '#654321' });
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(props.onSaveCustom).toHaveBeenCalledWith('#654321');
  });
});
