import { useState } from 'react';
import { ChevronDown, ChevronRight, Layers, Plus, Trash2, X } from 'lucide-react';
import {
  cleanComponentData,
  cleanComponentSeals,
  type ComponentSealItem,
  type HydraulicComponent,
  type HydraulicComponentData,
} from '../../../shared/component-catalog';
import { saveComponentCatalog } from '../services/componentCatalog';
import { DialogFrame } from './DialogFrame';
import { QuickCreateDialog } from './QuickCreateDialog';

export function ComponentCatalogCreateDialog({
  component,
  initial,
  onClose,
  onSaved,
  onUseLocal,
}: {
  component?: HydraulicComponent;
  initial?: Partial<HydraulicComponentData>;
  onClose: () => void;
  onSaved: (item: HydraulicComponent) => void;
  onUseLocal?: (data: HydraulicComponentData) => void;
}) {
  const isEditing = !!component;
  const title = isEditing
    ? 'Editar componente' + (component.code ? ' · ' + component.code : '')
    : 'Registrar componente';
  const saveLabel = isEditing ? 'Guardar cambios' : 'Guardar y usar';

  const data = component?.data || initial || {};

  return (
    <QuickCreateDialog
      title={title}
      saveLabel={saveLabel}
      description="Guarda esta ficha para reutilizar descripción, marca, modelo, N° de parte y aplicación en futuros informes. El N° de serie se llena manualmente en cada evaluación."
      fields={[
        {
          key: 'descripcion',
          label: 'Descripción del componente',
          value: data.descripcion || '',
          required: true,
          maxLength: 300,
        },
        {
          key: 'marca',
          label: 'Marca',
          value: data.marca || '',
          required: true,
          maxLength: 250,
        },
        {
          key: 'modelo',
          label: 'Modelo',
          value: data.modelo || '',
          required: true,
          maxLength: 250,
        },
        {
          key: 'parte',
          label: 'N° de parte',
          value: data.parte || '',
          required: true,
          maxLength: 250,
        },
        {
          key: 'aplicacion',
          label: 'Aplicación del componente',
          value: data.aplicacion || '',
          required: true,
          maxLength: 300,
        },
      ]}
      onClose={onClose}
      onSave={async (values) => {
        const clean = cleanComponentData(values);
        const saved = await saveComponentCatalog(
          component?.id || crypto.randomUUID(),
          component?.revision || 0,
          clean,
        );
        onSaved(saved);
      }}
      onUseLocal={onUseLocal ? (values) => onUseLocal(cleanComponentData(values)) : undefined}
    />
  );
}

export function ComponentCatalogEditorDialog({
  component,
  onClose,
  onSaved,
}: {
  component?: HydraulicComponent;
  onClose: () => void;
  onSaved: (item: HydraulicComponent) => void;
}) {
  const isEditing = !!component;
  const [descripcion, setDescripcion] = useState(component?.data.descripcion || '');
  const [marca, setMarca] = useState(component?.data.marca || '');
  const [modelo, setModelo] = useState(component?.data.modelo || '');
  const [parte, setParte] = useState(component?.data.parte || '');
  const [aplicacion, setAplicacion] = useState(component?.data.aplicacion || '');
  const [kitPn, setKitPn] = useState(component?.seals?.kitPn || '');
  const [sealItems, setSealItems] = useState<ComponentSealItem[]>(
    component?.seals?.items?.length ? component.seals.items.map((i) => ({ ...i })) : [],
  );
  const [showSeals, setShowSeals] = useState(
    Boolean(component?.seals?.kitPn || component?.seals?.items?.length),
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const updateSeal = (idx: number, patch: Partial<ComponentSealItem>) => {
    setSealItems((prev) => prev.map((row, i) => (i === idx ? { ...row, ...patch } : row)));
  };

  const handleSubmit = async () => {
    setBusy(true);
    setError('');
    try {
      const cleanData = cleanComponentData({ descripcion, marca, modelo, parte, aplicacion });
      const cleanSeals = cleanComponentSeals({ kitPn, items: sealItems });
      const saved = await saveComponentCatalog(
        component?.id || crypto.randomUUID(),
        component?.revision || 0,
        cleanData,
        cleanSeals,
      );
      onSaved(saved);
      onClose();
    } catch (e) {
      setError((e as Error).message || 'No se pudo guardar el componente.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <DialogFrame
      label={isEditing ? `Editar componente ${component.code || ''}` : 'Nuevo componente'}
      onClose={onClose}
    >
      <div className="modal-content" style={{ maxWidth: '760px', width: '94vw' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: '12px',
            marginBottom: '6px',
          }}
        >
          <h3 style={{ margin: 0, fontSize: '18px', color: '#173645' }}>
            {isEditing
              ? 'Editar componente' + (component.code ? ' · ' + component.code : '')
              : 'Nuevo componente'}
          </h3>
          <button
            type="button"
            className="outline icon-action-btn"
            aria-label="Cerrar diálogo"
            onClick={onClose}
          >
            <X size={16} />
          </button>
        </div>
        <p className="subtle" style={{ marginTop: 0, marginBottom: '14px', fontSize: '13px' }}>
          Los 5 datos del componente se reutilizan en Datos generales; el kit y despiece de sellos
          se muestran solo en el panel interno de taller.
        </p>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
            gap: '12px',
            marginBottom: '16px',
          }}
        >
          <label className="field" style={{ gridColumn: '1 / -1', margin: 0 }}>
            <span>Descripción del componente *</span>
            <input
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
              placeholder="Ej. CILINDRO HIDRAULICO"
              maxLength={300}
            />
          </label>
          <label className="field" style={{ margin: 0 }}>
            <span>Marca {!isEditing ? '*' : ''}</span>
            <input
              value={marca}
              onChange={(e) => setMarca(e.target.value)}
              placeholder="Ej. KOMATSU, EPIROC"
              maxLength={250}
            />
          </label>
          <label className="field" style={{ margin: 0 }}>
            <span>Modelo {!isEditing ? '*' : ''}</span>
            <input
              value={modelo}
              onChange={(e) => setModelo(e.target.value)}
              placeholder="Ej. D16T, LH203"
              maxLength={250}
            />
          </label>
          <label className="field" style={{ margin: 0 }}>
            <span>N° de parte (NP Cilindro) {!isEditing ? '*' : ''}</span>
            <input
              value={parte}
              onChange={(e) => setParte(e.target.value)}
              placeholder="Ej. 039259-001"
              maxLength={250}
            />
          </label>
          <label className="field" style={{ margin: 0 }}>
            <span>Aplicación {!isEditing ? '*' : ''}</span>
            <input
              value={aplicacion}
              onChange={(e) => setAplicacion(e.target.value)}
              placeholder="Ej. LEVANTE DE TOLVA"
              maxLength={300}
            />
          </label>
        </div>

        <div
          style={{
            border: '1px solid #cbd5e1',
            borderRadius: '10px',
            background: '#f8fafc',
            padding: '12px 14px',
            marginBottom: '14px',
          }}
        >
          <button
            type="button"
            onClick={() => setShowSeals((v) => !v)}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              width: '100%',
              background: 'transparent',
              border: 'none',
              padding: 0,
              cursor: 'pointer',
              fontWeight: 600,
              fontSize: '13px',
              color: '#0f172a',
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              {showSeals ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
              <Layers size={15} style={{ color: '#0369a1' }} />
              Kit de sellos y despiece interno ({sealItems.length} ítems)
            </span>
            {kitPn && (
              <span style={{ fontSize: '12px', fontFamily: 'monospace', color: '#0369a1' }}>
                Kit: {kitPn}
              </span>
            )}
          </button>

          {showSeals && (
            <div style={{ marginTop: '12px' }}>
              <div
                style={{
                  display: 'flex',
                  gap: '10px',
                  alignItems: 'flex-end',
                  flexWrap: 'wrap',
                  marginBottom: '12px',
                }}
              >
                <label className="field" style={{ flex: '1 1 220px', margin: 0 }}>
                  <span>NP Kit sellos</span>
                  <input
                    value={kitPn}
                    onChange={(e) => setKitPn(e.target.value)}
                    placeholder="Ej. SDK-56019158 (opcional)"
                    maxLength={120}
                  />
                </label>
                <button
                  type="button"
                  className="outline"
                  style={{ fontSize: '12px', padding: '8px 12px' }}
                  onClick={() =>
                    setSealItems((prev) => [
                      ...prev,
                      { descripcion: '', partNumber: '', dimensions: '', quantity: 1 },
                    ])
                  }
                >
                  <Plus size={14} /> Agregar sello
                </button>
              </div>

              {sealItems.length > 0 && (
                <>
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '1.2fr 1fr 1.3fr 68px 34px',
                      gap: '6px',
                      padding: '0 4px 4px',
                      fontSize: '11px',
                      fontWeight: 600,
                      color: '#475569',
                      textTransform: 'uppercase',
                    }}
                  >
                    <span>Descripción sello</span>
                    <span>NP sello</span>
                    <span>Dimensiones</span>
                    <span>Cant.</span>
                    <span />
                  </div>
                  <div
                    style={{
                      maxHeight: '220px',
                      overflowY: 'auto',
                      display: 'grid',
                      gap: '6px',
                      paddingRight: '4px',
                    }}
                  >
                    {sealItems.map((item, idx) => (
                      <div
                        key={idx}
                        style={{
                          display: 'grid',
                          gridTemplateColumns: '1.2fr 1fr 1.3fr 68px 34px',
                          gap: '6px',
                          alignItems: 'center',
                        }}
                      >
                        <input
                          style={{
                            width: '100%',
                            padding: '6px 8px',
                            border: '1px solid #cbd5e1',
                            borderRadius: '6px',
                            fontSize: '13px',
                            background: '#ffffff',
                          }}
                          placeholder="ORING, LIMPIADOR..."
                          value={item.descripcion}
                          onChange={(e) => updateSeal(idx, { descripcion: e.target.value })}
                        />
                        <input
                          style={{
                            width: '100%',
                            padding: '6px 8px',
                            border: '1px solid #cbd5e1',
                            borderRadius: '6px',
                            fontSize: '13px',
                            background: '#ffffff',
                          }}
                          placeholder="NP sello"
                          value={item.partNumber}
                          onChange={(e) => updateSeal(idx, { partNumber: e.target.value })}
                        />
                        <input
                          style={{
                            width: '100%',
                            padding: '6px 8px',
                            border: '1px solid #cbd5e1',
                            borderRadius: '6px',
                            fontSize: '13px',
                            background: '#ffffff',
                          }}
                          placeholder="Dimensiones"
                          value={item.dimensions}
                          onChange={(e) => updateSeal(idx, { dimensions: e.target.value })}
                        />
                        <input
                          type="number"
                          min={1}
                          max={999}
                          style={{
                            width: '100%',
                            padding: '6px 8px',
                            border: '1px solid #cbd5e1',
                            borderRadius: '6px',
                            fontSize: '13px',
                            background: '#ffffff',
                          }}
                          value={item.quantity}
                          onChange={(e) => updateSeal(idx, { quantity: Number(e.target.value) || 1 })}
                        />
                        <button
                          type="button"
                          className="outline icon-action-btn action-delete-btn"
                          title="Quitar sello"
                          onClick={() => setSealItems((prev) => prev.filter((_, i) => i !== idx))}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        {error && (
          <p role="alert" className="saved-report-error">
            {error}
          </p>
        )}

        <div
          style={{
            display: 'flex',
            justifyContent: 'flex-end',
            gap: '8px',
            marginTop: '14px',
            paddingTop: '12px',
            borderTop: '1px solid #e2e8f0',
          }}
        >
          <button type="button" className="outline" disabled={busy} onClick={onClose}>
            Cancelar
          </button>
          <button type="button" className="primary" disabled={busy} onClick={() => void handleSubmit()}>
            {busy ? 'Guardando…' : isEditing ? 'Guardar cambios' : 'Guardar componente'}
          </button>
        </div>
      </div>
    </DialogFrame>
  );
}
