import type { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import { GoogleGenAI } from "@google/genai";

export interface ComponentInput {
  tipo: string;
  posicion?: string;
  comentario?: string;
  recomendacion: string;
}

export interface ConclusionGenerationResult {
  configured: boolean;
  model: string;
  maquinados: string[];
  conclusiones: string[];
}

const MACHINING_PATTERN =
  /(?:bruñir|cromar|cromado|rectificar|rectificado|rellenar|barrenar|maquinar|mecanizar|repasar|fabricar|pulir|embocinar|soldar|alojamiento|buje|cáncamo|bocina|tubo|vástago|pistón|tapa)/i;
const REPLACEMENT_ONLY_PATTERN =
  /^(?:reemplazar|cambiar)\s+(?:kit\s+de\s+sellos|juego\s+de\s+sellos|sellos|pernos|tornillos|arandelas|o-rings?)\b/i;

function heuristicExtraction(componentes: ComponentInput[]) {
  const maquinados: string[] = [];
  const conclusiones: string[] = [];

  for (const c of componentes) {
    const name = [c.tipo, c.posicion].filter(Boolean).join(" · ");
    const reco = c.recomendacion ? c.recomendacion.trim() : "";

    if (reco) {
      const sentences = reco
        .split(/[\r\n;]+|(?<=\.)\s+/)
        .map((s) => s.trim())
        .filter(Boolean);
      for (const sent of sentences) {
        if (
          MACHINING_PATTERN.test(sent) &&
          !REPLACEMENT_ONLY_PATTERN.test(sent)
        ) {
          // Colocar tal cual fue escrita en la recomendación
          if (!maquinados.includes(sent)) {
            maquinados.push(sent);
          }
        }
      }
    }

    if (c.comentario && c.comentario.trim()) {
      const comTrim = c.comentario.trim();
      // Conclusiones muy cortas y factuales, sin especular causas
      const cleanCom = comTrim.endsWith(".") ? comTrim.slice(0, -1) : comTrim;
      conclusiones.push(`${name}: ${cleanCom}.`);
    }
  }

  // Conclusión de resolución sobre maquinados (condicional a presencia de operaciones mecánicas)
  if (maquinados.length > 0) {
    conclusiones.push(
      "Ejecutar los maquinados y trabajos mecánicos indicados para restablecer las tolerancias operativas del cilindro.",
    );
  }

  // Conclusión de resolución sobre sellos y elementos de desgaste (condicional a su presencia en evaluación)
  const hasSealOrWearIssue = componentes.some((c) => {
    const text =
      `${c.tipo} ${c.posicion || ""} ${c.comentario || ""} ${c.recomendacion || ""}`.toLowerCase();
    return /sello|o-ring|empaquetadura|desgaste|buje|bocina|guía|reemplazar kit|cambiar kit/i.test(
      text,
    );
  });

  if (hasSealOrWearIssue) {
    conclusiones.push(
      "Reemplazar la totalidad de los elementos sellantes y piezas de desgaste para asegurar la estanqueidad hidráulica.",
    );
  }

  return { maquinados, conclusiones };
}

const SYSTEM_PROMPT = `Eres un especialista pericial en evaluación de cilindros hidráulicos industriales (HPI Manufacturing).
Tu labor es procesar las observaciones y recomendaciones de los componentes evaluados y estructurar el cierre del informe en dos apartados exactos:

1. "maquinados": Lista para la sección "8. Maquinados y recuperaciones".
   - CLASIFICA y SELECCIONA de las recomendaciones de los componentes únicamente aquellas que corresponden a operaciones y trabajos mecánicos de taller (torno, fresado, mandrilado, rectificado, cromado duro, bruñido de camisa, barrenado, relleno con soldadura, embocinado, fabricación de bujes, vástago, pistón, tapas, etc.).
   - EXCLUYE repuestos comerciales y cambios de sellos o ferretería (ej. cambiar kit de sellos, cambiar pernos, tornillos, arandelas).
   - REGLA CRÍTICA DE COBERTURA TOTAL: DEBES EVALUAR TODAS Y CADA UNA de las recomendaciones de TODOS los componentes recibidos. NO OMITAS ninguna recomendación mecánica de taller. Si hay 2, 3 o más componentes con trabajos mecánicos (ej. camisa, cáncamo, tomas, etc.), debes incluir TODAS las recomendaciones mecánicas en la lista.
   - REGLA CRÍTICA OBLIGATORIA (TAL CUAL): NO REESCRIBAS ni reformules las recomendaciones seleccionadas. Colócalas TAL CUAL (texto literal exacto / verbatim) como fueron redactadas por el evaluador en el campo de recomendación.

2. "conclusiones": Lista para la sección "9. Conclusiones técnicas" (Estándar ASD-STE100 adaptado):
   - Conclusiones iniciales de diagnóstico: Breves y directas (máximo 10 a 15 palabras por punto) describiendo el estado físico observado de cada componente evaluado.
   - REGLA CRÍTICA DE NO ESPECULACIÓN: NO ASUMAS NI INVENTES causas no comprobadas para justificar o sustentar los daños. Está estrictamente prohibido suponer o adivinar causas hipotéticas (tales como "contaminación de fluido", "falta de mantenimiento", "sobrepresión", "fatiga de material", "mal uso del operador"), a menos que el evaluador lo haya escrito explícitamente en su observación.
   - Limítate exclusivamente a los hechos físicos observados.
   - CONCLUSIONES DE RESOLUCIÓN TÉCNICA (OBLIGATORIAS AL FINAL SEGÚN CORRESPONDA):
     * Si existen trabajos mecánicos o maquinados requeridos (sección 8), incluye al final esta resolución: "Ejecutar los maquinados y trabajos mecánicos indicados para restablecer las tolerancias operativas del cilindro."
     * Si existen sellos o elementos de desgaste inspeccionados o a reemplazar, incluye al final esta resolución: "Reemplazar la totalidad de los elementos sellantes y piezas de desgaste para asegurar la estanqueidad hidráulica."
   - PROHIBIDAS muletillas y frases de relleno como: "proceder a", "se recomienda", "se sugiere", "es necesario", "del mismo", "de la misma", "a fin de".
   - Oraciones en voz activa y afirmativa.

Responde ÚNICAMENTE con un objeto JSON válido con este formato:
{
  "maquinados": [
    "texto literal exacto de la recomendación de maquinado..."
  ],
  "conclusiones": [
    "conclusión técnica muy corta y factual sin suposiciones..."
  ]
}`;

export function registerConclusionGeneration(app: FastifyInstance) {
  app.post(
    "/api/local/generate-conclusions",
    async (
      req: FastifyRequest<{
        Body: {
          componentes: ComponentInput[];
        };
      }>,
      reply: FastifyReply,
    ) => {
      const apiKey = process.env.GEMINI_API_KEY?.trim();
      const componentes = req.body?.componentes || [];

      if (!componentes.length) {
        return reply
          .status(400)
          .send({ error: "No se enviaron componentes para procesar" });
      }

      if (!apiKey) {
        const { maquinados, conclusiones } = heuristicExtraction(componentes);
        return reply.send({
          configured: false,
          model: "heuristic-rules",
          maquinados,
          conclusiones,
        });
      }

      const modelName = process.env.GEMINI_MODEL || "gemini-3.8-flash";

      try {
        const ai = new GoogleGenAI({ apiKey });

        const promptData = componentes.map((c) => ({
          pieza: [c.tipo, c.posicion].filter(Boolean).join(" · "),
          observacion: c.comentario || "Sin observación específica",
          recomendacion: c.recomendacion || "Sin recomendación",
        }));

        const response = await ai.models.generateContent({
          model: modelName,
          contents: [
            {
              role: "user",
              parts: [
                {
                  text: `${SYSTEM_PROMPT}\n\nDatos de los componentes evaluados:\n${JSON.stringify(promptData, null, 2)}`,
                },
              ],
            },
          ],
          config: {
            temperature: 0.1,
            responseMimeType: "application/json",
            thinkingConfig: {
              thinkingBudget: 0, // Desactiva el tiempo de pensamiento previo
            },
          },
        });

        const rawText = response.text || "";
        let parsed: { maquinados?: string[]; conclusiones?: string[] } = {};

        try {
          const cleaned = rawText.replace(/```json\n?|```/g, "").trim();
          parsed = JSON.parse(cleaned);
        } catch (parseErr) {
          console.warn(
            "[generate-conclusions] Error al parsear JSON de Gemini, aplicando fallback heurístico:",
            rawText,
          );
          const fallback = heuristicExtraction(componentes);
          return reply.send({
            configured: true,
            model: modelName,
            maquinados: fallback.maquinados,
            conclusiones: fallback.conclusiones,
          });
        }

        const originalRecos: string[] = [];
        for (const c of componentes) {
          const r = c.recomendacion?.trim();
          if (r) {
            const parts = r
              .split(/[\r\n;]+|(?<=\.)\s+/)
              .map((s) => s.trim())
              .filter(Boolean);
            for (const p of parts) {
              if (p && !originalRecos.includes(p)) originalRecos.push(p);
            }
          }
        }

        const rawMaquinados: string[] = Array.isArray(parsed.maquinados)
          ? parsed.maquinados.map((s) => String(s).trim()).filter(Boolean)
          : [];

        const finalMaquinados: string[] = [];
        for (const m of rawMaquinados) {
          const exactMatch = originalRecos.find(
            (orig) =>
              orig.toLowerCase() === m.toLowerCase() ||
              orig.toLowerCase().includes(m.toLowerCase()) ||
              m.toLowerCase().includes(orig.toLowerCase()),
          );
          const chosen = exactMatch || m;
          if (!finalMaquinados.includes(chosen)) {
            finalMaquinados.push(chosen);
          }
        }

        // Red de seguridad determinista: garantizar que ninguna recomendación mecánica
        // escrita por el evaluador se pierda por omisión o truncamiento estocástico del LLM
        for (const reco of originalRecos) {
          if (MACHINING_PATTERN.test(reco) && !REPLACEMENT_ONLY_PATTERN.test(reco)) {
            if (!finalMaquinados.some((m) => m.toLowerCase() === reco.toLowerCase())) {
              finalMaquinados.push(reco);
            }
          }
        }

        const finalConclusiones: string[] = Array.isArray(parsed.conclusiones)
          ? parsed.conclusiones.map((s) => String(s).trim()).filter(Boolean)
          : [];

        // Conclusión de resolución sobre maquinados (condicional a presencia de operaciones mecánicas)
        if (finalMaquinados.length > 0) {
          const alreadyHasMachiningResolution = finalConclusiones.some((c) =>
            /maquinados|trabajos mecánicos|tolerancias operativas|recuperable/i.test(
              c,
            ),
          );
          if (!alreadyHasMachiningResolution) {
            finalConclusiones.push(
              "Ejecutar los maquinados y trabajos mecánicos indicados para restablecer las tolerancias operativas del cilindro.",
            );
          }
        }

        // Conclusión de resolución sobre sellos y elementos de desgaste (condicional a su presencia en evaluación)
        const hasSealOrWearIssue = componentes.some((c) => {
          const text =
            `${c.tipo} ${c.posicion || ""} ${c.comentario || ""} ${c.recomendacion || ""}`.toLowerCase();
          return /sello|o-ring|empaquetadura|desgaste|buje|bocina|guía|reemplazar kit|cambiar kit/i.test(
            text,
          );
        });

        if (hasSealOrWearIssue) {
          const alreadyHasSealResolution = finalConclusiones.some((c) =>
            /elementos sellantes|piezas de desgaste|estanqueidad|estanquidad/i.test(
              c,
            ),
          );
          if (!alreadyHasSealResolution) {
            finalConclusiones.push(
              "Reemplazar la totalidad de los elementos sellantes y piezas de desgaste para asegurar la estanqueidad hidráulica.",
            );
          }
        }

        return reply.send({
          configured: true,
          model: modelName,
          maquinados: finalMaquinados,
          conclusiones: finalConclusiones,
        });
      } catch (err: any) {
        console.error(
          "[generate-conclusions] Error llamando a Gemini API:",
          err,
        );
        const fallback = heuristicExtraction(componentes);
        return reply.send({
          configured: false,
          model: "fallback-error",
          error: err?.message || "Error en Gemini API",
          maquinados: fallback.maquinados,
          conclusiones: fallback.conclusiones,
        });
      }
    },
  );
}
