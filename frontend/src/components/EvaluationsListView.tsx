import React, { useState } from 'react';
import { Plus, Search } from 'lucide-react';
import { Evaluation } from '../types/hpi';
import { EvaluationsTable } from './EvaluationsTable';

interface EvaluationsListViewProps {
  records: Evaluation[];
  onCreate: () => void;
  onOpen: (id: string) => void;
  onClone?: (evaluation: Evaluation) => void;
}

export const EvaluationsListView: React.FC<EvaluationsListViewProps> = ({
  records,
  onCreate,
  onOpen,
  onClone
}) => {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('Todos');

  const filtered = records.filter(r => {
    const matchesFilter = statusFilter === 'Todos' || r.estado === statusFilter;
    const searchTarget = [r.ot, r.cil, r.ev, r.cliente].join(' ').toLowerCase();
    const matchesQuery = searchTarget.includes(query.toLowerCase().trim());
    return matchesFilter && matchesQuery;
  });

  return (
    <>
      <div className="page-head">
        <div>
          <div className="eyebrow">REGISTROS</div>
          <h1>Evaluaciones</h1>
          <p>Consulta, retoma y gestiona informes técnicos según su estado de avance.</p>
        </div>
        <button className="primary" onClick={onCreate}>
          <Plus size={17} /> Nueva evaluación
        </button>
      </div>

      <div className="section">
        <div className="toolbar">
          <div className="search">
            <Search size={18} />
            <input
              placeholder="Buscar por OT, CIL, EV o cliente…"
              value={query}
              onChange={e => setQuery(e.target.value)}
            />
          </div>
          <select 
            value={statusFilter} 
            onChange={e => setStatusFilter(e.target.value)}
          >
            <option>Todos</option>
            <option>Borrador</option>
            <option>En revisión</option>
            <option>Aprobada</option>
            <option>Emitida</option>
          </select>
        </div>

        <EvaluationsTable rows={filtered} onOpen={onOpen} onClone={onClone} />
      </div>
    </>
  );
};
