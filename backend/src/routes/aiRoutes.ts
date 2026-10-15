import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { aiService } from '../services/aiService.js';

interface SuggestBody {
  componente: string;
  textoHallazgos: string;
  posicion?: string;
}

export async function aiRoutes(fastify: FastifyInstance) {
  fastify.post('/api/ai/suggest-recommendations', async (req: FastifyRequest<{ Body: SuggestBody }>, reply: FastifyReply) => {
    try {
      const { componente, textoHallazgos, posicion } = req.body || {};

      if (!componente) {
        return reply.status(400).send({
          error: 'Bad Request',
          message: 'El nombre del componente es obligatorio.'
        });
      }

      const result = await aiService.suggestRecommendations(componente, textoHallazgos || '', posicion);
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
