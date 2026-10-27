import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { aiService } from '../services/aiService.js';
import { config } from '../config/env.js';

interface SuggestBody {
  componente: string;
  textoHallazgos: string;
  posicion?: string;
  contextoCilindro?: {
    descripcion?: string;
    tipoCilindro?: string;
    numeroEtapas?: number;
    aplicacion?: string;
    marca?: string;
    modelo?: string;
    serie?: string;
    parte?: string;
    horas?: string | number;
    maquinaDescripcion?: string;
    maquinaMarca?: string;
    maquinaModelo?: string;
    maquinaSerie?: string;
    horometro?: string | number;
  };
}

interface ClassifyPhotosBody {
  photos: Array<{
    id: string;
    nombre: string;
    dataUrl: string;
  }>;
  componentes?: Array<{
    id: string;
    tipo: string;
    comentario?: string;
  }>;
  contextoCilindro?: any;
}

export async function aiRoutes(fastify: FastifyInstance) {
  fastify.addHook('onRequest', async (_req, reply) => {
    if (!config.geminiEnabled) return reply.code(503).send({code:'AI_DISABLED',error:'Gemini desactivado. Usar edición manual.'});
  });
  fastify.post('/api/ai/suggest-recommendations', async (req: FastifyRequest<{ Body: SuggestBody }>, reply: FastifyReply) => {
    try {
      const { componente, textoHallazgos, posicion, contextoCilindro } = req.body || {};

      if (!componente) {
        return reply.status(400).send({
          error: 'Bad Request',
          message: 'El nombre del componente es obligatorio.'
        });
      }

      const result = await aiService.suggestRecommendations(
        componente, 
        textoHallazgos || '', 
        posicion,
        contextoCilindro
      );
      return reply.status(200).send(result);
    } catch (err: any) {
      req.log.error(err);
      return reply.status(500).send({
        error: 'Internal Server Error',
        message: err?.message || 'Error procesando la inferencia de IA.'
      });
    }
  });

  fastify.post('/api/ai/classify-photos', async (req: FastifyRequest<{ Body: ClassifyPhotosBody }>, reply: FastifyReply) => {
    try {
      const { photos, componentes, contextoCilindro } = req.body || {};

      if (!photos || !Array.isArray(photos) || photos.length === 0) {
        return reply.status(400).send({
          error: 'Bad Request',
          message: 'Se requiere un arreglo de fotos con id, nombre y dataUrl.'
        });
      }

      const result = await aiService.classifyPhotos(photos, componentes, contextoCilindro);
      return reply.status(200).send(result);
    } catch (err: any) {
      req.log.error(err);
      return reply.status(500).send({
        error: 'Internal Server Error',
        message: err?.message || 'Error procesando la clasificación multimodal de fotos.'
      });
    }
  });
}

