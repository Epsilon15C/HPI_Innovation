import React, { useEffect, useMemo, useState } from 'react';
import { Check, EyeOff, Layers, Plus, RefreshCw, Search } from 'lucide-react';
import type { Evaluation } from '../../types/hpi';
import {
  componentSignature,
  filterComponentCatalog,
  type HydraulicComponent,
} from '../../../../shared/component-catalog';
import { listComponentCatalog } from '../../services/componentCatalog';

interface SealKitReferencePanelProps {
  current: Evaluation;
  onUpdate: (changes: Partial<Evaluation> | ((latest: Evaluation) => Partial<Evaluation>)) => void;
}

const isKitRow = (descripcion: string) =>
  descripcion
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase() === 'kit de sellos';

export const SealKitReferencePanel: React.FC<SealKitReferencePanelProps> = ({
  current,
  onUpdate,
}) => {
  const [query, setQuery] = useState('');
  const [catalog, setCatalog] = useState<HydraulicComponent[] | null>(null);
  const [selectedId, setSelectedId] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [expanded, setExpanded] = useState(true);

  const ensureCatalogLoaded = async () => {
    if (catalog !== null || loading) return;
    setLoading(true);
    setError('');
    try {
      const rows = await listComponentCatalog();
      setCatalog(rows);
    } catch (err) {
      setError((err as Error).message || 'No se pudo consultar el catálogo de componentes.');
    } finally {
      setLoading(false);
    }
  };

  const hasCurrentComponent = Boolean((current.descripcion || '').trim());
  const currentSig = useMemo(
    () =>
      componentSignature({
        descripcion: current.descripcion || '',
        marca: current.marca || '',
        modelo: current.modelo || '',
        parte: current.parte || '',
        aplicacion: current.aplicacion || '',
      }),
    [current.descripcion, current.marca, current.modelo, current.parte, current.aplicacion],
  );

  useEffect(() => {
    if (hasCurrentComponent && catalog === null) {
      void ensureCatalogLoaded();
    }
  }, [hasCurrentComponent, catalog]);

  const handleQueryChange = (value: string) => {
    setQuery(value);
    if (value.trim() && catalog === null) {
      void ensureCatalogLoaded();
    }
  };

  const withSeals = useMemo(
    () =>
      (catalog || []).filter((c) => Boolean(c.seals?.kitPn) || Boolean(c.seals?.items?.length)),
    [catalog],
  );

  const matches = useMemo(() => {
    const q = query.trim();
    if (!q) return [];
    return filterComponentCatalog(withSeals, q).slice(0, 25);
  }, [withSeals, query]);

  const autoMatch = useMemo(() => {
    if (query.trim() || !hasCurrentComponent) return undefined;
    return withSeals.find((c) => componentSignature(c.data) === currentSig);
  }, [query, hasCurrentComponent, withSeals, currentSig]);

  const selected: HydraulicComponent | undefined = useMemo(
    () => (query.trim() ? matches.find((m) => m.id === selectedId) || matches[0] : autoMatch),
    [query, matches, selectedId, autoMatch],
  );

  const existingKitIndex = current.repuestos.findIndex((r) => isKitRow(r.descripcion || ''));
  const existingKitRow = existingKitIndex >= 0 ? current.repuestos[existingKitIndex] : null;
  const targetKitPn = (selected?.seals?.kitPn || '').trim();
  const alreadySynced =
    existingKitRow !== null && (existingKitRow.np || '').trim() === targetKitPn;

  const handleApplyKitToSection7 = () => {
    if (!selected) return;
    const nextNp = (selected.seals?.kitPn || '').trim();
    if (existingKitIndex >= 0) {
      onUpdate({
        repuestos: current.repuestos.map((row, idx) =>
          idx === existingKitIndex ? { ...row, np: nextNp, cantidad: row.cantidad || '1' } : row,
        ),
      });
      return;
    }
    onUpdate({
      repuestos: [
        ...current.repuestos,
        {
          item: current.repuestos.length + 1,
          descripcion: 'Kit de sellos',
          np: nextNp,
          cantidad: '1',
        },
      ],
    });
  };

  const sealItems = selected?.seals?.items || [];

  return (
    <div
      className="section form-section seal-ref-panel"
      aria-label="Referencia interna de sellos"
    >
      <div className="seal-ref-head">
        <div>
          <div className="seal-ref-title-row">
            <Layers size={18} className="seal-ref-icon" />
            <h2>Referencia interna de sellos (BD de taller)</h2>
            <span className="seal-ref-badge">
              <EyeOff size={12} /> Solo taller · No sale en el informe ni al cliente
            </span>
          </div>
          <p className="subtle seal-ref-sub">
            Busca manualmente por <strong>NP cilindro</strong>, <strong>NP kit</strong>,
            componente, marca, modelo o aplicación para ver el despiece histórico de sellos y
            agregar el resumen al punto 7.
          </p>
        </div>

        <button
          type="button"
          className="outline seal-ref-btn-sm"
          onClick={() => setExpanded((v) => !v)}
        >
          {expanded ? 'Ocultar detalle' : 'Mostrar detalle'}
        </button>
      </div>

      {expanded && (
        <>
          <div className="seal-ref-search-row">
            <label className="seal-ref-search-box">
              <Search size={15} />
              <input
                type="search"
                aria-label="Buscar sellos por P/N cilindro, P/N kit, modelo o marca"
                placeholder="Escribe NP cilindro, NP kit, modelo, marca o NP de sello…"
                value={query}
                onChange={(e) => handleQueryChange(e.target.value)}
                onFocus={() => void ensureCatalogLoaded()}
              />
            </label>
            {query && (
              <button
                type="button"
                className="outline seal-ref-btn-sm"
                onClick={() => {
                  setQuery('');
                  setSelectedId('');
                }}
              >
                Limpiar búsqueda
              </button>
            )}
          </div>

          {loading && (
            <p className="subtle" role="status">
              Cargando catálogo de sellos…
            </p>
          )}
          {error && (
            <p role="alert" className="seal-ref-error">
              {error}
            </p>
          )}

          {!loading && !error && query.trim() && !selected && (
            <p className="subtle seal-ref-empty">
              No se encontraron componentes con sellos para &ldquo;{query.trim()}&rdquo;. Puedes
              registrarlos o importar el Excel en <strong>Maestros → Componentes</strong>.
            </p>
          )}

          {!loading && selected && (
            <div className="seal-ref-card">
              {matches.length > 1 && (
                <div className="seal-ref-picker">
                  <label>
                    Coincidencias encontradas ({matches.length}):{' '}
                    <select
                      aria-label="Seleccionar componente con sellos"
                      value={selected.id}
                      onChange={(e) => setSelectedId(e.target.value)}
                    >
                      {matches.map((m) => (
                        <option key={m.id} value={m.id}>
                          {[
                            m.data.parte ? `NP ${m.data.parte}` : 'Sin NP cilindro',
                            m.seals?.kitPn ? `Kit ${m.seals.kitPn}` : 'Sin NP kit',
                            m.data.descripcion,
                            m.data.aplicacion,
                            m.data.marca,
                            m.data.modelo,
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              )}

              <div className="seal-ref-summary">
                <div className="seal-ref-meta">
                  <span>
                    <strong>NP Cilindro:</strong>{' '}
                    <code>{selected.data.parte || 'Sin registrar'}</code>
                  </span>
                  <span>
                    <strong>NP Kit sellos:</strong>{' '}
                    <code className="seal-ref-kit-code">
                      {selected.seals?.kitPn || 'Sin código de kit'}
                    </code>
                  </span>
                  <span>
                    <strong>Componente:</strong>{' '}
                    {[selected.data.descripcion, selected.data.aplicacion]
                      .filter(Boolean)
                      .join(' · ')}
                  </span>
                  {(selected.data.marca || selected.data.modelo) && (
                    <span>
                      <strong>Equipo:</strong>{' '}
                      {[selected.data.marca, selected.data.modelo].filter(Boolean).join(' · ')}
                    </span>
                  )}
                </div>

                {alreadySynced ? (
                  <span className="seal-ref-synced">
                    <Check size={14} /> Kit de sellos ya agregado al punto 7
                  </span>
                ) : (
                  <button
                    type="button"
                    className="primary seal-ref-apply-btn"
                    onClick={handleApplyKitToSection7}
                  >
                    {existingKitRow ? <RefreshCw size={14} /> : <Plus size={14} />}
                    {existingKitRow
                      ? 'Actualizar N/P del Kit en punto 7'
                      : 'Agregar Kit de sellos al punto 7'}
                  </button>
                )}
              </div>

              <div className="seal-ref-list-title">
                Despiece de sellos de referencia ({sealItems.length} ítems)
              </div>
              {sealItems.length === 0 ? (
                <p className="subtle" style={{ margin: 0 }}>
                  Este componente solo tiene código de kit (sin despiece individual cargado).
                </p>
              ) : (
                <div className="seal-ref-table-wrap">
                  <table className="seal-ref-table">
                    <thead>
                      <tr>
                        <th>#</th>
                        <th>DESCRIPCIÓN SELLO</th>
                        <th>NP SELLO</th>
                        <th>DIMENSIONES</th>
                        <th className="seal-ref-td-qty">CANT.</th>
                      </tr>
                    </thead>
                    <tbody>
                      {sealItems.map((item, idx) => (
                        <tr key={`${item.partNumber}-${idx}`}>
                          <td className="seal-ref-td-idx">{idx + 1}</td>
                          <td className="seal-ref-td-desc">{item.descripcion}</td>
                          <td className="seal-ref-td-np">{item.partNumber || '—'}</td>
                          <td className="seal-ref-td-dims">{item.dimensions || '—'}</td>
                          <td className="seal-ref-td-qty">{item.quantity}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
};
