import type { FastifyInstance, FastifyPluginOptions, FastifyReply, FastifyRequest } from 'fastify';
import { PrismaClient, type Distribution } from '@prisma/client';

const prisma = new PrismaClient();



interface DistributionQuery {
    search?: string;               
    sortBy?: keyof Distribution;   
    order?: 'asc' | 'desc';
    page?: string;
    limit?: string;
    [key: string]: any;
}
  
  
async function distributionsRoutes(fastify: FastifyInstance, options: FastifyPluginOptions): Promise<void> 
{
         

      fastify.get('/api/distributions', async (request: FastifyRequest<{ Querystring: DistributionQuery }>, reply: FastifyReply) => {
          try {
            const {
              search,
              sortBy = 'date', 
              order = 'desc',
              page = '1',
              limit = '10',
              ...filters
            } = request.query;
      
            const pageNumber = parseInt(page, 10);
            const limitNumber = parseInt(limit, 10);

            const skip = (pageNumber - 1) * limitNumber;
      
            const where: any = {

              ...(search && {
                OR: [
                  {
                    township: {
                      contains: search,
                      mode: 'insensitive',
                    },
                  },
                  {
                    aidType: {
                      contains: search,
                      mode: 'insensitive',
                    },
                  },
                ],
                
              }),
            
              ...Object.entries(filters).reduce((acc: Record<string, any>, [key, value]) => {
                if (['sortBy', 'order', 'page', 'limit', 'search'].includes(key)) return acc;
                acc[key] = value;
                return acc;
              }, {} as Record<string, any>),
            };
            
      
            const [data, total] = await Promise.all([
              prisma.distribution.findMany({
                where,
                orderBy: {
                  [sortBy]: order,
                },
                skip,
                take: limitNumber,
              }),
              prisma.distribution.count({ where }),
            ]);
      
            reply.send({
              data,
              pagination: {
                total,
                page: pageNumber,
                limit: limitNumber,
                pages: Math.ceil(total / limitNumber),
              },
            });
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
              skipDuplicates: true 
          });

          reply.code(201).send({ message: 'Data imported successfully', count: created.count });
          } catch (error) {
          fastify.log.error(error);
          reply.status(500).send({ error: 'Failed to import data' });
          }
      });


}

export default distributionsRoutes;
