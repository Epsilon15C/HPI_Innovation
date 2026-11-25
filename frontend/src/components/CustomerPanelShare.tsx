import { useEffect, useRef, useState } from 'react';
import { Copy, Check, ExternalLink } from 'lucide-react';
import type { Customer } from '../../../shared/customer';
import { listCustomers } from '../services/customers';
import { CustomerEditorDialog } from './CustomerEditorDialog';
import { peruDateTime } from '../../../shared/calendar-date';

type Access = {
  id: string;
  createdAt: string;
  expiresAt: string;
  revokedAt: string | null;
};

type Delivery = {
  id: string;
  revision: number;
  revokedAt: string | null;
};

async function answer(r: Response) {
  const value = await r.json();
  if (!r.ok) throw new Error(value.error || 'No se pudo actualizar el panel');
  return value;
}

const token = () =>
  btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32))))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

export function CustomerPanelShare({
  initialCustomerId,
  deliveries,
  onSelection,
}: {
  initialCustomerId?: string;
  deliveries: Delivery[];
  onSelection: (id: string) => void;
}) {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [customerId, setCustomerId] = useState(initialCustomerId || '');
  const [portalId, setPortalId] = useState('');
  const [links, setLinks] = useState<Access[]>([]);
  const [days, setDays] = useState(30);
  const [link, setLink] = useState('');
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [copied, setCopied] = useState(false);
  const [revoke, setRevoke] = useState('');
  const [editor, setEditor] = useState(false);

  const prepared = useRef<any>(null);
  const alive = useRef(true);
  const loadId = useRef(0);

  useEffect(() => {
    alive.current = true;
    listCustomers()
      .then((rows) => {
        if (alive.current) setCustomers(rows);
      })
      .catch((e) => {
        if (alive.current) setError(e.message);
      });
    return () => {
      alive.current = false;
    };
  }, []);

  useEffect(() => {
    if (initialCustomerId && !customerId) setCustomerId(initialCustomerId);
  }, [initialCustomerId]);

  async function refresh(id = customerId) {
    const generation = ++loadId.current;
    if (!id) {
      setPortalId('');
      setLinks([]);
      return;
    }
    const value = await answer(
      await fetch('/api/local/client-portals/customer/' + id, { cache: 'no-store' }),
    );
    if (alive.current && generation === loadId.current) {
      setPortalId(value.portalId || '');
      setLinks(value.links);
    }
  }

  useEffect(() => {
    onSelection(customerId);
    setLink('');
    setCopied(false);
    setRevoke('');
    setMessage('');
    setError('');
    setPortalId('');
    setLinks([]);
    prepared.current = null;
    refresh().catch((e) => {
      if (alive.current) setError(e.message);
    });
  }, [customerId, deliveries.length]);

  async function attach(id: string) {
    setBusy('Añadiendo informe…');
    setError('');
    setMessage('');
    try {
      await answer(
        await fetch('/api/local/deliveries/' + id + '/portal', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ customerId }),
        }),
      );
      if (alive.current) {
        await refresh();
        setMessage('Informe añadido al panel');
      }
    } catch (e) {
      if (alive.current) setError((e as Error).message);
    } finally {
      if (alive.current) setBusy('');
    }
  }

  async function create() {
    setBusy('Creando acceso…');
    setError('');
    setCopied(false);
    try {
      if (!prepared.current) {
        prepared.current = { token: token(), requestKey: crypto.randomUUID(), expiresDays: days };
      }
      const value = await answer(
        await fetch('/api/local/client-portals/' + portalId + '/links', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(prepared.current),
        }),
      );
      if (alive.current) {
        setLink(value.clientBaseUrl + '#acceso=' + prepared.current.token);
        await refresh();
      }
    } catch (e) {
      if (alive.current) setError((e as Error).message);
    } finally {
      if (alive.current) setBusy('');
    }
  }

  async function withdraw() {
    setBusy('Revocando acceso…');
    setError('');
    try {
      await answer(
        await fetch('/api/local/client-portal-links/' + revoke + '/revoke', {
          method: 'POST',
        }),
      );
      if (alive.current) {
        setRevoke('');
        setLink('');
        prepared.current = null;
        await refresh();
      }
    } catch (e) {
      if (alive.current) setError((e as Error).message);
    } finally {
      if (alive.current) setBusy('');
    }
  }

  const active = deliveries.find((d) => !d.revokedAt);

  return (
    <section
      className="customer-panel-share"
      style={{
        background: '#ffffff',
        border: '1px solid #e2e8f0',
        borderRadius: '10px',
        padding: '14px 16px',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
        margin: 0,
      }}
    >
      <h3 style={{ margin: 0, fontSize: '15px', color: '#0f172a', fontWeight: 600 }}>
        Panel del cliente
      </h3>

      <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-end', flexWrap: 'wrap' }}>
        <label
          style={{
            flex: '1 1 auto',
            minWidth: '0',
            display: 'flex',
            flexDirection: 'column',
            gap: '4px',
            fontSize: '13px',
          }}
        >
          <span style={{ color: '#475569', fontWeight: 500 }}>Cliente</span>
          <select
            aria-label="Cliente del panel"
            value={customerId}
            disabled={!!busy}
            onChange={(e) => setCustomerId(e.target.value)}
            style={{
              padding: '7px 10px',
              borderRadius: '6px',
              border: '1px solid #cbd5e1',
              fontSize: '13px',
              width: '100%',
              background: '#ffffff',
              color: '#0f172a',
            }}
          >
            <option value="">Seleccionar ficha de cliente</option>
            {customers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.code} · {c.data.name}
                {c.data.ruc ? ' · ' + c.data.ruc : ''}
              </option>
            ))}
          </select>
        </label>
        <button
          className="outline"
          type="button"
          onClick={() => setEditor(true)}
          disabled={!!busy}
          style={{
            padding: '8px 14px',
            fontSize: '12px',
            borderRadius: '6px',
            whiteSpace: 'nowrap',
          }}
        >
          Nuevo cliente
        </button>
      </div>

      {customerId && active && (
        <button
          type="button"
          className="outline"
          disabled={!!busy}
          onClick={() => attach(active.id)}
          style={{
            padding: '7px 12px',
            fontSize: '12px',
            borderRadius: '6px',
            alignSelf: 'flex-start',
          }}
        >
          Añadir esta entrega al panel
        </button>
      )}

      {message && (
        <p role="status" style={{ margin: '2px 0 0', fontSize: '13px', color: '#0284c7' }}>
          {message}
        </p>
      )}

      {portalId && !link && (
        <div
          style={{
            margin: '4px 0 0',
            display: 'flex',
            gap: '10px',
            alignItems: 'flex-end',
            flexWrap: 'wrap',
          }}
        >
          <label
            style={{
              flex: '0 0 auto',
              display: 'flex',
              flexDirection: 'column',
              gap: '4px',
              fontSize: '13px',
            }}
          >
            <span style={{ color: '#475569', fontWeight: 500 }}>Vigencia del panel</span>
            <select
              aria-label="Vigencia del panel"
              value={days}
              disabled={!!busy || !!prepared.current}
              onChange={(e) => setDays(Number(e.target.value))}
              style={{
                padding: '7px 10px',
                borderRadius: '6px',
                border: '1px solid #cbd5e1',
                fontSize: '13px',
                background: '#ffffff',
                color: '#0f172a',
              }}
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
            disabled={!!busy}
            onClick={create}
            style={{ padding: '8px 14px', fontSize: '12px', borderRadius: '6px' }}
          >
            Crear enlace del panel
          </button>
        </div>
      )}

      {link && (
        <div
          className="share-ready"
          style={{ margin: '4px 0 0', display: 'flex', flexDirection: 'column', gap: '8px' }}
        >
          <label style={{ fontSize: '13px', color: '#475569', fontWeight: 500 }}>
            Enlace del panel
            <input
              aria-label="Enlace del panel"
              value={link}
              readOnly
              onFocus={(e) => e.target.select()}
              style={{
                marginTop: '4px',
                width: '100%',
                padding: '7px 10px',
                borderRadius: '6px',
                border: '1px solid #cbd5e1',
                boxSizing: 'border-box',
              }}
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
                  <Copy size={14} /> Copiar enlace del panel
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
              <ExternalLink size={14} /> Abrir panel del cliente
            </a>
          </div>
        </div>
      )}

      {links.length > 0 && (
        <details
          className="share-history-accordion"
          style={{
            marginTop: '4px',
            paddingTop: '8px',
            borderTop: '1px solid #f1f5f9',
          }}
        >
          <summary
            style={{
              margin: '0 0 8px',
              fontSize: '13px',
              color: '#475569',
              fontWeight: 600,
              cursor: 'pointer',
              userSelect: 'none',
              listStyle: 'none',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <span
              className="accordion-chevron"
              style={{
                display: 'inline-block',
                transition: 'transform 0.2s ease',
                fontSize: '10px',
                color: '#64748b',
              }}
            >
              ▶
            </span>
            <span>Accesos del panel ({links.length})</span>
          </summary>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {links.map((l) => (
              <div
                key={l.id}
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
                  {l.revokedAt
                    ? 'Revocado'
                    : new Date(l.expiresAt) < new Date()
                      ? 'Vencido'
                      : 'Vence ' + peruDateTime(new Date(l.expiresAt))}
                </span>
                {!l.revokedAt && new Date(l.expiresAt) > new Date() && (
                  <button
                    type="button"
                    className="outline"
                    disabled={!!busy}
                    onClick={() => setRevoke(l.id)}
                    style={{ fontSize: '11px', padding: '3px 8px' }}
                  >
                    Revocar
                  </button>
                )}
              </div>
            ))}
          </div>
        </details>
      )}

      {revoke && (
        <div className="share-confirm" style={{ margin: '6px 0 0' }}>
          <p style={{ margin: '0 0 10px', fontSize: '13px' }}>
            ¿Revocar este acceso al panel de {customers.find((c) => c.id === customerId)?.data.name}
            ?
          </p>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              type="button"
              className="primary"
              disabled={!!busy}
              onClick={withdraw}
              style={{ fontSize: '12px', padding: '6px 12px' }}
            >
              Aceptar
            </button>
            <button
              type="button"
              className="outline"
              disabled={!!busy}
              onClick={() => setRevoke('')}
              style={{ fontSize: '12px', padding: '6px 12px' }}
            >
              Cancelar
            </button>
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

      {editor && (
        <CustomerEditorDialog
          onClose={() => setEditor(false)}
          onSaved={(customer) => {
            setCustomers((rows) => [...rows.filter((c) => c.id !== customer.id), customer]);
            setCustomerId(customer.id);
            setEditor(false);
          }}
        />
      )}
    </section>
  );
}
