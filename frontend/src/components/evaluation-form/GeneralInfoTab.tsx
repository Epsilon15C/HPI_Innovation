import React, { useState } from 'react';
import { Layers } from 'lucide-react';
import type { Evaluation, TipoCilindro } from '../../types/hpi';
import { generarPresetComponentes, syncLegacyComponentsMap } from '../../utils/hpiRules';
import { intermediateControls, multistageCylinder } from '../../../../shared/dimension-reference';
import { GeneralHeaderFields } from '../GeneralHeaderFields';
import { ComponentDescriptionField } from '../ComponentDescriptionField';
import { MachineDescriptionField } from '../MachineDescriptionField';

const TIPOS_CILINDRO: { value: TipoCilindro; label: string }[] = [
  {
    value: 'Cilindro hidráulico simple',
    label: 'Cilindro hidráulico simple (Estándar 1 etapa)',
  },
  {
    value: 'Cilindro hidráulico telescópico / multietapa',
    label: 'Cilindro hidráulico telescópico / multietapa (Cuerpos intermedios)',
  },
  { value: 'Cilindro neumático', label: 'Cilindro neumático' },
  { value: 'Cilindro especial', label: 'Cilindro especial / a medida' },
];

const REQUIRED_FIELDS = new Set<keyof Evaluation>([
  'cliente',
  'ot',
  'fecha',
  'descripcion',
  'modelo',
  'marca',
  'aplicacion',
  'maquinaDescripcion',
  'maquinaModelo',
  'maquinaMarca',
]);

interface GeneralInfoTabProps {
  current: Evaluation;
  onUpdate: (changes: Partial<Evaluation> | ((latest: Evaluation) => Partial<Evaluation>)) => void;
  onPresetApplied: (firstComponentId: string) => void;
}

export const GeneralInfoTab: React.FC<GeneralInfoTabProps> = ({
  current,
  onUpdate,
  onPresetApplied,
}) => {
  const [creatingArchitecture, setCreatingArchitecture] = useState(false);

  const handleFieldChange = (key: keyof Evaluation, value: any) => {
    onUpdate({ [key]: value } as Partial<Evaluation>);
  };

  const handleApplyPreset = () => {
    const tipo = current.tipoCilindro || 'Cilindro hidráulico simple';
    const etapas = current.numeroEtapas || 1;
    if (
      confirm(
        `¿Desea reconfigurar los componentes evaluados según la arquitectura de "${tipo}" (${etapas} etapas)? Los componentes actuales serán reemplazados por el preset oficial.`,
      )
    ) {
      const preset = generarPresetComponentes(tipo, etapas);
      onUpdate({
        componentesEvaluados: preset,
        componentes: syncLegacyComponentsMap(preset),
      });
      onPresetApplied(preset[0]?.id || '');
      alert(`Preset de componentes aplicado: ${preset.length} componentes listos para evaluación.`);
    }
  };

  const renderTextField = (label: string, key: keyof Evaluation, placeholder = '') => {
    const filled = String(current[key] ?? '').trim().length > 0;
    const state = filled ? 'green' : REQUIRED_FIELDS.has(key) ? 'red' : 'yellow';
    const wide = ['cliente'].includes(key);
    return (
      <label className={'field field-' + state + (wide ? ' field-wide' : '')} key={String(key)}>
        <span>
          {label}
          <small className="field-state">
            {filled ? '✓' : REQUIRED_FIELDS.has(key) ? 'Obligatorio' : 'Opcional'}
          </small>
        </span>
        <input
          value={String(current[key] || '')}
          placeholder={placeholder}
          aria-required={REQUIRED_FIELDS.has(key)}
          onChange={(e) => handleFieldChange(key, e.target.value)}
        />
      </label>
    );
  };

  return (
    <>
      <div className="section form-section">
        <h2>1. Datos generales</h2>
        <GeneralHeaderFields current={current} onUpdate={onUpdate} />
      </div>

      <div className="section form-section">
        <h2>2. Datos del componente</h2>
        <p className="subtle">Identifica el tipo de cilindro y sus componentes.</p>

        <div className="cylinder-type-row">
          <label className="field cylinder-type-field">
            <span style={{ fontWeight: 700, color: '#0369a1' }}>Tipo de cilindro:</span>
            <select
              aria-label="Tipo de cilindro"
              value={creatingArchitecture ? '__other__' : current.tipoCilindro || ''}
              onChange={(e) => {
                if (e.target.value === '__other__') setCreatingArchitecture(true);
                else {
                  setCreatingArchitecture(false);
                  const tipoCilindro = e.target.value as TipoCilindro;
                  onUpdate({
                    tipoCilindro,
                    ...(tipoCilindro === multistageCylinder
                      ? {
                          numeroEtapas: intermediateControls({
                            ...current,
                            tipoCilindro,
                          }).stages,
                        }
                      : {}),
                  });
                }
              }}
              style={{
                padding: '8px',
                borderRadius: '6px',
                border: '1px solid #38bdf8',
                fontWeight: 600,
                height: '38px',
              }}
            >
              <option value="">Sin especificar</option>
              <option value="__other__">Otro</option>
              {current.tipoCilindro &&
                !TIPOS_CILINDRO.some((t) => t.value === current.tipoCilindro) && (
                  <option value={current.tipoCilindro}>{current.tipoCilindro}</option>
                )}
              {TIPOS_CILINDRO.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
            {creatingArchitecture && (
              <input
                autoFocus
                aria-label="Tipo de cilindro · Otro"
                placeholder="Escribe el valor"
                value={current.tipoCilindro || ''}
                onChange={(e) => handleFieldChange('tipoCilindro', e.target.value as TipoCilindro)}
                style={{ marginTop: 8 }}
              />
            )}
          </label>

          {current.tipoCilindro === 'Cilindro hidráulico telescópico / multietapa' && (
            <label className="field cylinder-stages-field">
              <span style={{ fontWeight: 700, color: '#0369a1' }}>Número de etapas*:</span>
              <select
                aria-label="Número de etapas"
                value={intermediateControls(current).stages}
                onChange={(e) => handleFieldChange('numeroEtapas', Number(e.target.value))}
                style={{
                  padding: '8px',
                  borderRadius: '6px',
                  border: '1px solid #38bdf8',
                  fontWeight: 600,
                  height: '38px',
                }}
              >
                {[2, 3, 4, 5, 6, 7, 8].map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </label>
          )}

          <div className="cylinder-preset-action">
            <button
              type="button"
              className="outline"
              onClick={handleApplyPreset}
              disabled={!TIPOS_CILINDRO.some((t) => t.value === current.tipoCilindro)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '12px',
              }}
            >
              <Layers size={16} /> Restablecer componentes
            </button>
          </div>
        </div>

        <div className="grid-2 general-header-grid" style={{ gap: '20px 14px' }}>
          <ComponentDescriptionField current={current} onUpdate={(patch) => onUpdate(patch)} />
          {renderTextField('Marca', 'marca', 'Ej: Komatsu / Caterpillar')}
          {renderTextField('Modelo', 'modelo', 'Ej: HM-200')}
          {renderTextField('N° de serie', 'serie', 'Número de serie grabado')}
          {renderTextField('N° de parte', 'parte', 'Código de catálogo')}
          {renderTextField('Horas estimadas de trabajo', 'horas', 'Horas de uso')}
          {renderTextField(
            'Aplicación del componente',
            'aplicacion',
            'Ej: Tolva de volteo / Levante',
          )}
        </div>
      </div>

      <div className="section form-section">
        <h2>3. Datos de la máquina / equipo</h2>
        <div className="grid-2 general-header-grid" style={{ gap: '20px 14px' }}>
          <MachineDescriptionField current={current} onUpdate={onUpdate} />
          {renderTextField('Marca', 'maquinaMarca', 'Ej: Caterpillar')}
          {renderTextField('Modelo', 'maquinaModelo', 'Ej: 777D')}
          {renderTextField('N° de serie', 'maquinaSerie', 'Serie del chasis')}
          {renderTextField(
            'Referencia del cliente',
            'maquinaReferencia',
            'Referencia o código interno del equipo',
          )}
          {renderTextField('Horómetro', 'horometro', 'Lectura de horómetro')}
        </div>
      </div>
    </>
  );
};
