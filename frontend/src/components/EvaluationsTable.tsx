import React from 'react';
import { ChevronRight, Copy } from 'lucide-react';
import { Evaluation, Status } from '../types/hpi';
import { normalizeOt } from '../utils/hpiRules';
import {reportIdentity,reportListStatus,type ReportIdentity} from '../services/reportIdentity';

interface EvaluationsTableProps {
  rows: Evaluation[];
  identities?:Map<string,ReportIdentity>;
  onOpen: (id: string) => void;
  onClone?: (evaluation: Evaluation) => void;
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

export const EvaluationsTable: React.FC<EvaluationsTableProps> = ({ rows, identities, onOpen, onClone }) => {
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
            rows.map(r => {const identity=identities?.get(r.id)||reportIdentity(r),status=reportListStatus(r,identity);return (
              <tr key={r.id}>
                <td>
                  <b>{identity.primary}</b>
                  {identity.secondary&&<small className="evaluation-identity-secondary">{identity.secondary}</small>}
                </td>
                <td>{r.ot ? `OT ${normalizeOt(r.ot)}` : '—'}{r.nombreOt&&<small className="evaluation-identity-secondary">{r.nombreOt}</small>}</td>
                <td>{r.cliente || 'Sin cliente asignado'}</td>
                <td>{r.tipoCilindro || r.descripcion || 'Cilindro simple'}</td>
                <td>
                  <span className={`status ${status==='Finalizado'?'status-approved':getStatusClass(r.estado)}`}>
                    {status}
                  </span>
                </td>
                <td>
                  <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end', alignItems: 'center' }}>
                    {onClone && (
                      <button
                        type="button"
                        className="outline"
                        onClick={() => onClone(r)}
                        title="Duplicar evaluación como plantilla para cilindro gemelo"
                        style={{ fontSize: '11px', padding: '5px 8px', display: 'flex', alignItems: 'center', gap: '4px', borderColor: '#cbd5e1' }}
                      >
                        <Copy size={13} /> Duplicar
                      </button>
                    )}
                    <button
                      className="row-open"
                      onClick={() => onOpen(r.id)}
                    >
                      Abrir <ChevronRight size={15} />
                    </button>
                  </div>
                </td>
              </tr>
            );})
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
