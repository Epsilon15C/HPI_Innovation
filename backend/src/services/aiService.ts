import { config } from '../config/env.js';
import { buildSystemInstruction, HPI_RESPONSE_SCHEMA } from '../ai/hpiPromptBuilder.js';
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
   * Analiza las observaciones técnicas del evaluador y sugiere recomendaciones oficiales de la Matriz HPI.
   */
  public async suggestRecommendations(
    componente: string,
    textoHallazgos: string,
    posicion?: string
  ): Promise<{
    success: boolean;
    data: AiSuggestionResult;
    source: 'gemini-3.6-flash' | 'gemini-2.5-flash' | 'fallback_matrix';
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

    // 1. Intentar llamar a Gemini (con tolerancia a fallos entre gemini-3.6-flash y gemini-2.5-flash)
    if (config.geminiApiKey && config.geminiApiKey !== 'tu_api_key_de_google_aqui') {
      try {
        // @ts-ignore
        const { GoogleGenAI } = await import('@google/genai');
        const ai = new GoogleGenAI({ apiKey: config.geminiApiKey });

        const promptText = `Componente HPI a evaluar: ${componente}${posicion ? ` (Posición / Ubicación: ${posicion})` : ''}
Observaciones técnicas del evaluador:
"${textoLimpio}"

Recuerda:
1. "comentarioNormalizado" debe reformular con formato técnico impecable y viñetas (• ...) ÚNICAMENTE lo que el usuario observó, sin inventar partes ni daños adicionales.
2. "recomendacionesSugeridas" debe seleccionar las recomendaciones oficiales de HPI compatibles con la anatomía de un ${componente}.`;

        const modelsToTry = ['gemini-3.6-flash', 'gemini-2.5-flash'];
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
          console.error('[HPI-AI] Fallaron ambos modelos de Gemini:', lastError?.message || lastError);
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
}

export const aiService = new AiService();
