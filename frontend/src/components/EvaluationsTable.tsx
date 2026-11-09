import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  ChevronRight,
  Copy,
  MoreVertical,
  Eye,
  FileText,
  Share2,
  CheckCircle2,
  RotateCcw,
  Trash2
} from 'lucide-react';
import { Evaluation, Status } from '../types/hpi';
import { normalizeOt } from '../utils/hpiRules';
import { reportIdentity, reportListStatus, type ReportIdentity } from '../services/reportIdentity';

interface EvaluationsTableProps {
  rows: Evaluation[];
  identities?: Map<string, ReportIdentity>;
  onOpen: (id: string) => void;
  onClone?: (evaluation: Evaluation) => void;
  onView?: (evaluation: Evaluation) => void;
  onFiles?: (evaluation: Evaluation) => void;
  onShare?: (evaluation: Evaluation) => void;
  onDelete?: (evaluation: Evaluation) => void;
  onStateChange?: (
    item: { id: string; documentCode?: string; ot: string; revision: number },
    target: 'borrador' | 'finalizado'
  ) => void;
}

interface MenuAnchorState {
  row: Evaluation;
  top: number;
  right: number;
  placement: 'bottom' | 'top';
}

export function getStatusClass(status: Status): string {
  switch (status) {
    case 'Borrador':
      return 'status-draft';
    case 'En revisión':
      return 'status-review';
    case 'Aprobada':
      return 'status-approved';
    case 'Emitida':
      return 'status-issued';
    default:
      return '';
  }
}

export const EvaluationsTable: React.FC<EvaluationsTableProps> = ({
  rows,
  identities,
  onOpen,
  onClone,
  onView,
  onFiles,
  onShare,
  onDelete,
  onStateChange,
}) => {
  const [menuAnchor, setMenuAnchor] = useState<MenuAnchorState | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuAnchor) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && menuRef.current.contains(e.target as Node)) {
        return;
      }
      setMenuAnchor(null);
    };

    const handleDismiss = () => {
      setMenuAnchor(null);
    };

    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('scroll', handleDismiss, true);
    window.addEventListener('resize', handleDismiss);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('scroll', handleDismiss, true);
      window.removeEventListener('resize', handleDismiss);
    };
  }, [menuAnchor]);

  const toggleMenu = (e: React.MouseEvent<HTMLButtonElement>, row: Evaluation) => {
    e.stopPropagation();
    if (menuAnchor?.row.id === row.id) {
      setMenuAnchor(null);
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const placement = spaceBelow < 310 && rect.top > 310 ? 'top' : 'bottom';

    setMenuAnchor({
      row,
      top: placement === 'bottom' ? rect.bottom + 4 : rect.top - 4,
      right: window.innerWidth - rect.right,
      placement,
    });
  };

  const activeRow = menuAnchor?.row;
  const activeIdentity = activeRow ? identities?.get(activeRow.id) || reportIdentity(activeRow) : null;
  const activeStatus = activeRow && activeIdentity ? reportListStatus(activeRow, activeIdentity) : '';
  const isFinalizadoActive = activeStatus === 'Finalizado';

  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>IDENTIFICADOR</th>
            <th>ORDEN DE TRABAJO</th>
            <th>CLIENTE</th>
            <th>TIPO / COMPONENTE</th>
            <th>ESTADO</th>
            <th>ACCIONES</th>
          </tr>
        </thead>
        <tbody>
          {rows.length > 0 ? (
            rows.map((r) => {
              const identity = identities?.get(r.id) || reportIdentity(r);
              const status = reportListStatus(r, identity);
              const isFinalizado = status === 'Finalizado';
              const isMenuOpen = menuAnchor?.row.id === r.id;

              return (
                <tr key={r.id}>
                  <td>
                    <b>{identity.primary}</b>
                    {identity.secondary && (
                      <small className="evaluation-identity-secondary">
                        {identity.secondary}
                      </small>
                    )}
                  </td>
                  <td>{r.ot ? `OT ${normalizeOt(r.ot)}` : '—'}</td>
                  <td>{r.cliente || 'Sin cliente asignado'}</td>
                  <td>{r.tipoCilindro || r.descripcion || 'Cilindro simple'}</td>
                  <td>
                    <span
                      className={`status ${
                        isFinalizado ? 'status-approved' : getStatusClass(r.estado)
                      }`}
                    >
                      {status}
                    </span>
                  </td>
                  <td>
                    <div
                      style={{
                        display: 'flex',
                        gap: '8px',
                        justifyContent: 'flex-end',
                        alignItems: 'center',
                      }}
                    >
                      {/* Botón de acción principal */}
                      <button
                        type="button"
                        className="row-open"
                        onClick={() => onOpen(r.id)}
                        title={isFinalizado ? 'Ver reporte completo' : 'Editar informe'}
                      >
                        {isFinalizado ? (
                          <>
                            Ver <Eye size={14} />
                          </>
                        ) : (
                          <>
                            Editar <ChevronRight size={14} />
                          </>
                        )}
                      </button>

                      {/* Botón trigger para menú de tres puntos */}
                      <button
                        type="button"
                        className="outline"
                        aria-label="Más opciones"
                        title="Más opciones de informe"
                        onClick={(e) => toggleMenu(e, r)}
                        style={{
                          padding: '5px 7px',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          borderRadius: '6px',
                          borderColor: isMenuOpen ? '#0284c7' : '#cbd5e1',
                          color: isMenuOpen ? '#0284c7' : '#475569',
                          background: isMenuOpen ? '#f0f9ff' : '#ffffff',
                          cursor: 'pointer',
                        }}
                      >
                        <MoreVertical size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })
          ) : (
            <tr>
              <td colSpan={6} className="empty">
                No se encontraron evaluaciones registradas.
              </td>
            </tr>
          )}
        </tbody>
      </table>

      {/* Menú flotante fuera de la tabla usando Portal para evitar recortes de overflow */}
      {menuAnchor &&
        activeRow &&
        createPortal(
          <div
            ref={menuRef}
            className="table-dropdown-menu"
            style={{
              position: 'fixed',
              right: `${menuAnchor.right}px`,
              ...(menuAnchor.placement === 'bottom'
                ? { top: `${menuAnchor.top}px` }
                : { bottom: `${window.innerHeight - menuAnchor.top}px` }),
              background: '#ffffff',
              border: '1px solid #e2e8f0',
              borderRadius: '8px',
              boxShadow:
                '0 10px 25px -5px rgba(0,0,0,0.15), 0 8px 10px -6px rgba(0,0,0,0.1)',
              minWidth: '210px',
              zIndex: 9999,
              padding: '6px 0',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            {onView && (
              <button
                type="button"
                className="table-dropdown-item"
                onClick={() => {
                  setMenuAnchor(null);
                  onView(activeRow);
                }}
              >
                <Eye size={15} style={{ color: '#0284c7' }} /> Ver reporte completo
              </button>
            )}

            {onFiles && (
              <button
                type="button"
                className="table-dropdown-item"
                onClick={() => {
                  setMenuAnchor(null);
                  onFiles(activeRow);
                }}
              >
                <FileText size={15} style={{ color: '#64748b' }} /> Archivos Word / PDF
              </button>
            )}

            {onShare && (
              <button
                type="button"
                className="table-dropdown-item"
                onClick={() => {
                  setMenuAnchor(null);
                  onShare(activeRow);
                }}
              >
                <Share2 size={15} style={{ color: '#0284c7' }} /> Compartir con cliente
              </button>
            )}

            {onClone && (
              <button
                type="button"
                className="table-dropdown-item"
                onClick={() => {
                  setMenuAnchor(null);
                  onClone(activeRow);
                }}
              >
                <Copy size={15} style={{ color: '#64748b' }} /> Duplicar evaluación
              </button>
            )}

            {onStateChange && (
              <>
                <div
                  style={{
                    height: '1px',
                    background: '#e2e8f0',
                    margin: '4px 0',
                  }}
                />
                {isFinalizadoActive ? (
                  <button
                    type="button"
                    className="table-dropdown-item"
                    onClick={() => {
                      setMenuAnchor(null);
                      onStateChange(
                        {
                          id: activeRow.id,
                          documentCode: activeRow.documentCode,
                          ot: activeRow.ot,
                          revision: activeRow.savedRevision || 1,
                        },
                        'borrador'
                      );
                    }}
                  >
                    <RotateCcw size={15} style={{ color: '#d97706' }} /> Volver a editar
                  </button>
                ) : (
                  <button
                    type="button"
                    className="table-dropdown-item"
                    onClick={() => {
                      setMenuAnchor(null);
                      onStateChange(
                        {
                          id: activeRow.id,
                          documentCode: activeRow.documentCode,
                          ot: activeRow.ot,
                          revision: activeRow.savedRevision || 1,
                        },
                        'finalizado'
                      );
                    }}
                  >
                    <CheckCircle2 size={15} style={{ color: '#16a34a' }} /> Finalizar informe
                  </button>
                )}
              </>
            )}

            {onDelete && (
              <>
                <div
                  style={{
                    height: '1px',
                    background: '#e2e8f0',
                    margin: '4px 0',
                  }}
                />
                <button
                  type="button"
                  className="table-dropdown-item table-dropdown-item-danger"
                  onClick={() => {
                    setMenuAnchor(null);
                    onDelete(activeRow);
                  }}
                >
                  <Trash2 size={15} /> Eliminar informe
                </button>
              </>
            )}
          </div>,
          document.body
        )}
    </div>
  );
};
