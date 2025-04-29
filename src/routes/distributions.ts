import type { FastifyInstance, FastifyPluginOptions } from 'fastify';

// Define a TypeScript interface for a distribution record
interface Distribution {
  id: number;
  township: string;
  aidType: string;
  quantity: number;
  date: string;
}

const distributions: Distribution[] = [
  { id: 1, township: 'Yangon', aidType: 'Food', quantity: 100, date: '2025-04-28' }
];

async function distributionsRoutes(fastify: FastifyInstance, options: FastifyPluginOptions): Promise<void> {

        fastify.get('/api/distributions', async (request, reply) => {
            return distributions;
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

            const createdRecord: Distribution = {
                id: Date.now(),
                township,
                aidType,
                quantity,
                date
            };

            distributions.push(createdRecord);

            reply.code(201).send(createdRecord);
            
        });

}

export default distributionsRoutes;
