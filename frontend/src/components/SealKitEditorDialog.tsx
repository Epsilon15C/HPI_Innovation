import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { SealItem, SealKit, SealKitData } from '../../../shared/seal-catalog';
import { saveSealKit } from '../services/sealCatalog';
import { DialogFrame } from './DialogFrame';

export function SealKitEditorDialog({
  kit,
  onClose,
  onSaved,
}: {
  kit?: SealKit;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [cylinderPn, setCylinderPn] = useState(kit?.data.cylinderPn || '');
  const [kitPn, setKitPn] = useState(kit?.data.kitPn || '');
  const [componentName, setComponentName] = useState(kit?.data.componentName || '');
  const [model, setModel] = useState(kit?.data.model || '');
  const [brand, setBrand] = useState(kit?.data.brand || '');
  const [items, setItems] = useState<SealItem[]>(
    kit?.data.items?.length
      ? kit.data.items.map((i) => ({ ...i }))
      : [{ descripcion: '', partNumber: '', dimensions: '', quantity: 1 }],
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const updateItem = (idx: number, patch: Partial<SealItem>) => {
    setItems((prev) => prev.map((row, i) => (i === idx ? { ...row, ...patch } : row)));
  };

  const handleSave = async () => {
    setBusy(true);
    setError('');
    try {
      const cleanedItems = items
        .map((i) => ({
          descripcion: i.descripcion.trim(),
          partNumber: i.partNumber.trim(),
          dimensions: i.dimensions.trim(),
          quantity: Math.max(1, Math.round(Number(i.quantity) || 1)),
        }))
        .filter((i) => i.descripcion || i.partNumber || i.dimensions)
        .map((i) => ({ ...i, descripcion: i.descripcion || 'SELLO' }));

      const payload: SealKitData = {
        cylinderPn: cylinderPn.trim(),
        kitPn: kitPn.trim(),
        componentName: componentName.trim(),
        model: model.trim(),
        brand: brand.trim(),
        items: cleanedItems,
      };
      const id = kit?.id || crypto.randomUUID();
      await saveSealKit(id, kit?.revision || 0, payload);
      onSaved();
      onClose();
    } catch (e) {
      setError((e as Error).message || 'No se pudo guardar el kit de sellos.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <DialogFrame
      label={kit ? `Editar kit de sellos ${kit.code}` : 'Nuevo kit de sellos'}
      onClose={onClose}
    >
      <div className="management-dialog" style={{ maxWidth: '760px', width: '92vw' }}>
        <h3 style={{ marginTop: 0 }}>
          {kit ? `Editar kit de sellos (${kit.code})` : 'Nuevo kit de sellos'}
        </h3>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
            gap: '10px',
            marginBottom: '14px',
          }}
        >
          <label className="field">
            <span>P/N Cilindro</span>
            <input
              value={cylinderPn}
              onChange={(e) => setCylinderPn(e.target.value)}
              placeholder="Ej. 56013865 o 3128 3176 98"
            />
          </label>
          <label className="field">
            <span>P/N Kit de sello</span>
            <input
              value={kitPn}
              onChange={(e) => setKitPn(e.target.value)}
              placeholder="Ej. SDK-56019158"
            />
          </label>
          <label className="field">
            <span>Marca</span>
            <input
              value={brand}
              onChange={(e) => setBrand(e.target.value)}
              placeholder="Ej. KOMATSU, EPIROC"
            />
          </label>
          <label className="field">
            <span>Modelo</span>
            <input
              value={model}
              onChange={(e) => setModel(e.target.value)}
              placeholder="Ej. D16T, LH203"
            />
          </label>
          <label className="field" style={{ gridColumn: '1 / -1' }}>
            <span>Componente / Cilindro</span>
            <input
              value={componentName}
              onChange={(e) => setComponentName(e.target.value)}
              placeholder="Ej. CILINDRO HIDRAULICO DE LEVANTE"
            />
          </label>
        </div>

        <div style={{ marginBottom: '12px' }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '6px',
            }}
          >
            <strong style={{ fontSize: '13px' }}>Despiece de sellos ({items.length})</strong>
            <button
              type="button"
              className="outline"
              style={{ fontSize: '12px', padding: '4px 10px' }}
              onClick={() =>
                setItems((prev) => [
                  ...prev,
                  { descripcion: '', partNumber: '', dimensions: '', quantity: 1 },
                ])
              }
            >
              <Plus size={14} /> Agregar sello
            </button>
          </div>

          <div
            style={{
              maxHeight: '260px',
              overflowY: 'auto',
              display: 'grid',
              gap: '6px',
              paddingRight: '4px',
            }}
          >
            {items.map((item, idx) => (
              <div
                key={idx}
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1.2fr 1fr 1.3fr 64px 32px',
                  gap: '6px',
                  alignItems: 'center',
                }}
              >
                <input
                  placeholder="Descripción (ORING, LIMPIADOR...)"
                  value={item.descripcion}
                  onChange={(e) => updateItem(idx, { descripcion: e.target.value })}
                />
                <input
                  placeholder="N. Parte"
                  value={item.partNumber}
                  onChange={(e) => updateItem(idx, { partNumber: e.target.value })}
                />
                <input
                  placeholder="Dimensiones"
                  value={item.dimensions}
                  onChange={(e) => updateItem(idx, { dimensions: e.target.value })}
                />
                <input
                  type="number"
                  min={1}
                  max={999}
                  value={item.quantity}
                  onChange={(e) => updateItem(idx, { quantity: Number(e.target.value) || 1 })}
                />
                <button
                  type="button"
                  className="outline icon-action-btn action-delete-btn"
                  title="Quitar sello"
                  onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        </div>

        {error && (
          <p role="alert" className="saved-report-error">
            {error}
          </p>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '12px' }}>
          <button type="button" className="outline" disabled={busy} onClick={onClose}>
            Cancelar
          </button>
          <button type="button" className="primary" disabled={busy} onClick={() => void handleSave()}>
            {busy ? 'Guardando…' : 'Guardar kit'}
          </button>
        </div>
      </div>
    </DialogFrame>
  );
}
