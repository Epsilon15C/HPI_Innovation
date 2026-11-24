import React, { useState } from 'react';
import {
  Plus,
  Trash2,
  Copy,
  ChevronDown,
  ChevronRight,
  Maximize2,
  RefreshCw,
  Edit2,
  Check,
  Ruler,
  Layers,
} from 'lucide-react';
import { Evaluation, ComponenteDimensional, PlantillaDimensional } from '../types/hpi';
import {
  PLANTILLAS_CONFIG,
  crearComponenteDimensional,
  inicializarComponentesDimensionales,
  syncLegacyDimensionesMap,
} from '../utils/dimensionalRules';

interface DimensionalControlViewProps {
  current: Evaluation;
  onUpdate: (changes: Partial<Evaluation>) => void;
  onOpenZoom: (dataUrl: string, title: string) => void;
}

export const DimensionalControlView: React.FC<DimensionalControlViewProps> = ({
  current,
  onUpdate,
  onOpenZoom,
}) => {
  const [items, setItems] = useState<ComponenteDimensional[]>(() =>
    inicializarComponentesDimensionales(current),
  );

  // Acordeón de tarjetas abiertas
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {};
    const list = inicializarComponentesDimensionales(current);
    list.forEach((it, idx) => {
      init[it.id] = idx === 0 || idx === 1; // Primeros dos abiertos
    });
    return init;
  });

  // Estado para edición en línea de títulos
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState<string>('');

  // Modal para agregar nueva plantilla
  const [showAddModal, setShowAddModal] = useState<boolean>(false);
  const [selectedPlantillaToAdd, setSelectedPlantillaToAdd] =
    useState<PlantillaDimensional>('camisa');
  const [customTitleToAdd, setCustomTitleToAdd] = useState<string>('');

  const updateItemsAndEvaluation = (newItems: ComponenteDimensional[]) => {
    setItems(newItems);
    onUpdate({
      componentesDimensionales: newItems,
      dimensiones: syncLegacyDimensionesMap(newItems),
    });
  };

  const handleFieldChange = (itemId: string, fieldKey: string, value: string) => {
    const updated = items.map((it) => {
      if (it.id !== itemId) return it;
      return {
        ...it,
        medidas: {
          ...it.medidas,
          [fieldKey]: value,
        },
      };
    });
    updateItemsAndEvaluation(updated);
  };

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const expandAll = () => {
    const all: Record<string, boolean> = {};
    items.forEach((it) => {
      all[it.id] = true;
    });
    setExpandedIds(all);
  };

  const collapseAll = () => {
    const all: Record<string, boolean> = {};
    items.forEach((it) => {
      all[it.id] = false;
    });
    setExpandedIds(all);
  };

  const handleStartEditTitle = (item: ComponenteDimensional) => {
    setEditingId(item.id);
    setEditingTitle(item.nombre);
  };

  const handleSaveEditTitle = (itemId: string) => {
    const finalTitle = editingTitle.trim() || 'Componente';
    const updated = items.map((it) => (it.id === itemId ? { ...it, nombre: finalTitle } : it));
    updateItemsAndEvaluation(updated);
    setEditingId(null);
  };

  const handleDuplicateItem = (item: ComponenteDimensional) => {
    const duplicateId = 'dim-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6);
    const duplicate: ComponenteDimensional = {
      ...item,
      id: duplicateId,
      nombre: `${item.nombre} (Copia)`,
      medidas: { ...item.medidas },
    };
    const updated = [...items, duplicate];
    updateItemsAndEvaluation(updated);
    setExpandedIds((prev) => ({ ...prev, [duplicateId]: true }));
  };

  const handleDeleteItem = (itemId: string, nombre: string) => {
    if (items.length <= 1) {
      alert('Debe existir al menos un componente en el control dimensional.');
      return;
    }
    if (confirm(`¿Está seguro de eliminar la ficha dimensional de "${nombre}"?`)) {
      const updated = items.filter((it) => it.id !== itemId);
      updateItemsAndEvaluation(updated);
    }
  };

  const handleConfirmAddNew = () => {
    const nuevo = crearComponenteDimensional(
      selectedPlantillaToAdd,
      customTitleToAdd.trim() || undefined,
    );
    const updated = [...items, nuevo];
    updateItemsAndEvaluation(updated);
    setExpandedIds((prev) => ({ ...prev, [nuevo.id]: true }));
    setShowAddModal(false);
    setCustomTitleToAdd('');
  };

  const handleResyncWithEvaluatedComps = () => {
    if (
      confirm(
        '¿Desea regenerar las plantillas dimensionales a partir de los componentes evaluados en la Sección 5? Se conservarán los datos coincidentes.',
      )
    ) {
      const fresh = inicializarComponentesDimensionales({
        ...current,
        componentesDimensionales: undefined, // Forzar re-sintetizado
      });
      updateItemsAndEvaluation(fresh);
      const all: Record<string, boolean> = {};
      fresh.forEach((it) => {
        all[it.id] = true;
      });
      setExpandedIds(all);
    }
  };

  return (
    <div className="section form-section" id="section-control-dimensional">
      {/* Cabecera general */}
      <div className="section-head" style={{ marginBottom: '8px' }}>
        <div>
          <h2>6. Control dimensional (Metrología de Componentes)</h2>
          <p className="subtle" style={{ margin: '4px 0 0 0' }}>
            Registro técnico de tolerancias y cotas según plano oficial. Cada tarjeta contiene el
            esquema técnico acotado correspondiente.
          </p>
        </div>
      </div>

      {/* Barra de control superior */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
          padding: '12px 16px',
          background: '#f8fafc',
          borderRadius: '8px',
          border: '1px solid #e2e8f0',
          marginBottom: '20px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span
            style={{
              fontSize: '13px',
              fontWeight: 700,
              color: '#0f172a',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <Ruler size={16} color="#0284c7" /> Fichas de metrología:
          </span>
          <span
            style={{
              background: '#e0f2fe',
              color: '#0369a1',
              padding: '2px 8px',
              borderRadius: '12px',
              fontSize: '12px',
              fontWeight: 700,
            }}
          >
            {items.length} {items.length === 1 ? 'componente' : 'componentes'}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="outline"
            style={{
              fontSize: '12px',
              padding: '5px 10px',
              display: 'flex',
              alignItems: 'center',
              gap: '5px',
            }}
            onClick={expandAll}
            title="Expandir todas las tarjetas"
          >
            Expandir todos
          </button>
          <button
            type="button"
            className="outline"
            style={{
              fontSize: '12px',
              padding: '5px 10px',
              display: 'flex',
              alignItems: 'center',
              gap: '5px',
            }}
            onClick={collapseAll}
            title="Plegar todas las tarjetas"
          >
            Plegar todos
          </button>
          <button
            type="button"
            className="outline"
            style={{
              fontSize: '12px',
              padding: '5px 10px',
              display: 'flex',
              alignItems: 'center',
              gap: '5px',
              color: '#0369a1',
              borderColor: '#7dd3fc',
            }}
            onClick={handleResyncWithEvaluatedComps}
            title="Sincronizar plantillas con los componentes registrados en el Paso 2.1"
          >
            <RefreshCw size={13} /> Sincronizar con Paso 2.1
          </button>
          <button
            type="button"
            className="primary"
            style={{
              fontSize: '12px',
              padding: '6px 12px',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}
            onClick={() => setShowAddModal(true)}
          >
            <Plus size={15} /> Añadir componente dimensional
          </button>
        </div>
      </div>

      {/* Modal para añadir nuevo componente dimensional */}
      {showAddModal && (
        <div
          className="modal-overlay"
          onClick={() => setShowAddModal(false)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15,23,42,0.7)',
            zIndex: 9999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: '#ffffff',
              borderRadius: '10px',
              width: '100%',
              maxWidth: '520px',
              overflow: 'hidden',
              boxShadow: '0 20px 25px -5px rgba(0,0,0,0.3)',
            }}
          >
            <div
              style={{
                padding: '16px 20px',
                background: '#0284c7',
                color: '#ffffff',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <h3
                style={{
                  margin: 0,
                  fontSize: '15px',
                  color: '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                }}
              >
                <Plus size={18} /> Añadir Componente al Control Dimensional
              </h3>
              <button
                onClick={() => setShowAddModal(false)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: '#ffffff',
                  cursor: 'pointer',
                }}
              >
                ✕
              </button>
            </div>

            <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <label style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <span style={{ fontSize: '13px', fontWeight: 600, color: '#0f172a' }}>
                  Tipo de Plantilla Dimensional:
                </span>
                <select
                  value={selectedPlantillaToAdd}
                  onChange={(e) => {
                    const p = e.target.value as PlantillaDimensional;
                    setSelectedPlantillaToAdd(p);
                    setCustomTitleToAdd(PLANTILLAS_CONFIG[p].defaultNombre);
                  }}
                  style={{
                    padding: '9px 12px',
                    borderRadius: '6px',
                    border: '1px solid #cbd5e1',
                    fontSize: '13px',
                    fontWeight: 600,
                  }}
                >
                  <option value="camisa">Camisa / Tubo Cilindro (con cáncamo posterior)</option>
                  <option value="vastago">Vástago Cromado (con espiga y cáncamo delantero)</option>
                  <option value="cuerpo_intermedio">
                    Cuerpo Intermedio (Telescópico multietapa)
                  </option>
                  <option value="tapa">Tapa (Principal / Roscada #1, #2...)</option>
                  <option value="piston">Pistón (con canales de sellado)</option>
                </select>
              </label>

              <label style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <span style={{ fontSize: '13px', fontWeight: 600, color: '#0f172a' }}>
                  Nombre / Título de la Ficha (Aparecerá en el Word):
                </span>
                <input
                  type="text"
                  placeholder="Ej: Tapa roscada #1, Cuerpo intermedio 2, Vástago etapa 1..."
                  value={customTitleToAdd}
                  onChange={(e) => setCustomTitleToAdd(e.target.value)}
                  style={{
                    padding: '9px 12px',
                    borderRadius: '6px',
                    border: '1px solid #cbd5e1',
                    fontSize: '13px',
                  }}
                />
                <small style={{ color: '#64748b', fontSize: '11px' }}>
                  Puedes personalizar el nombre exacto que saldrá impreso en el informe oficial.
                </small>
              </label>
            </div>

            <div
              style={{
                padding: '14px 20px',
                background: '#f8fafc',
                borderTop: '1px solid #e2e8f0',
                display: 'flex',
                justifyContent: 'flex-end',
                gap: '10px',
              }}
            >
              <button type="button" className="outline" onClick={() => setShowAddModal(false)}>
                Cancelar
              </button>
              <button type="button" className="primary" onClick={handleConfirmAddNew}>
                <Plus size={15} /> Crear Componente
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Lista de Fichas de Componentes Dimensionales */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
        {items.map((item, idx) => {
          const config = PLANTILLAS_CONFIG[item.plantilla] || PLANTILLAS_CONFIG.camisa;
          const isExpanded = !!expandedIds[item.id];
          const isEditing = editingId === item.id;

          return (
            <div
              key={item.id}
              style={{
                border: '1px solid #cbd5e1',
                borderRadius: '8px',
                background: '#ffffff',
                boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
                overflow: 'hidden',
              }}
            >
              {/* Cabecera de la Tarjeta */}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '12px 18px',
                  background: isExpanded ? '#f1f5f9' : '#ffffff',
                  borderBottom: isExpanded ? '1px solid #cbd5e1' : 'none',
                  cursor: 'pointer',
                  userSelect: 'none',
                }}
                onClick={() => toggleExpand(item.id)}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: 1 }}>
                  {isExpanded ? (
                    <ChevronDown size={20} color="#0284c7" />
                  ) : (
                    <ChevronRight size={20} color="#64748b" />
                  )}

                  {/* Título editable */}
                  {isEditing ? (
                    <div
                      style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <input
                        type="text"
                        value={editingTitle}
                        onChange={(e) => setEditingTitle(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleSaveEditTitle(item.id);
                          if (e.key === 'Escape') setEditingId(null);
                        }}
                        autoFocus
                        style={{
                          fontSize: '15px',
                          fontWeight: 700,
                          padding: '4px 8px',
                          border: '2px solid #0284c7',
                          borderRadius: '4px',
                          color: '#0f172a',
                          width: '280px',
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => handleSaveEditTitle(item.id)}
                        style={{
                          background: '#0284c7',
                          color: '#fff',
                          border: 'none',
                          borderRadius: '4px',
                          padding: '6px 10px',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                        }}
                        title="Guardar nombre"
                      >
                        <Check size={14} />
                      </button>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ fontSize: '15px', fontWeight: 700, color: '#0f172a' }}>
                        {idx + 1}. {item.nombre}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleStartEditTitle(item);
                        }}
                        style={{
                          background: 'transparent',
                          border: 'none',
                          color: '#64748b',
                          cursor: 'pointer',
                          padding: '2px',
                        }}
                        title="Editar nombre del componente (aparecerá en el Word)"
                      >
                        <Edit2 size={13} />
                      </button>
                    </div>
                  )}

                  {/* Badge de plantilla */}
                  <span
                    style={{
                      fontSize: '11px',
                      fontWeight: 600,
                      padding: '2px 8px',
                      borderRadius: '4px',
                      background: '#e0f2fe',
                      color: '#0369a1',
                      border: '1px solid #bae6fd',
                    }}
                  >
                    Plantilla: {config.label}
                  </span>
                </div>

                {/* Acciones de la tarjeta */}
                <div
                  style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    className="outline"
                    style={{
                      fontSize: '11px',
                      padding: '4px 8px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px',
                    }}
                    onClick={() => handleDuplicateItem(item)}
                    title="Duplicar este componente con sus medidas"
                  >
                    <Copy size={13} /> Duplicar
                  </button>
                  <button
                    type="button"
                    className="outline"
                    style={{
                      fontSize: '11px',
                      padding: '4px 8px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px',
                      color: '#dc2626',
                      borderColor: '#fca5a5',
                    }}
                    onClick={() => handleDeleteItem(item.id, item.nombre)}
                    title="Eliminar componente dimensional"
                  >
                    <Trash2 size={13} /> Quitar
                  </button>
                </div>
              </div>

              {/* Contenido de la Ficha Técnica (Expandido) */}
              {isExpanded && (
                <div style={{ padding: '20px' }}>
                  {/* Panel Superior: Plano Técnico Acotado Oficial */}
                  <div
                    style={{
                      marginBottom: '20px',
                      background: '#ffffff',
                      border: '1px solid #e2e8f0',
                      borderRadius: '8px',
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        padding: '8px 14px',
                        background: '#f8fafc',
                        borderBottom: '1px solid #e2e8f0',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      }}
                    >
                      <span
                        style={{
                          fontSize: '12px',
                          fontWeight: 700,
                          color: '#334155',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                        }}
                      >
                        <Layers size={14} color="#0284c7" /> Esquema y Plano Técnico Acotado
                        Oficial: {item.nombre}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onOpenZoom(config.diagramaUrl, `Esquema Técnico Acotado: ${item.nombre}`)
                        }
                        style={{
                          background: '#ffffff',
                          border: '1px solid #cbd5e1',
                          borderRadius: '4px',
                          padding: '3px 8px',
                          fontSize: '11px',
                          color: '#0284c7',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '4px',
                          fontWeight: 600,
                        }}
                      >
                        <Maximize2 size={12} /> Ampliar esquema (Zoom)
                      </button>
                    </div>

                    <div
                      style={{
                        padding: '12px',
                        display: 'flex',
                        justifyContent: 'center',
                        alignItems: 'center',
                        background: '#ffffff',
                        cursor: 'zoom-in',
                      }}
                      onClick={() =>
                        onOpenZoom(config.diagramaUrl, `Esquema Técnico Acotado: ${item.nombre}`)
                      }
                      title="Haz clic para ver el plano en alta resolución"
                    >
                      <img
                        src={config.diagramaUrl}
                        alt={`Plano de ${item.nombre}`}
                        style={{
                          maxWidth: '100%',
                          maxHeight: '260px',
                          objectFit: 'contain',
                          display: 'block',
                        }}
                      />
                    </div>
                  </div>

                  {/* Panel Inferior: Grupos de Parámetros y Medidas */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    {config.grupos.map((grupo, gIdx) => (
                      <div
                        key={gIdx}
                        style={{
                          background: '#f8fafc',
                          border: '1px solid #e2e8f0',
                          borderRadius: '6px',
                          padding: '14px 16px',
                        }}
                      >
                        <h4
                          style={{
                            margin: '0 0 10px 0',
                            fontSize: '13px',
                            color: '#0369a1',
                            fontWeight: 700,
                          }}
                        >
                          {grupo.titulo}
                        </h4>

                        <div
                          style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))',
                            gap: '12px',
                          }}
                        >
                          {grupo.campos.map((campo) => (
                            <label
                              key={campo.key}
                              style={{
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '4px',
                              }}
                            >
                              <span style={{ fontSize: '12px', fontWeight: 600, color: '#334155' }}>
                                {campo.label}:
                              </span>
                              <input
                                type="text"
                                placeholder={campo.placeholder || '0.00'}
                                value={item.medidas[campo.key] || ''}
                                onChange={(e) =>
                                  handleFieldChange(item.id, campo.key, e.target.value)
                                }
                                style={{
                                  padding: '7px 10px',
                                  fontSize: '13px',
                                  border: '1px solid #cbd5e1',
                                  borderRadius: '5px',
                                  background: '#ffffff',
                                  color: '#0f172a',
                                  fontWeight: 500,
                                }}
                              />
                            </label>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
