import type { FastifyInstance, FastifyPluginOptions, FastifyReply, FastifyRequest } from 'fastify';
import { PrismaClient, type Distribution } from '@prisma/client';
import Ajv, { type AnySchema } from 'ajv';
import addFormats from 'ajv-formats';

const prisma = new PrismaClient();

// JSON bodies must keep their declared types; query strings still use Fastify's numeric coercion.
const bodyValidator = new Ajv({ coerceTypes: false });
addFormats(bodyValidator);
const validDate = bodyValidator.compile({ type: 'string', format: 'date' });
const validTimestamp = bodyValidator.compile({ type: 'string', format: 'iso-date-time' });
bodyValidator.addFormat('distribution-date', (value: string) => {
    // ISO timestamps can omit seconds or timezone; preserve Date's existing interpretation.
    const normalized = value.replace(/(T\d{2}:\d{2})(?=Z|[+-]\d{2}(?::?\d{2})?$|$)/i, '$1:00');
    return Number.isFinite(Date.parse(value)) && (validDate(value) || validTimestamp(normalized));
});
const compileBody = ({ schema }: { schema: unknown }) => bodyValidator.compile(schema as AnySchema);

const distributionBodySchema = {
    type: 'object',
    required: ['township', 'aidType', 'quantity', 'date'],
    properties: {
        township: { type: 'string', minLength: 1, pattern: '\\S' },
        aidType: { type: 'string', minLength: 1, pattern: '\\S' },
        quantity: { type: 'integer', minimum: 1, maximum: 2_147_483_647 },
        date: { type: 'string', format: 'distribution-date' },
    },
};

const distributionQuerySchema = {
    type: 'object',
    additionalProperties: false,
    properties: {
        search: { type: 'string' },
        sortBy: { type: 'string', enum: ['id', 'date', 'township', 'aidType', 'quantity'] },
        order: { type: 'string', enum: ['asc', 'desc'] },
        page: { type: 'integer', minimum: 1, maximum: 2_147_483_647 },
        limit: { type: 'integer', minimum: 1, maximum: 2_147_483_647 },
        id: { type: 'integer', minimum: 1, maximum: 2_147_483_647 },
        township: { type: 'string' },
        aidType: { type: 'string' },
        quantity: { type: 'integer', minimum: 1, maximum: 2_147_483_647 },
        date: { type: 'string', format: 'date-time' },
    },
};

interface DistributionQuery {
    search?: string;               
    sortBy?: keyof Distribution;   
    order?: 'asc' | 'desc';
    page?: number;
    limit?: number;
    [key: string]: any;
}
  
  
async function distributionsRoutes(fastify: FastifyInstance, options: FastifyPluginOptions): Promise<void> 
{
         

      fastify.get('/api/distributions', { schema: { querystring: distributionQuerySchema } }, async (request: FastifyRequest<{ Querystring: DistributionQuery }>, reply: FastifyReply) => {
          try {
            const {
              search,
              sortBy = 'date', 
              order = 'desc',
              page = 1,
              limit = 10,
              ...filters
            } = request.query;
      
            const pageNumber = page;
            const limitNumber = limit;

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
      }>('/api/distributions', { schema: { body: distributionBodySchema }, validatorCompiler: compileBody }, async (request, reply) => {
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
      }>('/api/distributions/import', {
          validatorCompiler: compileBody,
          schema: {
              body: {
                  type: 'object',
                  required: ['records'],
                  properties: {
                      records: { type: 'array', items: distributionBodySchema },
                  },
              },
          },
      }, async (request, reply) => {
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
