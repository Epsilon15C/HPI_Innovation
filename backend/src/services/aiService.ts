import { config } from '../config/env.js';
import {
  buildSystemInstruction,
  buildPromptText,
  HPI_RESPONSE_SCHEMA,
  ContextoCilindroPrompt
} from '../ai/hpiPromptBuilder.js';
import {
  buildVisionSystemInstruction,
  buildVisionPromptText,
  HPI_VISION_RESPONSE_SCHEMA,
  ComponenteContextoVision
} from '../ai/hpiVisionBuilder.js';
import {
  CATALOGO_RECOMENDACIONES,
  REGLAS_MATRIZ,
  CATALOGO_HALLAZGOS,
  RecomendacionCatalogo
} from '../ai/hpiMasterMatrix.js';

export interface HallazgoDetectado {
  textoOriginal: string;
  idHallazgo?: string;
  zona?: string;
  severidad?: string;
  descripcionNormalizada?: string;
}

export interface RecomendacionSugeridaIA {
  idRec: string;
  texto: string;
  prioridad: 'Principal' | 'Alternativa' | 'Condicional';
  justificacion?: string;
  aplicaTaller: boolean;
}

export interface AiSuggestionResult {
  hallazgosDetectados: HallazgoDetectado[];
  comentarioNormalizado: string;
  recomendacionesSugeridas: RecomendacionSugeridaIA[];
  trabajosTallerSugeridos: string[];
}

export class AiService {
  /**
   * Analiza las observaciones técnicas del evaluador y sugiere recomendaciones oficiales de la Matriz HPI
   * con conciencia del contexto operativo y variante de diseño del cilindro.
   */
  public async suggestRecommendations(
    componente: string,
    textoHallazgos: string,
    posicion?: string,
    contextoCilindro?: ContextoCilindroPrompt
  ): Promise<{
    success: boolean;
    data: AiSuggestionResult;
    source: 'gemini-3.8-flash' | 'gemini-3.7-flash' | 'gemini-3.6-flash' | 'fallback_matrix';
    note?: string;
  }> {
    const textoLimpio = (textoHallazgos || '').trim();
    if (!textoLimpio) {
      return {
        success: true,
        data: {
          hallazgosDetectados: [],
          comentarioNormalizado: '',
          recomendacionesSugeridas: [],
          trabajosTallerSugeridos: []
        },
        source: 'fallback_matrix',
        note: 'Texto de hallazgos vacío'
      };
    }

    // 1. Intentar llamar a Gemini (Prioridad 1: gemini-3.8-flash, Prioridad 2: gemini-3.7-flash, Prioridad 3: gemini-3.6-flash)
    if (config.geminiApiKey && config.geminiApiKey !== 'tu_api_key_de_google_aqui') {
      try {
        // @ts-ignore
        const { GoogleGenAI } = await import('@google/genai');
        const ai = new GoogleGenAI({ apiKey: config.geminiApiKey });

        const promptText = buildPromptText(componente, textoLimpio, posicion, contextoCilindro);

        // Modelos ordenados por prioridad solicitada
        const modelsToTry = ['gemini-3.8-flash', 'gemini-3.7-flash', 'gemini-3.6-flash'];
        let lastError: any = null;

        for (const modelCode of modelsToTry) {
          try {
            const response = await ai.models.generateContent({
              model: modelCode,
              contents: promptText,
              config: {
                systemInstruction: buildSystemInstruction(),
                responseMimeType: 'application/json',
                responseJsonSchema: HPI_RESPONSE_SCHEMA,
                temperature: 0.1
              }
            });

            if (response.text) {
              const parsed = JSON.parse(response.text) as AiSuggestionResult;
              return {
                success: true,
                data: parsed,
                source: modelCode as any
              };
            }
          } catch (modelErr: any) {
            console.warn(`[HPI-AI] Intento con ${modelCode} falló (${modelErr?.message || modelErr}), probando alternativa...`);
            lastError = modelErr;
          }
        }

        if (lastError) {
          console.error('[HPI-AI] Fallaron los modelos de Gemini:', lastError?.message || lastError);
        }
      } catch (err: any) {
        console.warn(
          '[HPI-AI] Error cargando SDK @google/genai o inicializando cliente:',
          err?.message || err
        );
      }
    }

    // 2. Motor determinístico de respaldo (anatomía corregida según Catálogo HPI V2)
    const fallbackResult = this.runDeterministicMatrixMatcher(componente, textoLimpio, posicion);
    return {
      success: true,
      data: fallbackResult,
      source: 'fallback_matrix',
      note: !config.geminiApiKey
        ? 'Modo local: GEMINI_API_KEY no configurada en backend/.env'
        : 'Modo local: Error temporal en servicio de IA; usando reglas directas HPI V2'
    };
  }

  /**
   * Motor determinístico de reglas HPI: analiza palabras clave con respeto total a la anatomía del componente
   */
  private runDeterministicMatrixMatcher(
    componente: string,
    texto: string,
    posicion?: string
  ): AiSuggestionResult {
    const lower = texto.toLowerCase();
    const hallazgosDetectados: HallazgoDetectado[] = [];
    const recsMap = new Map<string, RecomendacionSugeridaIA>();
    const trabajosTaller: string[] = [];
    const lineasNormalizadas: string[] = [];

    const compNorm = componente.toLowerCase();
    const esVastago = compNorm.includes('vástago') || compNorm.includes('vastago');
    const esCamisa = compNorm.includes('cilindro') || compNorm.includes('camisa') || compNorm.includes('tubo');
    const esTapa = compNorm.includes('tapa') || compNorm.includes('prensaestopa') || compNorm.includes('guía');
    const esPiston = compNorm.includes('pistón') || compNorm.includes('piston');

    // -------------------------------------------------------------
    // COMENTARIOS: Solo reformular lo que el usuario escribió
    // -------------------------------------------------------------
    const frases = texto
      .split(/[.\n;]/)
      .map(f => f.trim())
      .filter(f => f.length > 5);

    if (frases.length > 0) {
      frases.forEach(frase => {
        let pulida = frase.charAt(0).toUpperCase() + frase.slice(1);
        pulida = pulida.replace(/\brobados?\b/gi, 'barridos con pérdida de perfil funcional');
        pulida = pulida.replace(/\bovoide\b/gi, 'con ovalidad dimensional');
        pulida = pulida.replace(/\bvastago\b/gi, 'vástago');
        pulida = pulida.replace(/\bcancamo\b/gi, 'cáncamo');
        lineasNormalizadas.push(pulida.endsWith('.') ? pulida : `${pulida}.`);
      });
    } else {
      lineasNormalizadas.push(texto);
    }

    // -------------------------------------------------------------
    // RECOMENDACIONES SEGÚN ANATOMÍA
    // -------------------------------------------------------------

    // CASO 1: VÁSTAGO
    if (esVastago) {
      if (lower.includes('cromo') || lower.includes('cromado') || lower.includes('picadura') || lower.includes('raya')) {
        hallazgosDetectados.push({
          textoOriginal: 'Picaduras o desgaste en superficie cromada',
          idHallazgo: 'DS-003',
          zona: 'Superficie cromada',
          severidad: 'leve/moderada',
          descripcionNormalizada: 'Superficie cromada presenta picaduras y desgaste superficial.'
        });
        const rec05 = CATALOGO_RECOMENDACIONES.find(r => r.id === 'REC-005');
        if (rec05) {
          recsMap.set(rec05.id, {
            idRec: rec05.id,
            texto: rec05.recomendacion,
            prioridad: 'Principal',
            justificacion: 'Reacondicionar superficie mediante desrecubrimiento, rectificado previo, cromado duro y rectificado final.',
            aplicaTaller: true
          });
        }
        trabajosTaller.push('Cromado duro y rectificado final de vástago');
      }

      if (lower.includes('cancamo') || lower.includes('cáncamo') || lower.includes('ojo') || lower.includes('ovoide')) {
        hallazgosDetectados.push({
          textoOriginal: 'Ojo de cáncamo ovalado o con desgaste',
          idHallazgo: 'DM-001',
          zona: 'Alojamiento de ojo de cáncamo',
          severidad: 'moderada',
          descripcionNormalizada: 'Alojamiento de ojo de cáncamo con deformación ovalada y pérdida de geometría.'
        });
        const rec11 = CATALOGO_RECOMENDACIONES.find(r => r.id === 'REC-011');
        if (rec11) {
          recsMap.set(rec11.id, {
            idRec: rec11.id,
            texto: rec11.recomendacion,
            prioridad: 'Principal',
            justificacion: 'Rellenar con soldadura y barrenar ojo de cáncamo para restablecer concentricidad y redondez.',
            aplicaTaller: true
          });
        }
        trabajosTaller.push('Rellenar con soldadura y barrenar alojamiento de ojo de cáncamo');
      }

      if (lower.includes('rosca') || lower.includes('espiga') || lower.includes('hilo') || lower.includes('robado')) {
        hallazgosDetectados.push({
          textoOriginal: 'Rosca de espiga con hilos dañados',
          idHallazgo: 'RM-001',
          zona: 'Rosca de espiga de vástago',
          severidad: 'moderada/crítica',
          descripcionNormalizada: 'Rosca de espiga presenta hilos barridos y pérdida de paso funcional.'
        });
        const rec06 = CATALOGO_RECOMENDACIONES.find(r => r.id === 'REC-006');
        if (rec06) {
          recsMap.set(rec06.id, {
            idRec: rec06.id,
            texto: 'Rectificado y repase de rosca de espiga',
            prioridad: 'Principal',
            justificacion: 'Mecanizar y repasar hilos de rosca para garantizar apriete seguro.',
            aplicaTaller: true
          });
        }
        trabajosTaller.push('Repasar hilado de rosca de espiga / tornear espiga nueva');
      }

      const rec27 = CATALOGO_RECOMENDACIONES.find(r => r.id === 'REC-027');
      if (rec27) {
        recsMap.set(rec27.id, {
          idRec: rec27.id,
          texto: rec27.recomendacion,
          prioridad: 'Principal',
          justificacion: 'Control dimensional de diámetros y rectitud.',
          aplicaTaller: true
        });
      }
    }
    // CASO 2: CILINDRO / CAMISA
    else if (esCamisa) {
      if (lower.includes('raya') || lower.includes('superficie interna') || lower.includes('bruñid')) {
        hallazgosDetectados.push({
          textoOriginal: 'Rayaduras en superficie interna',
          idHallazgo: 'DS-001',
          zona: 'Superficie interna bruñida',
          severidad: 'leve',
          descripcionNormalizada: 'Superficie interna presenta rayaduras en su longitud bruñida.'
        });
        const rec03 = CATALOGO_RECOMENDACIONES.find(r => r.id === 'REC-003');
        if (rec03) {
          recsMap.set(rec03.id, {
            idRec: rec03.id,
            texto: rec03.recomendacion,
            prioridad: 'Principal',
            justificacion: 'Eliminar imperfecciones sin exceder tolerancia dimensional.',
            aplicaTaller: true
          });
        }
        trabajosTaller.push(`Bruñido interior de ${compNorm}`);
      }

      if (lower.includes('toma') || lower.includes('puerto')) {
        const rec07 = CATALOGO_RECOMENDACIONES.find(r => r.id === 'REC-007');
        if (rec07) {
          recsMap.set(rec07.id, {
            idRec: rec07.id,
            texto: rec07.recomendacion,
            prioridad: 'Principal',
            justificacion: 'Garantizar plano hermético de brida de toma hidráulica.',
            aplicaTaller: true
          });
        }
        trabajosTaller.push('Rectificado de caras de toma');
      }
    }
    // CASO 3: TAPA O PISTÓN
    else {
      if (lower.includes('limpiador')) {
        const rec18 = CATALOGO_RECOMENDACIONES.find(r => r.id === 'REC-018');
        if (rec18) {
          recsMap.set(rec18.id, {
            idRec: rec18.id,
            texto: rec18.recomendacion,
            prioridad: 'Principal',
            justificacion: 'Reemplazo de elemento de sellado/limpieza.',
            aplicaTaller: false
          });
        }
      }

      if (lower.includes('bocina')) {
        const rec10 = CATALOGO_RECOMENDACIONES.find(r => r.id === 'REC-010');
        if (rec10) {
          recsMap.set(rec10.id, {
            idRec: rec10.id,
            texto: rec10.recomendacion,
            prioridad: 'Principal',
            justificacion: 'Fabricar bocina con material bronce SAE 660.',
            aplicaTaller: true
          });
        }
        trabajosTaller.push('Fabricar bocina nueva en torno');
      }

      if (lower.includes('sello') || lower.includes('canal')) {
        const rec19 = CATALOGO_RECOMENDACIONES.find(r => r.id === 'REC-019');
        if (rec19) {
          recsMap.set(rec19.id, {
            idRec: rec19.id,
            texto: rec19.recomendacion,
            prioridad: 'Principal',
            justificacion: 'Revisar y rectificar canales para estanqueidad.',
            aplicaTaller: true
          });
        }
      }
    }

    const comentarioNormalizado = lineasNormalizadas.map(l => l.startsWith('•') ? l : `• ${l}`).join('\n');

    return {
      hallazgosDetectados,
      comentarioNormalizado: comentarioNormalizado || texto,
      recomendacionesSugeridas: Array.from(recsMap.values()),
      trabajosTallerSugeridos: Array.from(new Set(trabajosTaller))
    };
  }

  /**
   * Clasifica e inspecciona un lote de fotografías tomadas en taller utilizando Gemini Multimodal (3.8 Flash)
   * detectando componente, zona anatómica, hallazgos visuales y afinidad con las notas del técnico.
   */
  public async classifyPhotos(
    photos: InputPhotoToClassify[],
    componentes?: ComponenteContextoVision[],
    contextoCilindro?: ContextoCilindroPrompt
  ): Promise<{
    success: boolean;
    data: FotoClasificadaResult[];
    source: string;
    note?: string;
  }> {
    if (!photos || photos.length === 0) {
      return { success: true, data: [], source: 'none', note: 'No se enviaron fotos para clasificar' };
    }

    const BATCH_SIZE = 5;
    const batches: InputPhotoToClassify[][] = [];
    for (let i = 0; i < photos.length; i += BATCH_SIZE) {
      batches.push(photos.slice(i, i + BATCH_SIZE));
    }

    const modelos = ['gemini-3.8-flash', 'gemini-3.7-flash', 'gemini-3.6-flash'];
    let aiClient: any = null;
    if (config.geminiApiKey && config.geminiApiKey !== 'tu_api_key_de_google_aqui') {
      try {
        const { GoogleGenAI } = await import('@google/genai');
        aiClient = new GoogleGenAI({ apiKey: config.geminiApiKey });
      } catch (err) {
        console.warn('[HPI-Vision] Error instanciando GoogleGenAI:', err);
      }
    }

    const todasClasificadas: FotoClasificadaResult[] = [];
    let motorUsado = 'fallback_heuristica';

    for (const batch of batches) {
      let batchSuccess = false;

      if (aiClient) {
        const fotosValidas = batch.filter(f => f.dataUrl && f.dataUrl.length > 50);

        if (fotosValidas.length > 0) {
          const contents: any[] = [];
          for (const f of fotosValidas) {
            const { mimeType, data } = parseBase64DataUrl(f.dataUrl);
            contents.push({
              inlineData: {
                mimeType,
                data
              }
            });
          }

          const promptText = buildVisionPromptText(
            fotosValidas.map(f => ({ id: f.id, nombre: f.nombre })),
            componentes,
            contextoCilindro
          );
          contents.push(promptText);

          for (const modelCode of modelos) {
            try {
              const res = await aiClient.models.generateContent({
                model: modelCode,
                contents: contents,
                config: {
                  systemInstruction: buildVisionSystemInstruction(),
                  responseMimeType: 'application/json',
                  responseJsonSchema: HPI_VISION_RESPONSE_SCHEMA,
                  temperature: 0.1
                }
              });

              if (res.text) {
                const parsed = JSON.parse(res.text);
                const clasifs = parsed.clasificaciones || [];
                for (const c of clasifs) {
                  const original = batch.find(f => f.id === c.id);
                  const afinidad = asociarConComponente(c, componentes);
                  todasClasificadas.push({
                    id: c.id,
                    nombre: original?.nombre,
                    componenteDetectado: c.componenteDetectado,
                    zona: c.zona,
                    hallazgosVisuales: c.hallazgosVisuales || [],
                    descripcionVisual: c.descripcionVisual,
                    esCaratulaRecepcion: !!c.esCaratulaRecepcion,
                    confianza: c.confianza || 'alta',
                    componenteCoincidenteId: afinidad.componenteCoincidenteId,
                    esEvidenciaDeHallazgo: afinidad.esEvidenciaDeHallazgo
                  });
                }
                batchSuccess = true;
                motorUsado = modelCode;
                break;
              }
            } catch (err: any) {
              console.warn(`[HPI-Vision] Error con ${modelCode} en lote:`, err?.message || err);
            }
          }
        }
      }

      // Si no hubo respuesta del modelo en este lote, aplicar fallback inteligente
      if (!batchSuccess) {
        for (const f of batch) {
          const fallback = fallbackClassifyPhoto(f, componentes);
          todasClasificadas.push(fallback);
        }
      }
    }

    return {
      success: true,
      data: todasClasificadas,
      source: motorUsado
    };
  }
}

export interface InputPhotoToClassify {
  id: string;
  nombre: string;
  dataUrl: string;
}

export interface FotoClasificadaResult {
  id: string;
  nombre?: string;
  componenteDetectado: string;
  zona: string;
  hallazgosVisuales: string[];
  descripcionVisual: string;
  esCaratulaRecepcion: boolean;
  confianza: 'alta' | 'media' | 'baja';
  componenteCoincidenteId?: string | null;
  esEvidenciaDeHallazgo?: boolean;
}

function parseBase64DataUrl(dataUrl: string): { mimeType: string; data: string } {
  if (dataUrl.startsWith('data:')) {
    const commaIndex = dataUrl.indexOf(',');
    if (commaIndex !== -1) {
      const header = dataUrl.substring(0, commaIndex);
      const data = dataUrl.substring(commaIndex + 1);
      const mimeMatch = header.match(/data:(.*?);/);
      const mimeType = mimeMatch ? mimeMatch[1] : 'image/jpeg';
      return { mimeType, data };
    }
  }
  return { mimeType: 'image/jpeg', data: dataUrl };
}

function asociarConComponente(
  clasif: any,
  componentes?: ComponenteContextoVision[]
): { componenteCoincidenteId: string | null; esEvidenciaDeHallazgo: boolean } {
  if (!componentes || componentes.length === 0) {
    return { componenteCoincidenteId: null, esEvidenciaDeHallazgo: false };
  }

  const cDet = (clasif.componenteDetectado || '').toLowerCase();
  const comp = componentes.find(c => {
    const t = (c.tipo || '').toLowerCase();
    if (cDet.includes('camisa') || cDet.includes('cilindro')) return t.includes('camisa') || t.includes('cilindro');
    if (cDet.includes('vástago') || cDet.includes('vastago')) return t.includes('vástago') || t.includes('vastago');
    if (cDet.includes('tapa')) return t.includes('tapa');
    if (cDet.includes('pistón') || cDet.includes('piston')) return t.includes('pistón') || t.includes('piston');
    if (cDet.includes('bocina')) return t.includes('bocina');
    if (cDet.includes('rótula') || cDet.includes('rotula')) return t.includes('rótula') || t.includes('rotula');
    if (cDet.includes('cuerpo intermedio')) return t.includes('intermedio');
    return false;
  });

  if (!comp) {
    return { componenteCoincidenteId: null, esEvidenciaDeHallazgo: false };
  }

  let esEvidencia = false;
  if (comp.comentario && comp.comentario.trim().length > 0) {
    const comLower = comp.comentario.toLowerCase();
    const hallazgosTexto = [...(clasif.hallazgosVisuales || []), clasif.descripcionVisual || ''].join(' ').toLowerCase();
    const palabras = ['picadura', 'raya', 'estría', 'cromo', 'rosca', 'barrido', 'robado', 'ojo', 'ovoide', 'ovalad', 'bocina', 'desgaste', 'corrosión', 'fisura', 'falla', 'golpe', 'mordid', 'dañad'];
    for (const p of palabras) {
      if (comLower.includes(p) && hallazgosTexto.includes(p)) {
        esEvidencia = true;
        break;
      }
    }
  }

  return { componenteCoincidenteId: comp.id, esEvidenciaDeHallazgo: esEvidencia };
}

function fallbackClassifyPhoto(
  foto: InputPhotoToClassify,
  componentes?: ComponenteContextoVision[]
): FotoClasificadaResult {
  const n = (foto.nombre || '').toLowerCase();
  let compDetectado = 'Otro';
  let zona = 'General';
  let esCaratula = false;

  if (n.includes('recep') || n.includes('inicio') || n.includes('llegada') || n.includes('general') || n.includes('cilindro_ar')) {
    compDetectado = 'Cilindro armado / recepción';
    zona = 'Banco de recepción / pallet';
    esCaratula = true;
  } else if (n.includes('camisa') || n.includes('cilindro') || n.includes('tubo')) {
    compDetectado = 'Cilindro / camisa';
    zona = n.includes('intern') ? 'Superficie interna bruñida' : 'Exterior de camisa / cáncamo';
  } else if (n.includes('vastago') || n.includes('vástago') || n.includes('barra')) {
    compDetectado = 'Vástago';
    zona = n.includes('ojo') || n.includes('cancamo') ? 'Ojo de cáncamo delantero' : n.includes('rosca') ? 'Espiga roscada' : 'Barra cromada';
  } else if (n.includes('tapa')) {
    compDetectado = 'Tapa principal';
    zona = 'Alojamiento de sellos / brida';
  } else if (n.includes('piston') || n.includes('pistón') || n.includes('embolo')) {
    compDetectado = 'Pistón';
    zona = 'Ranuras de sellos y bandas guía';
  } else if (n.includes('bocina')) {
    compDetectado = 'Bocina';
    zona = 'Diámetro interior de bocina';
  }

  const afinidad = asociarConComponente({ componenteDetectado: compDetectado, hallazgosVisuales: [] }, componentes);

  return {
    id: foto.id,
    nombre: foto.nombre,
    componenteDetectado: compDetectado,
    zona,
    hallazgosVisuales: ['Inspección visual preliminar'],
    descripcionVisual: `Fotografía de ${compDetectado.toLowerCase()} (${foto.nombre})`,
    esCaratulaRecepcion: esCaratula,
    confianza: 'media',
    componenteCoincidenteId: afinidad.componenteCoincidenteId,
    esEvidenciaDeHallazgo: afinidad.esEvidenciaDeHallazgo
  };
}

export const aiService = new AiService();

