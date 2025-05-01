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



  // file import excel

    fastify.post<{
        Body: {
        records: Array<{
            township: string;
            aidType: string;
            quantity: number;
            date: string;
        }>
        }
    }>('/api/distributions/import', async (request, reply) => {
        const { records } = request.body;
    
        try {
        const created = await prisma.distribution.createMany({
            data: records.map(r => ({
            township: r.township,
            aidType: r.aidType,
            quantity: r.quantity,
            date: new Date(r.date)
            })),
            skipDuplicates: true // optional: skip if the same record already exists
        });
    
        reply.code(201).send({ message: 'Data imported successfully', count: created.count });
        } catch (error) {
        fastify.log.error(error);
        reply.status(500).send({ error: 'Failed to import data' });
        }
    });
  



}

export default distributionsRoutes;
