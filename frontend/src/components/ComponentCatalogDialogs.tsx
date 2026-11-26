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

export function ComponentCatalogEditorDialog({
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
  const seed = component?.data || initial || {};
  const [descripcion, setDescripcion] = useState(seed.descripcion || '');
  const [marca, setMarca] = useState(seed.marca || '');
  const [modelo, setModelo] = useState(seed.modelo || '');
  const [parte, setParte] = useState(seed.parte || '');
  const [aplicacion, setAplicacion] = useState(seed.aplicacion || '');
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
      <div className="modal-content comp-dialog">
        <div className="comp-dialog-head">
          <h3>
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
        <p className="subtle comp-dialog-sub">
          Los 5 datos del componente se reutilizan en Datos generales; el kit y despiece de sellos
          se muestran solo en el panel interno de taller.
        </p>

        <div className="comp-dialog-grid">
          <label className="field comp-dialog-full">
            <span>Descripción del componente *</span>
            <input
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
              placeholder="Ej. CILINDRO HIDRAULICO"
              maxLength={300}
            />
          </label>
          <label className="field">
            <span>Marca {!isEditing ? '*' : ''}</span>
            <input
              value={marca}
              onChange={(e) => setMarca(e.target.value)}
              placeholder="Ej. KOMATSU, EPIROC"
              maxLength={250}
            />
          </label>
          <label className="field">
            <span>Modelo {!isEditing ? '*' : ''}</span>
            <input
              value={modelo}
              onChange={(e) => setModelo(e.target.value)}
              placeholder="Ej. D16T, LH203"
              maxLength={250}
            />
          </label>
          <label className="field">
            <span>N° de parte (NP Cilindro) {!isEditing ? '*' : ''}</span>
            <input
              value={parte}
              onChange={(e) => setParte(e.target.value)}
              placeholder="Ej. 039259-001"
              maxLength={250}
            />
          </label>
          <label className="field">
            <span>Aplicación {!isEditing ? '*' : ''}</span>
            <input
              value={aplicacion}
              onChange={(e) => setAplicacion(e.target.value)}
              placeholder="Ej. LEVANTE DE TOLVA"
              maxLength={300}
            />
          </label>
        </div>

        <div className="comp-seals-box">
          <button
            type="button"
            className="comp-seals-toggle"
            onClick={() => setShowSeals((v) => !v)}
          >
            <span className="comp-seals-toggle-label">
              {showSeals ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
              <Layers size={15} className="seal-ref-icon" />
              Kit de sellos y despiece interno ({sealItems.length} ítems)
            </span>
            {kitPn && <span className="comp-seals-kit-tag">Kit: {kitPn}</span>}
          </button>

          {showSeals && (
            <div className="comp-seals-body">
              <div className="comp-seals-top">
                <label className="field">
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
                  className="outline comp-seals-add-btn"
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
                  <div className="comp-seals-cols">
                    <span>Descripción sello</span>
                    <span>NP sello</span>
                    <span>Dimensiones</span>
                    <span>Cant.</span>
                    <span />
                  </div>
                  <div className="comp-seals-list">
                    {sealItems.map((item, idx) => (
                      <div key={idx} className="comp-seals-row">
                        <input
                          placeholder="ORING, LIMPIADOR..."
                          value={item.descripcion}
                          onChange={(e) => updateSeal(idx, { descripcion: e.target.value })}
                        />
                        <input
                          placeholder="NP sello"
                          value={item.partNumber}
                          onChange={(e) => updateSeal(idx, { partNumber: e.target.value })}
                        />
                        <input
                          placeholder="Dimensiones"
                          value={item.dimensions}
                          onChange={(e) => updateSeal(idx, { dimensions: e.target.value })}
                        />
                        <input
                          type="number"
                          min={1}
                          max={999}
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

        <div className="comp-dialog-foot">
          <button type="button" className="outline" disabled={busy} onClick={onClose}>
            Cancelar
          </button>
          {onUseLocal && (
            <button
              type="button"
              className="outline"
              disabled={busy}
              onClick={() => {
                onUseLocal(cleanComponentData({ descripcion, marca, modelo, parte, aplicacion }));
                onClose();
              }}
            >
              Usar solo en este informe
            </button>
          )}
          <button type="button" className="primary" disabled={busy} onClick={() => void handleSubmit()}>
            {busy ? 'Guardando…' : isEditing ? 'Guardar cambios' : onUseLocal ? 'Guardar y usar' : 'Guardar componente'}
          </button>
        </div>
      </div>
    </DialogFrame>
  );
}
