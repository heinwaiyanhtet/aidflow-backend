// // server.js
// import Fastify from 'fastify';
// import cors from '@fastify/cors';

// import distributionsRoutes from './src/routes/distributions'; 

// const fastify = Fastify({ logger: true });

// await fastify.register(cors, { 
//   origin: '*'
// });


// await fastify.register(distributionsRoutes);

// // Start Server
// const start = async () => {
//     try {
//       await fastify.listen({ port: 3001, host: '0.0.0.0' });
//       console.log('🚀 Server running at http://localhost:3001');
//     } catch (err) {
//       fastify.log.error(err);
//       process.exit(1);
//     }
// };

// start();



import Fastify from 'fastify';
import cors from '@fastify/cors';
import { PrismaClient } from '@prisma/client';

const fastify = Fastify({ logger: true });
const prisma = new PrismaClient();

await fastify.register(cors, { origin: '*' });

fastify.get('/distributions', async (request, reply) => {
  const data = await prisma.distribution.findMany();
  reply.send(data);
});


fastify.post('/distributions', async (request, reply) => {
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

// Start Server
const start = async () => {
  try {
    await fastify.listen({ port: 3001, host: '0.0.0.0' });
    console.log('Server running at http://localhost:3001');
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};
start();
