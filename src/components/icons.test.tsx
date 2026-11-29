import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import * as icons from './icons';
import { Logo } from './Logo';

describe('icons', () => {
  it.each(Object.entries(icons))('%s renders a decorative svg', (_name, Icon) => {
    const { container } = render(<Icon />);
    const svg = container.querySelector('svg');
    expect(svg).not.toBeNull();
    expect(svg).toHaveAttribute('aria-hidden', 'true');
  });

  it('renders the brand logo as a decorative svg', () => {
    const { container } = render(<Logo />);
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });
});
