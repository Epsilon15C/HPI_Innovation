import React from 'react';
import { Plus, ChevronRight } from 'lucide-react';
import { Evaluation } from '../types/hpi';
import { EvaluationsTable } from './EvaluationsTable';
import {reportListStatus,type ReportIdentity} from '../services/reportIdentity';

interface DashboardViewProps {
  records: Evaluation[];
  identities?:Map<string,ReportIdentity>;
  onCreate: () => void;
  onOpen: (id: string) => void;
  onViewAll: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  records,
  identities,
  onCreate,
  onOpen,
  onViewAll
}) => {
  const totalCount = records.length;
  const finalizedCount=records.filter(r=>reportListStatus(r,identities?.get(r.id))==='Finalizado').length;
  const unsavedCount=records.filter(r=>!r.savedRevision&&!identities?.get(r.id)?.persisted).length;

  return (
    <>
      <div className="page-head">
        <div>
          <div className="eyebrow">PANEL GENERAL</div>
          <h1>Gestión de evaluaciones</h1>
          <p>Seguimiento de informes de evaluación técnica de cilindros hidráulicos.</p>
        </div>
        <button className="primary" onClick={onCreate}>
          <Plus size={17} /> Nueva evaluación
        </button>
      </div>

      <div className="stats">
        <div className="stat">
          <span>Informes</span>
          <b>{totalCount}</b>
          <small>En este navegador</small>
        </div>
        <div className="stat">
          <span>En edición</span>
          <b>{totalCount-finalizedCount}</b>
        </div>
        <div className="stat">
          <span>Finalizados</span>
          <b>{finalizedCount}</b>
        </div>
        <div className="stat">
          <span>Sin guardar</span>
          <b>{unsavedCount}</b>
        </div>
      </div>

      <div className="section">
        <div className="section-head">
          <h2>Evaluaciones recientes</h2>
          <button className="text-link" onClick={onViewAll}>
            Ver todas <ChevronRight size={16} />
          </button>
        </div>
        <EvaluationsTable rows={records.slice(0, 5)} identities={identities} onOpen={onOpen} />
      </div>

    </>
  );
};
