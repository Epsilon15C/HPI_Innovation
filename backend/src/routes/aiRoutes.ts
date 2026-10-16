import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { aiService } from '../services/aiService.js';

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

export async function aiRoutes(fastify: FastifyInstance) {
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
}
