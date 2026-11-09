import { useEffect, useMemo, useRef, useState } from 'react';
import { Share2, X, ExternalLink, Copy, Check, AlertCircle } from 'lucide-react';
import type { Evaluation } from '../types/hpi';
import { readSavedReport } from '../services/savedReports';
import { DialogFrame } from './DialogFrame';
import { OriginalReportPaper, type OriginalTemplate } from './OriginalReportPaper';
import { originalReportPages } from '../../../shared/original-report-layout';
import { createPreviewPdf } from '../utils/reportPdf';
import { peruDateTime } from '../../../shared/calendar-date';
import { CustomerPanelShare } from './CustomerPanelShare';
import { normalizeOt } from '../utils/hpiRules';

type Delivery = {
  id: string;
  revision: number;
  expiresAt: string;
  createdAt: string;
  revokedAt: string | null;
  clientBaseUrl?: string;
};

const answer = async (r: Response) => {
  const b = await r.json();
  if (!r.ok) throw new Error(b.error || 'No se pudo completar la entrega');
  return b;
};

const newToken = () =>
  btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32))))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

export type ShareReportTarget = {
  id: string;
  documentCode?: string;
  ot?: string;
  cliente?: string;
  revision?: number;
  savedRevision?: number;
};

export function ShareReportDialog({
  row,
  onClose,
}: {
  row: ShareReportTarget;
  onClose: () => void;
}) {
  const [report, setReport] = useState<Evaluation | null>(null);
  const [template, setTemplate] = useState<OriginalTemplate | null>(null);
  const [deliveries, setDeliveries] = useState<Delivery[]>([]);
  const [days, setDays] = useState(30);
  const [busy, setBusy] = useState('Cargando…');
  const [error, setError] = useState('');
  const [link, setLink] = useState('');
  const [copied, setCopied] = useState(false);
  const [revoke, setRevoke] = useState('');
  const [panelCustomer, setPanelCustomer] = useState('');

  const source = useRef<HTMLDivElement>(null);
  const abort = useRef(new AbortController());
  const alive = useRef(true);
  const prepared = useRef<any>(null);
  const pdfId = useRef('');

  const pages = useMemo(() => (report ? originalReportPages(report) : []), [report]);
  const base = '/api/local/saved-evaluations/' + encodeURIComponent(row.id);
  const preview = '/cliente/?vista=' + encodeURIComponent(row.id);

  const refresh = async () => {
    try {
      const rows = await answer(
        await fetch(base + '/deliveries', { signal: abort.current.signal })
      );
      if (alive.current) setDeliveries(rows);
    } catch {
      // deliveries endpoint might fail if none exist yet or network error
    }
  };

  useEffect(() => {
    alive.current = true;
    let active = true;
    const controller = new AbortController();
    abort.current = controller;

    Promise.all([
      readSavedReport(row.id),
      fetch('/api/local/report-template/ot2321', { signal: controller.signal })
        .then((res) => (res.ok ? res.json() : null))
        .catch(() => null),
      refresh().catch(() => []),
    ])
      .then(([r, t]) => {
        if (active) {
          setReport(r);
          setTemplate(t);
          setBusy('');
        }
      })
      .catch((e) => {
        if (active) {
          setError(e.message || 'Error al cargar los datos del informe');
          setBusy('');
        }
      });

    return () => {
      active = false;
      alive.current = false;
      controller.abort();
    };
  }, [row.id]);

  async function create() {
    if (!report) return;
    setError('');
    setCopied(false);
    try {
      if (!pdfId.current) {
        if (!template || !source.current) {
          throw new Error('La plantilla oficial del informe no está disponible en este entorno local para compilar el PDF.');
        }
        setBusy('Preparando PDF…');
        const svgs = Array.from(source.current.querySelectorAll('svg'));
        if (svgs.length !== pages.length) {
          throw new Error('Espera a que cargue la vista del formato');
        }
        const bytes = await createPreviewPdf(
          svgs,
          report,
          (message) => {
            if (alive.current) setBusy(message);
          },
          abort.current.signal
        );
        const blob = new Blob([bytes as BlobPart], { type: 'application/pdf' });
        const base64 = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result).split(',')[1]);
          reader.onerror = () => reject(new Error('No se pudo preparar el PDF'));
          reader.readAsDataURL(blob);
        });
        const file = await answer(
          await fetch(base + '/files', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              expectedRevision: report.savedRevision,
              format: 'pdf',
              base64,
            }),
            signal: abort.current.signal,
          })
        );
        pdfId.current = file.id;
      }

      setBusy('Creando enlace…');
      if (!prepared.current) {
        prepared.current = {
          expectedRevision: report.savedRevision,
          pdfId: pdfId.current,
          token: newToken(),
          requestKey: crypto.randomUUID(),
          expiresDays: days,
        };
      }
      const delivered: Delivery = await answer(
        await fetch(base + '/deliveries', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(prepared.current),
          signal: abort.current.signal,
        })
      );
      if (alive.current) {
        setLink(delivered.clientBaseUrl + '#entrega=' + prepared.current.token);
        if (panelCustomer) {
          await answer(
            await fetch('/api/local/deliveries/' + delivered.id + '/portal', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ customerId: panelCustomer }),
              signal: abort.current.signal,
            })
          );
        }
        await refresh();
      }
    } catch (e) {
      if (alive.current) setError((e as Error).message);
    } finally {
      if (alive.current) setBusy('');
    }
  }

  async function withdraw() {
    setBusy('Retirando enlace…');
    setError('');
    try {
      await answer(
        await fetch('/api/local/deliveries/' + encodeURIComponent(revoke) + '/revoke', {
          method: 'POST',
          signal: abort.current.signal,
        })
      );
      setRevoke('');
      setLink('');
      prepared.current = null;
      await refresh();
    } catch (e) {
      if (alive.current) setError((e as Error).message);
    } finally {
      if (alive.current) setBusy('');
    }
  }

  const rev = row.revision || row.savedRevision || 1;
  const docCode = report?.documentCode || row.documentCode || 'Informe';
  const currentOt = report?.ot || row.ot;
  const currentClient = report?.cliente || row.cliente;
  const isFinalizado = report?.savedEditingStatus === 'finalizado';

  return (
    <DialogFrame label="Compartir informe con cliente" onClose={onClose}>
      <section
        className="modal-content share-report-dialog"
        style={{
          maxWidth: '580px',
          width: '100%',
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          gap: '14px',
          boxSizing: 'border-box',
        }}
      >
        {/* Cabecera */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div
              style={{
                background: '#e0f2fe',
                color: '#0284c7',
                padding: '8px',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Share2 size={20} />
            </div>
            <div>
              <h2 style={{ margin: 0, fontSize: '17px', color: '#0f172a', fontWeight: 600 }}>
                Compartir informe
              </h2>
              <p style={{ margin: '2px 0 0', fontSize: '13px', color: '#64748b' }}>
                Acceso para el cliente o portal empresarial
              </p>
            </div>
          </div>
          <button
            type="button"
            className="outline"
            onClick={onClose}
            style={{
              padding: '6px',
              border: 'none',
              background: 'transparent',
              cursor: 'pointer',
              color: '#64748b',
              borderRadius: '6px',
            }}
            aria-label="Cerrar modal"
            title="Cerrar"
          >
            <X size={18} />
          </button>
        </div>

        {/* Ficha resumen del documento */}
        <div
          style={{
            background: '#f8fafc',
            border: '1px solid #e2e8f0',
            borderRadius: '8px',
            padding: '12px 14px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '8px',
          }}
        >
          <div>
            <div style={{ fontSize: '14px', fontWeight: 700, color: '#0f172a' }}>
              {docCode} {currentOt ? `· OT ${normalizeOt(currentOt)}` : ''}
            </div>
            <div style={{ fontSize: '12px', color: '#64748b', marginTop: '2px' }}>
              {currentClient || 'Sin cliente asignado'}
            </div>
          </div>
          <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
            <span
              style={{
                fontSize: '11px',
                background: '#e2e8f0',
                color: '#334155',
                padding: '3px 7px',
                borderRadius: '4px',
                fontWeight: 600,
              }}
            >
              V{String(report?.savedRevision || rev).padStart(4, '0')}
            </span>
            <span
              className={`status ${isFinalizado ? 'status-approved' : 'status-draft'}`}
              style={{ fontSize: '11px', padding: '3px 8px' }}
            >
              {isFinalizado ? 'Finalizado' : 'Borrador'}
            </span>
          </div>
        </div>

        {/* Panel del cliente */}
        <CustomerPanelShare
          initialCustomerId={report?.customerId}
          deliveries={deliveries.filter((delivery) => delivery.revision === report?.savedRevision)}
          onSelection={setPanelCustomer}
        />

        {/* Enlace directo y entrega */}
        <div
          style={{
            background: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '10px',
            padding: '14px 16px',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ margin: 0, fontSize: '15px', color: '#0f172a', fontWeight: 600 }}>
              Entrega directa del informe
            </h3>
            <a
              className="outline"
              href={preview}
              target="_blank"
              rel="noreferrer"
              style={{ fontSize: '12px', padding: '5px 10px', gap: '5px' }}
              title="Abrir vista previa del cliente en pestaña nueva"
            >
              <ExternalLink size={13} /> Ver como cliente
            </a>
          </div>

          {!isFinalizado ? (
            <div
              style={{
                background: '#fffbeb',
                border: '1px solid #fef3c7',
                borderRadius: '6px',
                padding: '10px 12px',
                fontSize: '13px',
                color: '#92400e',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              <AlertCircle size={16} style={{ flexShrink: 0 }} />
              <span>
                Para generar un enlace de entrega con PDF descargable para el cliente, primero debes marcar el informe como <strong>Finalizado</strong> en la lista de evaluaciones.
              </span>
            </div>
          ) : !link ? (
            <div className="share-create" style={{ margin: '4px 0 0', display: 'flex', gap: '10px', alignItems: 'flex-end', flexWrap: 'wrap' }}>
              <label style={{ flex: '0 0 auto', display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '13px' }}>
                <span style={{ color: '#475569', fontWeight: 500 }}>Vigencia</span>
                <select
                  aria-label="Vigencia del enlace"
                  value={days}
                  disabled={!!prepared.current || !!busy}
                  onChange={(e) => setDays(Number(e.target.value))}
                  style={{ padding: '7px 10px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                >
                  {[7, 30, 90].map((n) => (
                    <option key={n} value={n}>
                      {n} días
                    </option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                className="primary"
                disabled={!!busy || !report}
                onClick={create}
                style={{ padding: '8px 14px', fontSize: '12px', borderRadius: '6px' }}
              >
                Crear enlace del cliente
              </button>
            </div>
          ) : (
            <div className="share-ready" style={{ margin: '4px 0 0', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <label style={{ fontSize: '13px', color: '#475569', fontWeight: 500 }}>
                Enlace generado
                <input
                  aria-label="Enlace del cliente"
                  value={link}
                  readOnly
                  onFocus={(e) => e.target.select()}
                  style={{ marginTop: '4px', width: '100%', padding: '7px 10px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                />
              </label>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="primary"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(link);
                      setCopied(true);
                    } catch {
                      setError('Selecciona y copia el enlace mostrado.');
                    }
                  }}
                  style={{ padding: '7px 12px', fontSize: '12px', gap: '6px' }}
                >
                  {copied ? (
                    <>
                      <Check size={14} /> Copiado
                    </>
                  ) : (
                    <>
                      <Copy size={14} /> Copiar enlace
                    </>
                  )}
                </button>
                <a
                  className="outline"
                  href={link}
                  target="_blank"
                  rel="noreferrer"
                  style={{ padding: '7px 12px', fontSize: '12px', gap: '6px' }}
                >
                  <ExternalLink size={14} /> Abrir vista del cliente
                </a>
              </div>
            </div>
          )}

          {busy && (
            <p role="status" style={{ margin: '4px 0 0', fontSize: '13px', color: '#0284c7' }}>
              {busy}
            </p>
          )}

          {error && (
            <p role="alert" className="saved-report-error" style={{ margin: '4px 0 0' }}>
              {error}
            </p>
          )}
        </div>

        {/* Historial de enlaces */}
        {deliveries.length > 0 && (
          <div className="share-history" style={{ marginTop: '0', paddingTop: '8px' }}>
            <h4 style={{ margin: '0 0 8px', fontSize: '13px', color: '#475569', fontWeight: 600 }}>
              Enlaces generados previamente
            </h4>
            {deliveries.map((d) => (
              <div
                key={d.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '6px 0',
                  fontSize: '11px',
                  borderBottom: '1px solid #f1f5f9',
                }}
              >
                <span>
                  V{String(d.revision).padStart(4, '0')} ·{' '}
                  {d.revokedAt
                    ? 'Revocado'
                    : new Date(d.expiresAt) < new Date()
                    ? 'Vencido'
                    : 'Vence ' + peruDateTime(new Date(d.expiresAt))}
                </span>
                {!d.revokedAt && new Date(d.expiresAt) > new Date() && (
                  <button
                    type="button"
                    className="outline"
                    disabled={!!busy}
                    onClick={() => setRevoke(d.id)}
                    style={{ fontSize: '11px', padding: '3px 8px' }}
                  >
                    Revocar
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

        {revoke && (
          <div className="share-confirm" style={{ margin: '6px 0 0' }}>
            <p style={{ margin: '0 0 10px', fontSize: '13px' }}>
              ¿Revocar este enlace del informe {docCode}?
            </p>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button type="button" className="primary" onClick={withdraw} disabled={!!busy} style={{ fontSize: '12px', padding: '6px 12px' }}>
                Aceptar
              </button>
              <button type="button" className="outline" onClick={() => setRevoke('')} disabled={!!busy} style={{ fontSize: '12px', padding: '6px 12px' }}>
                Cancelar
              </button>
            </div>
          </div>
        )}

        {/* Renderizado de páginas para exportación de PDF (oculto visualmente) */}
        <div className="report-export-pages" ref={source} aria-hidden="true">
          {report &&
            template &&
            pages.map((p) => (
              <OriginalReportPaper key={p.id} page={p} report={report} template={template} />
            ))}
        </div>
      </section>
    </DialogFrame>
  );
}
