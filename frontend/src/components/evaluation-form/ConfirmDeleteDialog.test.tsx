import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ConfirmDeleteDialog } from './ConfirmDeleteDialog';

describe('ConfirmDeleteDialog', () => {
  it('renders item details and triggers confirm, cancel, and Escape', async () => {
    const user = userEvent.setup();
    const onCancel = vi.fn();
    const onConfirm = vi.fn();

    render(
      <ConfirmDeleteDialog
        label="Quitar componente"
        title="¿Eliminar componente?"
        itemName="Cilindro / camisa · Principal"
        description="Se quitará esta pieza."
        confirmLabel="Eliminar componente"
        onCancel={onCancel}
        onConfirm={onConfirm}
      />,
    );

    expect(screen.getByText('¿Eliminar componente?')).toBeInTheDocument();
    expect(screen.getByText('Cilindro / camisa · Principal')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Eliminar componente' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(onCancel).toHaveBeenCalledTimes(1);

    await user.keyboard('{Escape}');
    expect(onCancel).toHaveBeenCalledTimes(2);
  });
});
