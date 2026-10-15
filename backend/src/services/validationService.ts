import { EvaluationPayload, ComponentName } from '../types/backend.js';

const COMPONENTS: ComponentName[] = [
  'Cilindro',
  'Vástago',
  'Tapa principal',
  'Pistón',
  'Sellos y repuestos'
];

export function validateSubmitToReview(payload: EvaluationPayload): string[] {
  const missing: string[] = [];

  // 1. Datos Generales
  if (!payload.cliente?.trim()) missing.push('1. Cliente o razón social');
  if (!payload.ot?.trim()) missing.push('1. Orden de Trabajo (OT)');
  if (!payload.fecha?.trim()) missing.push('1. Fecha de evaluación');

  // 2. Datos del Componente
  if (!payload.descripcion?.trim()) missing.push('2. Descripción del componente');
  if (!payload.modelo?.trim()) missing.push('2. Modelo del componente');
  if (!payload.marca?.trim()) missing.push('2. Marca del componente');
  if (!payload.aplicacion?.trim()) missing.push('2. Aplicación del componente');

  // 3. Datos de la Máquina
  if (!payload.maquinaDescripcion?.trim()) missing.push('3. Descripción de la máquina');
  if (!payload.maquinaModelo?.trim()) missing.push('3. Modelo de la máquina');
  if (!payload.maquinaMarca?.trim()) missing.push('3. Marca de la máquina');

  // 4. Recepción: Fotografía obligatoria (D-HPI-028)
  if (!payload.recepcionFoto?.dataUrl) {
    missing.push('4. Recepción: Fotografía obligatoria del cilindro al ingresar a planta');
  }

  // 5. Componentes evaluados
  if (Array.isArray(payload.componentesEvaluados) && payload.componentesEvaluados.length > 0) {
    payload.componentesEvaluados.forEach((comp, idx) => {
      const nombreVisible = comp.posicion ? `${comp.tipo} (${comp.posicion})` : comp.tipo || `Componente #${idx + 1}`;
      if (!Array.isArray(comp.fotos) || comp.fotos.length < 2) {
        missing.push(`${nombreVisible}: mínimo 2 fotografías (de 2 a 6 permitidas)`);
      } else if (comp.fotos.length > 6) {
        missing.push(`${nombreVisible}: máximo 6 fotografías permitidas`);
      }

      if (!comp?.comentario?.trim()) {
        missing.push(`${nombreVisible}: comentario u observación técnica`);
      }
      if (!comp?.recomendacion?.trim()) {
        missing.push(`${nombreVisible}: recomendación técnica`);
      }
    });
  } else {
    // Fallback legacy
    COMPONENTS.forEach(name => {
      const comp = payload.componentes?.[name];
      if (!comp || !Array.isArray(comp.fotos) || comp.fotos.length < 2) {
        missing.push(`${name}: mínimo 2 fotografías (de 2 a 6 permitidas en filas de dos columnas)`);
      } else if (comp.fotos.length > 6) {
        missing.push(`${name}: máximo 6 fotografías permitidas`);
      }

      if (!comp?.comentario?.trim()) {
        missing.push(`${name}: comentario u observación técnica`);
      }
      if (!comp?.recomendacion?.trim()) {
        missing.push(`${name}: recomendación técnica`);
      }
    });
  }

  // 7. Repuestos (D-HPI-029: 4 columnas ITEM, DESCRIPCION, N/P, CANT)
  if (!payload.repuestos || !payload.repuestos.some(s => s.descripcion?.trim())) {
    missing.push('7. Listado de repuestos: Al menos 1 repuesto con descripción (campos: Ítem, Descripción, N/P, Cant.)');
  }

  // 8. Maquinados y recuperaciones
  if (!payload.trabajos || !payload.trabajos.some(t => t?.trim())) {
    missing.push('8. Maquinados y recuperaciones: Al menos 1 trabajo técnico detallado');
  }

  // 9. Conclusiones técnicas
  if (!payload.conclusiones || !payload.conclusiones.some(c => c?.trim())) {
    missing.push('9. Conclusiones técnicas: Al menos 1 conclusión');
  }

  return missing;
}
