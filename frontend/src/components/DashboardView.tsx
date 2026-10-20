import React from 'react';
import { Plus, ChevronRight, LockKeyhole } from 'lucide-react';
import { Evaluation } from '../types/hpi';
import { EvaluationsTable } from './EvaluationsTable';

interface DashboardViewProps {
  records: Evaluation[];
  onCreate: () => void;
  onOpen: (id: string) => void;
  onViewAll: () => void;
  onClone?: (evaluation: Evaluation) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  records,
  onCreate,
  onOpen,
  onViewAll,
  onClone
}) => {
  const totalCount = records.length;
  const draftCount = records.filter(r => r.estado === 'Borrador').length;
  const reviewCount = records.filter(r => r.estado === 'En revisión').length;
  const issuedCount = records.filter(r => r.estado === 'Emitida').length;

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
          <span>Total Evaluaciones</span>
          <b>{totalCount}</b>
          <small>Registros en memoria local</small>
        </div>
        <div className="stat">
          <span>Borradores</span>
          <b>{draftCount}</b>
          <small>En preparación técnica</small>
        </div>
        <div className="stat">
          <span>En revisión</span>
          <b>{reviewCount}</b>
          <small>Listos para inspección final</small>
        </div>
        <div className="stat">
          <span>Emitidos</span>
          <b>{issuedCount}</b>
          <small>Informes oficiales históricos</small>
        </div>
      </div>

      <div className="section">
        <div className="section-head">
          <h2>Evaluaciones recientes</h2>
          <button className="text-link" onClick={onViewAll}>
            Ver todas <ChevronRight size={16} />
          </button>
        </div>
        <EvaluationsTable rows={records.slice(0, 5)} onOpen={onOpen} onClone={onClone} />
      </div>

      <div className="info-panel">
        <LockKeyhole size={20} />
        <div>
          <strong>Acceso interno HPI (Decisión D-HPI-027)</strong>
          <p>
            El sistema no requiere inicio de sesión ni administración de roles. Todo usuario que acceda
            a la plataforma tiene idénticos privilegios de edición, aprobación y emisión. La delimitación
            de red (VPN/perímetro privado) se resolverá en la etapa de infraestructura antes de cargar datos reales.
          </p>
        </div>
      </div>
    </>
  );
};
