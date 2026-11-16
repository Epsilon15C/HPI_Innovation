import React, { useState } from 'react';
import { Plus, Search, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';
import { Evaluation } from '../types/hpi';
import { EvaluationsTable } from './EvaluationsTable';
import { ReportFilesDialog } from './ReportFilesDialog';
import { ShareReportDialog } from './ShareReportDialog';
import './page-navigator.css';
import { reportListStatus, type ReportIdentity } from '../services/reportIdentity';

interface EvaluationsListViewProps {
  records: Evaluation[];
  identities?: Map<string, ReportIdentity>;
  onCreate: () => void;
  onOpen: (id: string) => void;
  onClone?: (evaluation: Evaluation) => void;
  onView?: (evaluation: Evaluation) => void;
  onDelete?: (evaluation: Evaluation) => void;
  onStateChange?: (
    item: { id: string; documentCode?: string; ot: string; revision: number },
    target: 'borrador' | 'finalizado'
  ) => void;
}

function getPageNumbers(current: number, total: number): (number | '...')[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  if (current <= 4) {
    return [1, 2, 3, 4, 5, '...', total];
  }
  if (current >= total - 3) {
    return [1, '...', total - 4, total - 3, total - 2, total - 1, total];
  }
  return [1, '...', current - 1, current, current + 1, '...', total];
}

export const EvaluationsListView: React.FC<EvaluationsListViewProps> = ({
  records,
  identities,
  onCreate,
  onOpen,
  onClone,
  onView,
  onDelete,
  onStateChange,
}) => {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('Todos');
  const [pageSize, setPageSize] = useState<number>(10);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [filesFor, setFilesFor] = useState<Evaluation | null>(null);
  const [shareFor, setShareFor] = useState<Evaluation | null>(null);

  const handleQueryChange = (val: string) => {
    setQuery(val);
    setCurrentPage(1);
  };

  const handleStatusFilterChange = (val: string) => {
    setStatusFilter(val);
    setCurrentPage(1);
  };

  const handlePageSizeChange = (val: number) => {
    setPageSize(val);
    setCurrentPage(1);
  };

  const filtered = records.filter(r => {
    const matchesFilter = statusFilter === 'Todos' || reportListStatus(r, identities?.get(r.id)) === statusFilter;
    const searchTarget = [r.ot, r.cil, r.documentCode, r.cliente, identities?.get(r.id)?.primary].join(' ').toLowerCase();
    const matchesQuery = searchTarget.includes(query.toLowerCase().trim());
    return matchesFilter && matchesQuery;
  });

  const totalRows = filtered.length;
  const totalPages = Math.max(1, Math.ceil(totalRows / pageSize));
  const safePage = Math.min(currentPage, totalPages);

  const startIndex = (safePage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, totalRows);
  const paginatedRows = filtered.slice(startIndex, endIndex);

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
              placeholder="Buscar por informe, OT o cliente…"
              value={query}
              onChange={e => handleQueryChange(e.target.value)}
            />
          </div>
          <select 
            value={statusFilter} 
            onChange={e => handleStatusFilterChange(e.target.value)}
          >
            <option>Todos</option>
            <option>Borrador</option>
            <option>Finalizado</option>
            <option>En revisión</option>
            <option>Aprobada</option>
            <option>Emitida</option>
          </select>
        </div>

        <EvaluationsTable
          rows={paginatedRows}
          identities={identities}
          onOpen={onOpen}
          onClone={onClone}
          onView={onView}
          onFiles={setFilesFor}
          onShare={setShareFor}
          onDelete={onDelete}
          onStateChange={onStateChange}
        />

        <div className="pagination-bar">
          <div className="pagination-info">
            {totalRows > 0 ? (
              <>
                Mostrando <strong>{startIndex + 1}–{endIndex}</strong> de <strong>{totalRows}</strong> {totalRows === 1 ? 'evaluación' : 'evaluaciones'}
                {(query || statusFilter !== 'Todos') && ' (filtradas)'}
              </>
            ) : (
              '0 evaluaciones encontradas'
            )}
          </div>

          <div className="pagination-controls">
            <div className="page-size-selector">
              <span>Filas por página:</span>
              <select
                aria-label="Filas por página"
                value={pageSize}
                onChange={e => handlePageSizeChange(Number(e.target.value))}
              >
                <option value={10}>10</option>
                <option value={15}>15</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
              </select>
            </div>

            {totalPages > 1 && (
              <div className="page-nav-buttons">
                <button
                  type="button"
                  className="page-btn"
                  disabled={safePage === 1}
                  onClick={() => setCurrentPage(1)}
                  title="Primera página"
                >
                  <ChevronsLeft size={15} />
                </button>

                <button
                  type="button"
                  className="page-btn"
                  disabled={safePage === 1}
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  title="Página anterior"
                >
                  <ChevronLeft size={15} />
                </button>

                {getPageNumbers(safePage, totalPages).map((pageNum, idx) => (
                  pageNum === '...' ? (
                    <span key={'ellipsis-' + idx} className="page-ellipsis">…</span>
                  ) : (
                    <button
                      key={pageNum}
                      type="button"
                      className={`page-btn ${safePage === pageNum ? 'page-btn-active' : ''}`}
                      aria-label={'Página ' + pageNum}
                      aria-current={safePage === pageNum ? 'page' : undefined}
                      onClick={() => setCurrentPage(Number(pageNum))}
                    >
                      {pageNum}
                    </button>
                  )
                ))}

                <button
                  type="button"
                  className="page-btn"
                  disabled={safePage === totalPages}
                  onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                  title="Página siguiente"
                >
                  <ChevronRight size={15} />
                </button>

                <button
                  type="button"
                  className="page-btn"
                  disabled={safePage === totalPages}
                  onClick={() => setCurrentPage(totalPages)}
                  title="Última página"
                >
                  <ChevronsRight size={15} />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {filesFor && (
        <ReportFilesDialog report={filesFor} onClose={() => setFilesFor(null)} />
      )}
      {shareFor && (
        <ShareReportDialog row={shareFor} onClose={() => setShareFor(null)} />
      )}
    </>
  );
};
