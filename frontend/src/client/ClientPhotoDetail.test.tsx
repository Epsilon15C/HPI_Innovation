import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ClientPhotoDetail } from './ClientPhotoDetail';
import { makePhoto } from '../test/fixtures';

describe('ClientPhotoDetail', () => {
  it('renders centered light zoom modal with filename, zoom controls and close action', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const photo = makePhoto({ nombre: 'cap5.png' });

    render(<ClientPhotoDetail detailKey={photo.id} photo={photo} onClose={onClose} />);

    expect(screen.getByText('cap5.png')).toBeInTheDocument();
    expect(screen.getAllByText('100%').length).toBeGreaterThanOrEqual(1);

    // Zoom in button increases percentage
    const zoomInBtn = screen.getByTitle('Aumentar zoom');
    await user.click(zoomInBtn);
    expect(screen.getByText('125%')).toBeInTheDocument();

    // Reset button returns zoom to 100%
    const resetBtn = screen.getByTitle('Restablecer tamaño (100%)');
    await user.click(resetBtn);
    expect(screen.queryByText('125%')).not.toBeInTheDocument();

    // Close button invokes onClose
    await user.click(screen.getByRole('button', { name: /Cerrar fotografía/i }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
