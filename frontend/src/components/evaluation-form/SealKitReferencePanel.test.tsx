import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SealKitReferencePanel } from './SealKitReferencePanel';
import { makeEvaluation } from '../../test/fixtures';

const sampleKit = {
  id: '11111111-1111-4111-8111-111111111111',
  code: 'SEL-000001',
  revision: 1,
  updatedAt: '2026-11-26T10:00:00Z',
  data: {
    cylinderPn: '56013865',
    kitPn: 'SDK-56019158',
    componentName: 'CILINDRO HIDRAULICO DE LEVANTE',
    model: 'LH203',
    brand: 'SANDVICK',
    items: [
      {
        descripcion: 'LIMPIADOR',
        partNumber: 'AN-49',
        dimensions: 'ID 5-1/2" X OD 5-15/16"',
        quantity: 1,
      },
      {
        descripcion: 'ORING',
        partNumber: '568-256',
        dimensions: 'ID 5-3/4" X OD 6"',
        quantity: 2,
      },
    ],
  },
};

describe('SealKitReferencePanel (SDD 059)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('muestra el despiece interno de sellos y agrega Kit de sellos al punto 7 con N/P y cantidad 1', async () => {
    const user = userEvent.setup();
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ matchType: 'exact_pn', matches: [sampleKit] }),
      }),
    );

    const onUpdate = vi.fn();
    const evaluation = makeEvaluation({ parte: '56013865', repuestos: [] });

    render(<SealKitReferencePanel current={evaluation} onUpdate={onUpdate} />);

    await waitFor(() => {
      expect(screen.getByText('SDK-56019158')).toBeInTheDocument();
    });
    expect(screen.getByText(/Solo taller/i)).toBeInTheDocument();
    expect(screen.getByText('LIMPIADOR')).toBeInTheDocument();
    expect(screen.getByText('AN-49')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Agregar Kit de sellos al punto 7/i }));
    expect(onUpdate).toHaveBeenCalledWith({
      repuestos: [
        {
          item: 1,
          descripcion: 'Kit de sellos',
          np: 'SDK-56019158',
          cantidad: '1',
        },
      ],
    });
  });

  it('evita duplicar Kit de sellos y ofrece actualizar N/P cuando difiere', async () => {
    const user = userEvent.setup();
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ matchType: 'exact_pn', matches: [sampleKit] }),
      }),
    );

    const onUpdate = vi.fn();
    const evaluation = makeEvaluation({
      parte: '56013865',
      repuestos: [{ item: 1, descripcion: 'Kit de sellos', np: '', cantidad: '1' }],
    });

    render(<SealKitReferencePanel current={evaluation} onUpdate={onUpdate} />);

    const updateBtn = await screen.findByRole('button', {
      name: /Actualizar N\/P del Kit en punto 7/i,
    });
    await user.click(updateBtn);
    expect(onUpdate).toHaveBeenCalledWith({
      repuestos: [{ item: 1, descripcion: 'Kit de sellos', np: 'SDK-56019158', cantidad: '1' }],
    });
  });
});
