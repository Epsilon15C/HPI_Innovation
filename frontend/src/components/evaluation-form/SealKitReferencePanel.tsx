import React, { useMemo, useState } from 'react';
import { Check, EyeOff, Layers, Plus, RefreshCw, Search } from 'lucide-react';
import type { Evaluation } from '../../types/hpi';
import {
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

  const handleQueryChange = (value: string) => {
    setQuery(value);
    if (value.trim() && catalog === null) {
      void ensureCatalogLoaded();
    }
  };

  const matches = useMemo(() => {
    const q = query.trim();
    if (!q || !catalog) return [];
    const withSeals = catalog.filter(
      (c) => Boolean(c.seals?.kitPn) || Boolean(c.seals?.items?.length),
    );
    return filterComponentCatalog(withSeals, q).slice(0, 25);
  }, [catalog, query]);

  const selected: HydraulicComponent | undefined = useMemo(
    () => matches.find((m) => m.id === selectedId) || matches[0],
    [matches, selectedId],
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
      className="section form-section"
      aria-label="Referencia interna de sellos"
      style={{
        background: '#f8fafc',
        border: '1px dashed #94a3b8',
        borderLeft: '4px solid #0284c7',
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          flexWrap: 'wrap',
          gap: '10px',
          marginBottom: '10px',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <Layers size={18} style={{ color: '#0369a1' }} />
            <h2 style={{ margin: 0, fontSize: '16px', color: '#0f172a' }}>
              Referencia interna de sellos (BD de taller)
            </h2>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                fontSize: '11px',
                fontWeight: 600,
                background: '#e0f2fe',
                color: '#0369a1',
                padding: '2px 8px',
                borderRadius: '999px',
              }}
            >
              <EyeOff size={12} /> Solo taller · No sale en el informe ni al cliente
            </span>
          </div>
          <p className="subtle" style={{ margin: '4px 0 0 0' }}>
            Busca manualmente por <strong>P/N cilindro</strong>, <strong>P/N kit</strong>,
            componente, marca, modelo o aplicación para ver el despiece histórico de sellos y
            agregar el resumen al punto 7.
          </p>
        </div>

        <button
          type="button"
          className="outline"
          style={{ fontSize: '12px', padding: '5px 10px' }}
          onClick={() => setExpanded((v) => !v)}
        >
          {expanded ? 'Ocultar detalle' : 'Mostrar detalle'}
        </button>
      </div>

      {expanded && (
        <>
          <div
            style={{
              display: 'flex',
              gap: '8px',
              alignItems: 'center',
              flexWrap: 'wrap',
              marginBottom: '12px',
            }}
          >
            <label
              style={{
                flex: '1 1 280px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                background: '#ffffff',
                border: '1px solid #cbd5e1',
                borderRadius: '6px',
                padding: '6px 10px',
              }}
            >
              <Search size={15} style={{ color: '#64748b' }} />
              <input
                type="search"
                aria-label="Buscar sellos por P/N cilindro, P/N kit, modelo o marca"
                placeholder="Escribe P/N cilindro, P/N kit, modelo, marca o N. Parte de sello…"
                value={query}
                onChange={(e) => handleQueryChange(e.target.value)}
                onFocus={() => void ensureCatalogLoaded()}
                style={{
                  border: 'none',
                  outline: 'none',
                  width: '100%',
                  fontSize: '13px',
                  background: 'transparent',
                }}
              />
            </label>
            {query && (
              <button
                type="button"
                className="outline"
                style={{ fontSize: '12px', padding: '6px 10px' }}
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
            <p role="alert" style={{ color: '#b91c1c', fontSize: '13px', margin: '6px 0' }}>
              {error}
            </p>
          )}

          {!loading && !error && query.trim() && !selected && (
            <p className="subtle" style={{ margin: '4px 0' }}>
              No se encontraron componentes con sellos para &ldquo;{query.trim()}&rdquo;. Puedes
              registrarlos o importar el Excel en <strong>Maestros → Componentes</strong>.
            </p>
          )}

          {!loading && selected && (
            <div
              style={{
                background: '#ffffff',
                border: '1px solid #cbd5e1',
                borderRadius: '8px',
                padding: '12px 14px',
              }}
            >
              {matches.length > 1 && (
                <div style={{ marginBottom: '10px' }}>
                  <label style={{ fontSize: '12px', fontWeight: 600, color: '#334155' }}>
                    Coincidencias encontradas ({matches.length}):{' '}
                    <select
                      aria-label="Seleccionar componente con sellos"
                      value={selected.id}
                      onChange={(e) => setSelectedId(e.target.value)}
                      style={{
                        marginLeft: '6px',
                        padding: '4px 8px',
                        borderRadius: '6px',
                        border: '1px solid #cbd5e1',
                        fontSize: '12px',
                      }}
                    >
                      {matches.map((m) => (
                        <option key={m.id} value={m.id}>
                          {[
                            m.data.parte ? `P/N ${m.data.parte}` : 'Sin P/N cilindro',
                            m.seals?.kitPn ? `Kit ${m.seals.kitPn}` : 'Sin P/N kit',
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

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '10px',
                  marginBottom: '10px',
                  paddingBottom: '10px',
                  borderBottom: '1px solid #e2e8f0',
                }}
              >
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', fontSize: '12px' }}>
                  <span>
                    <strong>P/N Cilindro:</strong>{' '}
                    <code>{selected.data.parte || 'Sin registrar'}</code>
                  </span>
                  <span>
                    <strong>P/N Kit de sello:</strong>{' '}
                    <code style={{ color: '#0369a1', fontWeight: 700 }}>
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
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      fontSize: '12px',
                      fontWeight: 600,
                      color: '#166534',
                      background: '#dcfce7',
                      padding: '6px 10px',
                      borderRadius: '6px',
                    }}
                  >
                    <Check size={14} /> Kit de sellos ya agregado al punto 7
                  </span>
                ) : (
                  <button
                    type="button"
                    className="primary"
                    onClick={handleApplyKitToSection7}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      fontSize: '12px',
                      padding: '7px 12px',
                    }}
                  >
                    {existingKitRow ? <RefreshCw size={14} /> : <Plus size={14} />}
                    {existingKitRow
                      ? 'Actualizar N/P del Kit en punto 7'
                      : 'Agregar Kit de sellos al punto 7'}
                  </button>
                )}
              </div>

              <div
                style={{ fontSize: '12px', fontWeight: 600, color: '#334155', marginBottom: '6px' }}
              >
                Despiece de sellos de referencia ({sealItems.length} ítems)
              </div>
              {sealItems.length === 0 ? (
                <p className="subtle" style={{ margin: 0 }}>
                  Este componente solo tiene código de kit (sin despiece individual cargado).
                </p>
              ) : (
                <div
                  style={{
                    maxHeight: '260px',
                    overflowY: 'auto',
                    border: '1px solid #e2e8f0',
                    borderRadius: '6px',
                  }}
                >
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
                    <thead>
                      <tr style={{ background: '#f1f5f9', textAlign: 'left' }}>
                        <th style={{ padding: '6px 8px', borderBottom: '1px solid #e2e8f0' }}>#</th>
                        <th style={{ padding: '6px 8px', borderBottom: '1px solid #e2e8f0' }}>
                          DESCRIPCIÓN
                        </th>
                        <th style={{ padding: '6px 8px', borderBottom: '1px solid #e2e8f0' }}>
                          N. PARTE
                        </th>
                        <th style={{ padding: '6px 8px', borderBottom: '1px solid #e2e8f0' }}>
                          DIMENSIONES
                        </th>
                        <th
                          style={{
                            padding: '6px 8px',
                            borderBottom: '1px solid #e2e8f0',
                            textAlign: 'center',
                          }}
                        >
                          CANT.
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {sealItems.map((item, idx) => (
                        <tr
                          key={`${item.partNumber}-${idx}`}
                          style={{ borderBottom: '1px solid #f1f5f9' }}
                        >
                          <td style={{ padding: '5px 8px', color: '#64748b' }}>{idx + 1}</td>
                          <td style={{ padding: '5px 8px', fontWeight: 600 }}>{item.descripcion}</td>
                          <td style={{ padding: '5px 8px', fontFamily: 'monospace' }}>
                            {item.partNumber || '—'}
                          </td>
                          <td style={{ padding: '5px 8px', color: '#334155' }}>
                            {item.dimensions || '—'}
                          </td>
                          <td style={{ padding: '5px 8px', textAlign: 'center', fontWeight: 600 }}>
                            {item.quantity}
                          </td>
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
