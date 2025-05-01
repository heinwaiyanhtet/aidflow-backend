import Fastify from 'fastify';
import cors from '@fastify/cors';
import { PrismaClient } from '@prisma/client';

const fastify = Fastify({ logger: true });

await fastify.register(cors, { 
  origin: '*'
});


const prisma = new PrismaClient();

    fastify.get('/', async (request, reply) => {
      return { message: 'API is running' };
    });


    fastify.get('/api/distributions', async (request, reply) => {
      const data = await prisma.distribution.findMany();
      reply.send(data);
    });


    fastify.post('/api/distributions', async (request, reply) => {
      const { date, township, aidType, quantity } = request.body as {
        date: string;
        township: string;
        aidType: string;
        quantity: number;
      };

      try {
        const newRecord = await prisma.distribution.create({
          data: {
            date: new Date(date),
            township,
            aidType,
            quantity,
          },
        });
        reply.send(newRecord);
      } catch (error) {
        fastify.log.error(error);
        reply.status(500).send({ error: 'Failed to add distribution record' });
      }


});



const start = async () => {
  try 
  {
      await fastify.listen({ port: 3000, host: '0.0.0.0' });
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};
start();
