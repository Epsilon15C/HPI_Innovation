import React from 'react';
import { ChevronRight } from 'lucide-react';
import { Evaluation, Status } from '../types/hpi';
import { normalizeOt } from '../utils/hpiRules';

interface EvaluationsTableProps {
  rows: Evaluation[];
  onOpen: (id: string) => void;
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

export const EvaluationsTable: React.FC<EvaluationsTableProps> = ({ rows, onOpen }) => {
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
            <th></th>
          </tr>
        </thead>
        <tbody>
          {rows.length > 0 ? (
            rows.map(r => (
              <tr key={r.id}>
                <td>
                  <b>{r.ev}</b>
                </td>
                <td>{r.ot ? `OT ${normalizeOt(r.ot)}` : '—'}</td>
                <td>{r.cliente || 'Sin cliente asignado'}</td>
                <td>{r.tipoCilindro || r.descripcion || 'Cilindro simple'}</td>
                <td>
                  <span className={`status ${getStatusClass(r.estado)}`}>
                    {r.estado}
                  </span>
                </td>
                <td>
                  <button 
                    className="row-open" 
                    onClick={() => onOpen(r.id)}
                  >
                    Abrir <ChevronRight size={15} />
                  </button>
                </td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={6} className="empty">
                No se encontraron evaluaciones registradas.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
};
