// server.js
import Fastify from 'fastify';
import cors from '@fastify/cors';

import distributionsRoutes from './src/routes/distributions'; 

const fastify = Fastify({ logger: true });

await fastify.register(cors, { 
  origin: '*'
});

// // Register Routes

await fastify.register(distributionsRoutes);

// Start Server
const start = async () => {
    try {
      await fastify.listen({ port: 3001, host: '0.0.0.0' });
      console.log('🚀 Server running at http://localhost:3001');
    } catch (err) {
      fastify.log.error(err);
      process.exit(1);
    }
};

start();
