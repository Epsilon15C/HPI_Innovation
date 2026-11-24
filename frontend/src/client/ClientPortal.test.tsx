import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ClientReport } from './ClientPortal';
import { makeComponent, makeEvaluation, makePhoto } from '../test/fixtures';

vi.mock('../components/CadModelViewer', () => {
  const MockViewer = ({ filename }: { filename?: string }) => (
    <div data-testid="cad-model-viewer-mock">CAD Viewer: {filename || 'default'}</div>
  );
  return { default: MockViewer, CadModelViewer: MockViewer };
});

function mockPortalPackage(overrides: Record<string, unknown> = {}) {
  const { report: reportOverrides, ...restOverrides } = overrides;
  const report = makeEvaluation({
    componentesEvaluados: [
      makeComponent({
        id: 'c-1',
        tipo: 'Cilindro / camisa',
        posicion: 'Principal',
        fotos: [
          makePhoto({ id: 'p-1', nombre: 'camisa-1.png' }),
          makePhoto({ id: 'p-2', nombre: 'camisa-2.png' }),
          makePhoto({ id: 'p-3', nombre: 'camisa-3.png' }),
        ],
        comentario:
          '- Superficie bruñida presenta rayaduras leves.\n• Diámetro interior fuera de tolerancia.',
        recomendacion: 'Realizar bruñido mínimo en diámetro interior.',
      }),
      makeComponent({
        id: 'c-2',
        tipo: 'Pistón / émbolo',
        fotos: [makePhoto({ id: 'p-4', nombre: 'piston-1.png' })],
        comentario: 'Pistón en buen estado y medidas dentro de tolerancia.',
        recomendacion: 'Pulido general del pistón.',
      }),
    ],
    ...(reportOverrides as object),
  });

  const payload = {
    preview: false,
    assetBase: '/api/client/assets/',
    report,
    delivery: {
      revision: 1,
      clientName: 'FERREYROS',
      createdAt: '2026-11-23T18:00:00.000Z',
    },
    pdfUrl: '/api/client/del-1/pdf',
    ...restOverrides,
  };

  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue({
      ok: true,
      json: async () => payload,
    }),
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('ClientReport (ClientPortal)', () => {
  it('renders executive component cards with bullets for both multi-line and single-line items', async () => {
    mockPortalPackage();

    render(<ClientReport portalId="portal-1" deliveryId="del-1" />);

    await waitFor(() => {
      expect(screen.getByText('Componentes evaluados')).toBeInTheDocument();
    });

    // Card headers and photo counts
    expect(screen.getByText('01')).toBeInTheDocument();
    expect(screen.getByText('Cilindro / camisa')).toBeInTheDocument();
    expect(screen.getByText('3 fotografías')).toBeInTheDocument();
    expect(screen.getByText('02')).toBeInTheDocument();
    expect(screen.getByText('Pistón / émbolo')).toBeInTheDocument();
    expect(screen.getByText('1 fotografía')).toBeInTheDocument();

    // Multi-line observation strips leading bullets/hyphens and renders <li> items
    const articles = screen.getAllByRole('article');
    expect(articles).toHaveLength(2);

    const firstCardLists = within(articles[0]).getAllByRole('list');
    expect(firstCardLists).toHaveLength(2); // observation + recommendation
    expect(
      within(firstCardLists[0])
        .getAllByRole('listitem')
        .map((li) => li.textContent),
    ).toEqual([
      'Superficie bruñida presenta rayaduras leves.',
      'Diámetro interior fuera de tolerancia.',
    ]);
    // Single-line recommendation ALSO renders as a bulleted <li>
    expect(
      within(firstCardLists[1])
        .getAllByRole('listitem')
        .map((li) => li.textContent),
    ).toEqual(['Realizar bruñido mínimo en diámetro interior.']);

    // Second card: single-line observation & single-line recommendation BOTH have bullets
    const secondCardLists = within(articles[1]).getAllByRole('list');
    expect(secondCardLists).toHaveLength(2);
    expect(within(secondCardLists[0]).getAllByRole('listitem')).toHaveLength(1);
    expect(within(secondCardLists[1]).getAllByRole('listitem')).toHaveLength(1);
  });

  it('switches active photo when clicking thumbnails and opens zoom modal from main photo', async () => {
    const user = userEvent.setup();
    mockPortalPackage();

    render(<ClientReport portalId="portal-1" deliveryId="del-1" />);

    await waitFor(() => {
      expect(screen.getByText('1 / 3')).toBeInTheDocument();
    });

    const tabs = screen.getAllByRole('tab');
    expect(tabs).toHaveLength(3);
    expect(tabs[0]).toHaveAttribute('aria-selected', 'true');

    // Clicking second thumbnail updates main photo counter to 2 / 3
    await user.click(tabs[1]);
    expect(screen.getByText('2 / 3')).toBeInTheDocument();
    expect(tabs[1]).toHaveAttribute('aria-selected', 'true');

    // Clicking the main photo opens ClientPhotoDetail modal on camisa-2.png
    await user.click(screen.getByRole('button', { name: /Ampliar fotografía: camisa-2\.png/i }));
    expect(screen.getByText('camisa-2.png')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Cerrar fotografía/i })).toBeInTheDocument();
  });

  it('hides 3D tab without cadModel and shows it as default when cadModel exists', async () => {
    mockPortalPackage();
    const { unmount } = render(<ClientReport portalId="portal-1" deliveryId="del-1" />);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Resumen' })).toHaveAttribute(
        'aria-pressed',
        'true',
      );
    });
    expect(screen.queryByRole('button', { name: 'Inspección 3D' })).not.toBeInTheDocument();
    unmount();

    mockPortalPackage({
      report: {
        cadModel: {
          filename: 'cilindro.glb',
          dataUrl: 'data:model/gltf-binary;base64,Z2xURg==',
        },
      },
    });
    render(<ClientReport portalId="portal-1" deliveryId="del-1" />);

    await waitFor(() => {
      expect(screen.getByTestId('cad-model-viewer-mock')).toHaveTextContent('cilindro.glb');
    });
    expect(screen.getByRole('button', { name: 'Inspección 3D' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('displays PDF controls or empty hint in Informe tab', async () => {
    const user = userEvent.setup();
    mockPortalPackage({ pdfUrl: null, preview: true });

    render(<ClientReport portalId="portal-1" deliveryId="del-1" />);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Informe' })).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: 'Informe' }));
    expect(screen.getByText('Informe PDF aún no disponible')).toBeInTheDocument();
  });
});
