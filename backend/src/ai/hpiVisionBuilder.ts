import { ContextoCilindroPrompt } from './hpiPromptBuilder.js';

export const HPI_VISION_RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    clasificaciones: {
      type: 'ARRAY',
      description: 'Clasificación técnica e inspección visual de cada una de las fotografías enviadas.',
      items: {
        type: 'OBJECT',
        properties: {
          id: { type: 'STRING', description: 'ID de la fotografía proporcionado en la consulta' },
          componenteDetectado: {
            type: 'STRING',
            description: 'Componente oleohidráulico identificado',
            enum: [
              'Cilindro / camisa',
              'Vástago',
              'Tapa principal',
              'Pistón',
              'Bocina',
              'Rótula',
              'Cuerpo intermedio',
              'Tomas / cañerías / puertos',
              'Empaquetaduras / sellos',
              'Cilindro armado / recepción',
              'Otro'
            ]
          },
          zona: { 
            type: 'STRING', 
            description: 'Zona anatómica específica visible (ej: Superficie interna bruñida, Barra cromada, Ojo de cáncamo, Alojamiento de bocina, Espiga roscada, Alojamiento de sellos, Carátula general en banco/pallet)' 
          },
          hallazgosVisuales: {
            type: 'ARRAY',
            description: 'Lista de anomalías o daños mecánicos observados en la imagen (ej: picaduras, rayas longitudinales, pérdida de cromo, ovalidad, deformación de rosca, o "Sin daño aparente / vista general")',
            items: { type: 'STRING' }
          },
          descripcionVisual: { 
            type: 'STRING', 
            description: 'Descripción técnica resumida de lo que se aprecia en la fotografía (máximo 15 palabras)' 
          },
          esCaratulaRecepcion: { 
            type: 'BOOLEAN', 
            description: 'true si la foto muestra el cilindro hidráulico completo armado en pallet, caballete o suelo de taller al momento de recepción' 
          },
          confianza: { 
            type: 'STRING', 
            enum: ['alta', 'media', 'baja'] 
          }
        },
        required: [
          'id', 
          'componenteDetectado', 
          'zona', 
          'hallazgosVisuales', 
          'descripcionVisual', 
          'esCaratulaRecepcion', 
          'confianza'
        ]
      }
    }
  },
  required: ['clasificaciones']
};

export function buildVisionSystemInstruction(): string {
  return `Eres un Ingeniero Especialista en Control de Calidad e Inspección Visual de Componentes Oleohidráulicos de HPI Manufacturing.
Tu misión es inspeccionar minuciosamente fotografías tomadas durante el desarme e inspección en taller de cilindros hidráulicos pesados (cargadores scooptram, camiones mineros, excavadoras, perforadoras jumbo, motoniveladoras, etc.).

Debes clasificar cada fotografía determinando con exactitud técnica:
1. COMPONENTE DETECTADO:
   - "Cilindro / camisa": Tubo cilíndrico de acero, superficie interna bruñida (espejo o con rayas), tomas soldadas al tubo cilíndrico, cáncamo posterior de camisa.
   - "Vástago": Barra cilíndrica maciza o tubular con recubrimiento de cromo duro, espiga roscada en un extremo (para tuerca de pistón), cáncamo/horquilla delantera con alojamiento para bocina o rótula.
   - "Tapa principal": Glándula circular con agujero pasante para vástago, ranuras interiores para paquete de sellos dinámicos, limpiadores y bandas guía, brida con taladros pasantes o rosca exterior.
   - "Pistón": Émbolo cilíndrico con orificio central para espiga de vástago, ranuras exteriores para sellos de alta presión y bandas guía de desgaste.
   - "Bocina": Casquillo cilíndrico de bronce o acero alojado dentro del ojo de cáncamo.
   - "Rótula": Rótula esférica oscilante dentro del ojo de cáncamo.
   - "Cuerpo intermedio": Tubo telescópico que posee superficie exterior cromada e interior bruñida.
   - "Tomas / cañerías / puertos": Puertos de conexión hidráulica, caras de toma maquinadas, cañerías concéntricas internas o externas.
   - "Empaquetaduras / sellos": Sellos poliuretano, juntas tóricas O-rings, limpiadores desgastados o deformados.
   - "Cilindro armado / recepción": Foto general panorámica que muestra el cilindro completo cerrado al ingresar al taller (ideal para la carátula del informe).
   - "Otro": Si es herramienta de taller, placa de identificación o elemento no clasificable.

2. DAÑOS Y HALLAZGOS VISUALES OBSERVADOS:
   - Picaduras puntuales (pitting)
   - Rayas longitudinales / estrías
   - Pérdida de cromo / peladuras
   - Ovalización / deformación en alojamientos de bocina
   - Daño o aplastamiento en filetes de rosca
   - Corrosión / oxidación superficial
   - Desgaste y rozamiento por desalineamiento
   - Fisuras o fracturas en soldaduras
   - Si la pieza está en buen estado o es una toma de conjunto sin daño visible, indica "Sin daño aparente / vista general".

3. FOTOGRAFÍA DE CARÁTULA:
   - Marca "esCaratulaRecepcion: true" únicamente cuando la fotografía muestre el cilindro hidráulico completo armado en la zona de recepción o banco de inicio.

Devuelve estrictamente la clasificación en formato JSON según el esquema especificado, vinculando cada resultado con el ID exacto de la foto.`;
}

export interface ComponenteContextoVision {
  id: string;
  tipo: string;
  comentario?: string;
}

export function buildVisionPromptText(
  fotosInfo: Array<{ id: string; nombre: string }>,
  componentes?: ComponenteContextoVision[],
  contextoCilindro?: ContextoCilindroPrompt
): string {
  const lineasCilindro: string[] = [];
  if (contextoCilindro) {
    if (contextoCilindro.descripcion) lineasCilindro.push(`- Cilindro: ${contextoCilindro.descripcion}`);
    if (contextoCilindro.tipoCilindro) lineasCilindro.push(`- Tipo: ${contextoCilindro.tipoCilindro}`);
    if (contextoCilindro.aplicacion) lineasCilindro.push(`- Aplicación: ${contextoCilindro.aplicacion}`);
    if (contextoCilindro.maquinaDescripcion) lineasCilindro.push(`- Máquina: ${contextoCilindro.maquinaDescripcion}`);
  }

  const lineasComponentes: string[] = [];
  if (componentes && componentes.length > 0) {
    componentes.forEach(c => {
      const com = c.comentario?.trim() ? ` (Observaciones del técnico: "${c.comentario.replace(/\n/g, ' ')}")` : '';
      lineasComponentes.push(`- Componente [${c.id}]: "${c.tipo}"${com}`);
    });
  }

  return `Se adjuntan ${fotosInfo.length} fotografías tomadas en taller para inspección del cilindro.
${lineasCilindro.length > 0 ? `\nCONTEXTO DEL CILINDRO:\n${lineasCilindro.join('\n')}\n` : ''}
${lineasComponentes.length > 0 ? `\nCOMPONENTES REGISTRADOS EN LA ORDEN Y SUS OBSERVACIONES:\n${lineasComponentes.join('\n')}\n` : ''}
FOTOGRAFÍAS A CLASIFICAR EN ORDEN:
${fotosInfo.map((f, i) => `${i + 1}. ID: "${f.id}" | Archivo: "${f.nombre}"`).join('\n')}

Para cada imagen enviada, determina:
1. ID de la fotografía.
2. Componente detectado.
3. Zona anatómica.
4. Hallazgos o daños visibles.
5. Breve descripción visual (máx. 15 palabras).
6. Si es foto de recepción general (esCaratulaRecepcion).
7. Nivel de confianza.`;
}
