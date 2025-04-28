


// server.js
const fastify = require('fastify')({ logger: true });

// Declare a route
fastify.get('/', async () => {
  return { message: 'Hello from Fastify API!' };
});

// Run the server!
const start = async () => {
  try {
    await fastify.listen({ port: 3000 });
    console.log('Server is running on http://localhost:3000');
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};

start();
