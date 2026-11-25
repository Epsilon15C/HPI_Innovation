import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { PhotoPresentation } from './PhotoPresentation';

describe('PhotoPresentation (SDD 053)', () => {
  it('opens workshop viewer with zoom and rotation controls without pixel-enhancement action', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(
      <PhotoPresentation
        photo={{
          id: 'p1',
          nombre: 'camisa-ingreso.jpg',
          dataUrl: '/api/local/media/11111111-1111-4111-8111-111111111111',
          rotation: 0,
        }}
        onChange={onChange}
      />,
    );

    await user.click(screen.getByRole('button', { name: /ampliar fotografía camisa-ingreso\.jpg/i }));

    expect(screen.getByRole('dialog', { name: /fotografía camisa-ingreso\.jpg/i })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: /zoom de fotografía/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /ajustar orientación/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /ver detalle \/ realce/i })).not.toBeInTheDocument();
  });
});
