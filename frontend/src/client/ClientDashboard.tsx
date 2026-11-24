import { useEffect, useState } from 'react';
import { peruDateTime } from '../../../shared/calendar-date';
import { ClientReport } from './ClientPortal';

type Entry = {
  id: string;
  ot: string;
  documentCode: string;
  revision: number;
  description: string;
  createdAt: string;
};
type Catalog = {
  portalId: string;
  clientName: string;
  total: number;
  pageSize: number;
  items: Entry[];
};
async function answer(r: Response) {
  const b = await r.json();
  if (!r.ok) throw new Error(b.error || 'No se pudo abrir el panel');
  return b;
}
export function ClientDashboard() {
  const route = location.pathname.match(
    /^\/cliente\/panel\/([a-f0-9-]{36})(?:\/informe\/([a-f0-9-]{36}))?\/?$/,
  );
  const initial = new URLSearchParams(location.search),
    initialPage = Math.max(1, Number(initial.get('pagina')) || 1);
  const [portalId, setPortalId] = useState(route?.[1] || ''),
    [ot, setOt] = useState(initial.get('ot') || ''),
    [search, setSearch] = useState(initial.get('ot') || ''),
    [page, setPage] = useState(initialPage),
    [data, setData] = useState<Catalog | null>(null),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(true),
    [request, setRequest] = useState(0);
  useEffect(() => {
    document.title = route?.[2] ? 'Tu informe · HPI' : 'Mis informes · HPI';
    const abort = new AbortController();
    const token = new URLSearchParams(location.hash.slice(1)).get('acceso');
    if (token) {
      answerFetch();
    } else if (!portalId) {
      setError('Abre el enlace de tu panel de informes.');
      setBusy(false);
    }
    async function answerFetch() {
      try {
        const session = await answer(
          await fetch('/api/client-portal/session', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ token }),
            signal: abort.signal,
          }),
        );
        if (!abort.signal.aborted) {
          history.replaceState(null, '', '/cliente/panel/' + session.portalId + '/');
          setPortalId(session.portalId);
        }
      } catch (e) {
        if (!abort.signal.aborted) {
          setError((e as Error).message);
          setBusy(false);
        }
      }
    }
    return () => abort.abort();
  }, []);
  useEffect(() => {
    if (!portalId || route?.[2]) return;
    const abort = new AbortController();
    setBusy(true);
    setError('');
    const query = new URLSearchParams({ ot: search, page: String(page) });
    fetch('/api/client-portal/' + portalId + '/reports?' + query, {
      signal: abort.signal,
      cache: 'no-store',
    })
      .then(answer)
      .then((value) => {
        if (!abort.signal.aborted) {
          setData(value);
          setBusy(false);
        }
      })
      .catch((e) => {
        if (!abort.signal.aborted) {
          setError(e.message);
          setBusy(false);
        }
      });
    return () => abort.abort();
  }, [portalId, search, page, request]);
  function navigate(term: string, nextPage: number) {
    setRequest((n) => n + 1);
    setSearch(term);
    setPage(nextPage);
    const params = new URLSearchParams();
    if (term) params.set('ot', term);
    if (nextPage > 1) params.set('pagina', String(nextPage));
    history.replaceState(
      null,
      '',
      '/cliente/panel/' + portalId + '/' + (params.size ? '?' + params : ''),
    );
  }
  if (route?.[2]) return <ClientReport portalId={route[1]} deliveryId={route[2]} />;
  const pages = Math.max(1, Math.ceil((data?.total || 0) / 12));
  return (
    <div className="client-portal">
      <header className="client-header">
        <img src="/cliente/brand/hpi-logo.png" alt="HPI Manufacturing" />
        <div>
          <span>Informes técnicos</span>
          <strong>{data?.clientName || 'Portal de clientes'}</strong>
        </div>
      </header>
      <main className="client-main client-dashboard">
        <div className="client-dashboard-heading">
          <h1>Mis informes</h1>
          {data && !busy && (
            <span>
              {data.total} {data.total === 1 ? 'entregado' : 'entregados'}
            </span>
          )}
        </div>
        <form
          className="client-search"
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            navigate(ot.trim(), 1);
          }}
        >
          <input
            type="search"
            aria-label="Buscar por OT"
            placeholder="Buscar por OT"
            value={ot}
            maxLength={100}
            onChange={(e) => setOt(e.target.value)}
          />
          <button className="primary" disabled={!portalId || busy}>
            Buscar
          </button>
          {search && (
            <button
              type="button"
              className="outline"
              onClick={() => {
                setOt('');
                navigate('', 1);
              }}
            >
              Ver todos
            </button>
          )}
        </form>
        {error ? (
          <div className="client-empty">
            <h2>No se pudo abrir el panel</h2>
            <p role="alert">{error}</p>
            <p>Solicita un enlace vigente a HPI.</p>
          </div>
        ) : busy ? (
          <p role="status">Cargando informes…</p>
        ) : data?.items.length ? (
          <>
            <section className="client-report-cards">
              {data.items.map((item) => {
                const query = new URLSearchParams();
                if (search) query.set('ot', search);
                if (page > 1) query.set('pagina', String(page));
                const path = '/cliente/panel/' + portalId + '/informe/' + item.id + '/',
                  reportUrl = path + (query.size ? '?' + query : ''),
                  threeQuery = new URLSearchParams(query);
                threeQuery.set('modo', '3d');
                const base = '/api/client-portal/' + portalId + '/deliveries/' + item.id;
                return (
                  <article key={item.id}>
                    <span className="client-eyebrow">
                      {item.documentCode} · V{String(item.revision).padStart(4, '0')}
                    </span>
                    <h2>OT {item.ot}</h2>
                    <p>{item.description || 'Informe de evaluación'}</p>
                    <time dateTime={item.createdAt}>{peruDateTime(new Date(item.createdAt))}</time>
                    <div className="client-card-actions">
                      <a
                        className="primary"
                        href={reportUrl}
                        aria-label={'Abrir informe OT ' + item.ot + ' · ' + item.documentCode}
                      >
                        Ver informe
                      </a>
                      <a className="outline" href={path + '?' + threeQuery}>
                        Vista 3D
                      </a>
                      <a
                        className="outline"
                        href={base + '/pdf'}
                        aria-label={'Descargar PDF OT ' + item.ot + ' · ' + item.documentCode}
                      >
                        PDF
                      </a>
                    </div>
                  </article>
                );
              })}
            </section>
            {pages > 1 && (
              <nav className="client-list-pagination" aria-label="Páginas de informes">
                <button
                  className="outline"
                  disabled={page <= 1}
                  onClick={() => navigate(search, page - 1)}
                >
                  Anterior
                </button>
                <span>
                  Página {page} de {pages}
                </span>
                <button
                  className="outline"
                  disabled={page >= pages}
                  onClick={() => navigate(search, page + 1)}
                >
                  Siguiente
                </button>
              </nav>
            )}
          </>
        ) : (
          <div className="client-empty">
            <h2>{search ? 'Sin informes para esa OT' : 'Aún no hay informes entregados'}</h2>
          </div>
        )}
      </main>
      <footer className="client-footer">HPI Manufacturing</footer>
    </div>
  );
}
