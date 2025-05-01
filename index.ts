import Fastify from 'fastify';
import cors from '@fastify/cors';
import distributionsRoutes from './src/routes/distributions.ts';

const fastify = Fastify({ logger: true });

await fastify.register(cors, { origin: '*' });

// Register routes
await fastify.register(distributionsRoutes);

fastify.get('/', async (request, reply) => {
  return { message: 'API is running' };
});

const start = async () => {
  try {
    await fastify.listen({ port: 3000, host: '0.0.0.0' });
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};

start();
