import React, { useState } from 'react';
import { Plus, X } from 'lucide-react';
import type { CategoriaComponente } from '../../types/hpi';
import { CATALOGO_COMPONENTES_DISPONIBLES } from '../../utils/hpiRules';
import { DialogFrame } from '../DialogFrame';

const CATEGORIES = ['Todos', 'Principales', 'Intermedios', 'Mecánicos', 'Conexiones', 'Sellado'];

interface AddComponentModalProps {
  onClose: () => void;
  onAdd: (tipo: string, categoria: CategoriaComponente, posicion: string) => void;
}

export const AddComponentModal: React.FC<AddComponentModalProps> = ({ onClose, onAdd }) => {
  const [selectedCatFilter, setSelectedCatFilter] = useState<string>('Todos');
  const [customPosicion, setCustomPosicion] = useState<string>('');
  const [customPiece, setCustomPiece] = useState<string>('');

  const handleSelect = (tipo: string, categoria: CategoriaComponente) => {
    onAdd(tipo, categoria, customPosicion);
    setCustomPosicion('');
    setCustomPiece('');
  };

  return (
    <DialogFrame label="Agregar componente" onClose={onClose}>
      <div
        className="modal-content"
        style={{
          maxWidth: 800,
          background: '#ffffff',
          border: '2px solid #0284c7',
          borderRadius: '8px',
          padding: '20px',
          marginBottom: '20px',
          boxShadow: '0 4px 16px rgba(0,0,0,0.1)',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '12px',
          }}
        >
          <h3
            style={{
              margin: 0,
              color: '#0369a1',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            <Plus size={18} /> Seleccionar Componente del Catálogo Maestro
          </h3>
          <button
            type="button"
            className="outline"
            onClick={onClose}
            aria-label="Cancelar selección de componente"
            style={{ padding: '4px 8px' }}
          >
            <X size={16} />
          </button>
        </div>

        <p style={{ margin: '0 0 12px 0', fontSize: '13px', color: '#64748b' }}>
          Selecciona la pieza que vas a evaluar:
        </p>

        <div className="reference-actions">
          <label className="field">
            <span>Agregar pieza nueva</span>
            <input
              aria-label="Nombre de la nueva pieza"
              value={customPiece}
              onChange={(e) => setCustomPiece(e.target.value)}
              maxLength={250}
            />
          </label>
          <button
            type="button"
            disabled={!customPiece.trim()}
            onClick={() => handleSelect(customPiece.trim(), 'Otros')}
          >
            Agregar y usar
          </button>
          <button
            type="button"
            onClick={() => handleSelect('Otra pieza / Sin especificar', 'Otros')}
          >
            Otra pieza / Sin especificar
          </button>
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '16px' }}>
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              className={selectedCatFilter === cat ? 'tab-active' : 'outline'}
              onClick={() => setSelectedCatFilter(cat)}
              style={{ fontSize: '12px', padding: '4px 10px', borderRadius: '16px' }}
            >
              {cat}
            </button>
          ))}
        </div>

        <div
          style={{
            marginBottom: '16px',
            display: 'flex',
            flexWrap: 'wrap',
            gap: '10px',
            alignItems: 'center',
          }}
        >
          <span style={{ fontSize: '12px', fontWeight: 600, color: '#334155' }}>
            Posición / Etapa opcional:
          </span>
          <input
            type="text"
            placeholder="Ej: Etapa 2, Posterior, Horquilla delantera..."
            value={customPosicion}
            onChange={(e) => setCustomPosicion(e.target.value)}
            style={{ fontSize: '12px', padding: '6px 10px', width: '260px', maxWidth: '100%' }}
          />
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
            gap: '10px',
            maxHeight: '280px',
            overflowY: 'auto',
          }}
        >
          {CATALOGO_COMPONENTES_DISPONIBLES.filter(
            (c) => selectedCatFilter === 'Todos' || c.categoria === selectedCatFilter,
          ).map((catItem) => (
            <button
              type="button"
              key={catItem.tipo}
              onClick={() => handleSelect(catItem.tipo, catItem.categoria)}
              style={{
                padding: '10px 12px',
                border: '1px solid #cbd5e1',
                borderRadius: '6px',
                cursor: 'pointer',
                background: '#f8fafc',
                transition: 'all 0.2s',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.borderColor = '#0284c7')}
              onMouseLeave={(e) => (e.currentTarget.style.borderColor = '#cbd5e1')}
            >
              <div style={{ fontWeight: 600, fontSize: '13px', color: '#0f172a' }}>
                {catItem.tipo}
              </div>
              <div
                style={{ fontSize: '11px', color: '#0369a1', marginTop: '2px', fontWeight: 600 }}
              >
                {catItem.categoria}
              </div>
              <div style={{ fontSize: '11px', color: '#64748b', marginTop: '4px' }}>
                {catItem.descripcion}
              </div>
            </button>
          ))}
        </div>
      </div>
    </DialogFrame>
  );
};
