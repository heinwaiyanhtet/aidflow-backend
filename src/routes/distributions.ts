import type { FastifyInstance, FastifyPluginOptions } from 'fastify';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function distributionsRoutes(fastify: FastifyInstance, options: FastifyPluginOptions): Promise<void> {
  
  fastify.get('/api/distributions', async (request, reply) => {
    try {
      const data = await prisma.distribution.findMany();
      reply.send(data);
    } catch (error) {
      fastify.log.error(error);
      reply.status(500).send({ error: 'Failed to fetch distributions' });
    }
  });

  fastify.post<{
    Body: {
      township: string;
      aidType: string;
      quantity: number;
      date: string;
    }
  }>('/api/distributions', async (request, reply) => {
    const { township, aidType, quantity, date } = request.body;

    try {
      const newRecord = await prisma.distribution.create({
        data: {
          township,
          aidType,
          quantity,
          date: new Date(date)
        },
      });

      reply.code(201).send(newRecord);
    } catch (error) {
      fastify.log.error(error);
      reply.status(500).send({ error: 'Failed to create distribution record' });
    }
  });

}

export default distributionsRoutes;
