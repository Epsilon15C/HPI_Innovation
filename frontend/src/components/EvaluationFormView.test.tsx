import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { EvaluationFormView } from './EvaluationFormView';
import { makeEvaluation } from '../test/fixtures';

vi.mock('../services/reportFiles', () => ({
  prepareReportDownload: vi.fn(),
  triggerReportDownload: vi.fn(),
  listReportFiles: vi.fn().mockResolvedValue([]),
  reportFileUrl: vi.fn((id: string) => `/api/local/files/${id}`),
}));

vi.mock('./CadSectionView', () => ({
  default: () => <div data-testid="cad-section-mock">Modelo 3D / Gemelo CAD</div>,
}));

beforeEach(() => {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue({
      ok: true,
      json: async () => [],
    }),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('EvaluationFormView (characterization)', () => {
  it('renders header actions and all 6 numbered section tabs', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    const onNavigate = vi.fn();
    const onUpdate = vi.fn();
    const onLoadOriginal = vi.fn();

    render(
      <EvaluationFormView
        current={makeEvaluation()}
        onUpdate={onUpdate}
        onSave={onSave}
        onNavigate={onNavigate}
        onLoadOriginal={onLoadOriginal}
      />,
    );

    expect(screen.getByText('INF-000011')).toBeInTheDocument();

    // All 6 top tabs keep their numbering
    expect(screen.getByRole('button', { name: /1\. Información general/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /2\. Componentes evaluados/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /3\. Control dimensional/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /4\. Repuestos y cierre/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /5\. Gestión documental/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /6\. Modelo 3D \(CAD\)/i })).toBeInTheDocument();

    // Header actions: Guardar avance and Volver a evaluaciones
    await user.click(screen.getByRole('button', { name: /Guardar avance/i }));
    expect(onSave).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: /Volver a evaluaciones/i }));
    expect(onNavigate).toHaveBeenCalledWith('evaluaciones');
  });

  it('shows unnumbered heading in tab 5 and Cierre y Trazabilidad in tab 6', async () => {
    const user = userEvent.setup();

    render(
      <EvaluationFormView
        current={makeEvaluation()}
        onUpdate={vi.fn()}
        onSave={vi.fn()}
        onNavigate={vi.fn()}
        onLoadOriginal={vi.fn()}
        onStateChange={vi.fn()}
      />,
    );

    // Tab 5: Gestión documental
    await user.click(screen.getByRole('button', { name: /5\. Gestión documental/i }));
    expect(screen.getByText('Gestión documental y entrega del informe')).toBeInTheDocument();
    expect(screen.queryByText('Cierre y Trazabilidad del Informe')).not.toBeInTheDocument();

    // Tab 6: Modelo 3D (CAD) hosts Cierre y Trazabilidad del Informe
    await user.click(screen.getByRole('button', { name: /6\. Modelo 3D \(CAD\)/i }));
    await waitFor(() => {
      expect(screen.getByTestId('cad-section-mock')).toBeInTheDocument();
    });
    expect(screen.getByText('Cierre y Trazabilidad del Informe')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Finalizar informe/i })).toBeInTheDocument();
  });
});
