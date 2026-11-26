import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SealKitReferencePanel } from './SealKitReferencePanel';
import { makeEvaluation } from '../../test/fixtures';

const sampleComponents = [
  {
    id: '11111111-1111-4111-8111-111111111111',
    code: 'CMP-000001',
    revision: 1,
    updatedAt: '2026-11-26T10:00:00Z',
    data: {
      descripcion: 'CILINDRO HIDRAULICO',
      marca: 'SANDVICK',
      modelo: 'LH203',
      parte: '56013865',
      aplicacion: 'LEVANTE',
    },
    seals: {
      kitPn: 'SDK-56019158',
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
  },
];

describe('SealKitReferencePanel (SDD 060 - precarga exacta + búsqueda manual)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('precarga automáticamente los sellos cuando el componente de la sección 2 coincide exactamente con el catálogo', async () => {
    const user = userEvent.setup();
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => sampleComponents,
      }),
    );

    const onUpdate = vi.fn();
    const evaluation = makeEvaluation({
      descripcion: 'CILINDRO HIDRAULICO',
      marca: 'SANDVICK',
      modelo: 'LH203',
      parte: '56013865',
      aplicacion: 'LEVANTE',
      repuestos: [],
    });

    render(<SealKitReferencePanel current={evaluation} onUpdate={onUpdate} />);

    // Sin escribir en el buscador, muestra automáticamente el kit y despiece del componente elegido
    await waitFor(() => {
      expect(screen.getByText('SDK-56019158')).toBeInTheDocument();
    });
    expect(screen.getByText('LIMPIADOR')).toBeInTheDocument();
    expect(screen.getByText('AN-49')).toBeInTheDocument();

    // No agrega al punto 7 automáticamente hasta que el evaluador haga clic
    expect(onUpdate).not.toHaveBeenCalled();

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

  it('no muestra falsos positivos si solo coincide parcialmente; permite buscar manualmente', async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => sampleComponents,
    });
    vi.stubGlobal('fetch', fetchMock);

    const onUpdate = vi.fn();
    const evaluation = makeEvaluation({ descripcion: '', parte: '56013865', repuestos: [] });

    render(<SealKitReferencePanel current={evaluation} onUpdate={onUpdate} />);

    expect(fetchMock).not.toHaveBeenCalled();
    expect(screen.queryByText('SDK-56019158')).not.toBeInTheDocument();

    const searchInput = screen.getByRole('searchbox', {
      name: /Buscar sellos por P\/N cilindro/i,
    });
    await user.type(searchInput, '56013865');

    await waitFor(() => {
      expect(screen.getByText('SDK-56019158')).toBeInTheDocument();
    });
  });

  it('evita duplicar Kit de sellos y ofrece actualizar N/P cuando difiere', async () => {
    const user = userEvent.setup();
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => sampleComponents,
      }),
    );

    const onUpdate = vi.fn();
    const evaluation = makeEvaluation({
      parte: '',
      repuestos: [{ item: 1, descripcion: 'Kit de sellos', np: '', cantidad: '1' }],
    });

    render(<SealKitReferencePanel current={evaluation} onUpdate={onUpdate} />);

    const searchInput = screen.getByRole('searchbox', {
      name: /Buscar sellos por P\/N cilindro/i,
    });
    await user.type(searchInput, 'SDK-56019158');

    const updateBtn = await screen.findByRole('button', {
      name: /Actualizar N\/P del Kit en punto 7/i,
    });
    await user.click(updateBtn);
    expect(onUpdate).toHaveBeenCalledWith({
      repuestos: [{ item: 1, descripcion: 'Kit de sellos', np: 'SDK-56019158', cantidad: '1' }],
    });
  });
});
