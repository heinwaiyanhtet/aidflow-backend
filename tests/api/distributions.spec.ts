import { expect, test } from '@playwright/test';
import { PrismaClient } from '@prisma/client';
import { getTestEnvironment } from '../../scripts/test-env.mjs';

// The same localhost/_test guard runs before any destructive test cleanup.
const { databaseURL } = getTestEnvironment();
const prisma = new PrismaClient({ datasources: { db: { url: databaseURL } } });
const endpoint = '/api/distributions';
const validRecord = {
  township: 'Hlaing',
  aidType: 'Food',
  quantity: 25,
  date: '2026-01-15',
};
const seedRecords = [
  { township: 'Hlaing', aidType: 'Food', quantity: 10, date: new Date('2026-01-01T00:00:00.000Z') },
  { township: 'Hlaing', aidType: 'Water', quantity: 20, date: new Date('2026-01-02T00:00:00.000Z') },
  { township: 'Hlaing Thar Yar', aidType: 'Food', quantity: 30, date: new Date('2026-01-03T00:00:00.000Z') },
  { township: 'Pyay', aidType: 'Medicine', quantity: 40, date: new Date('2026-01-04T00:00:00.000Z') },
  { township: 'Mandalay', aidType: 'Water', quantity: 50, date: new Date('2026-01-05T00:00:00.000Z') },
];

test.beforeEach(async () => {
  await prisma.distribution.deleteMany();
});
test.afterEach(async () => {
  await prisma.distribution.deleteMany();
});
test.afterAll(async () => {
  await prisma.$disconnect();
});

test('health endpoint responds from the real API', async ({ request }) => {
  const response = await request.get('/');
  expect(response.status()).toBe(200);
  expect(await response.json()).toEqual({ message: 'API is running' });
});

test('creates a distribution that persists in PostgreSQL and can be fetched', async ({ request }) => {
  const created = await request.post(endpoint, { data: validRecord });
  expect(created.status()).toBe(201);
  const record = await created.json();
  expect(record).toMatchObject({ township: 'Hlaing', aidType: 'Food', quantity: 25, date: '2026-01-15T00:00:00.000Z' });
  expect(record.id).toEqual(expect.any(Number));

  const stored = await prisma.distribution.findUniqueOrThrow({ where: { id: record.id } });
  expect(stored.quantity).toBe(25);
  expect(stored.date.toISOString()).toBe('2026-01-15T00:00:00.000Z');
  const response = await request.get(endpoint, { params: { id: record.id } });
  expect(response.status()).toBe(200);
  expect((await response.json()).data).toEqual([record]);
});

test('accepts an ISO timestamp and preserves its instant', async ({ request }) => {
  const response = await request.post(endpoint, { data: { ...validRecord, date: '2026-01-15T10:30:00+06:30' } });
  expect(response.status()).toBe(201);
  expect((await response.json()).date).toBe('2026-01-15T04:00:00.000Z');
});

test('accepts an ISO timestamp with minute precision', async ({ request }) => {
  const response = await request.post(endpoint, { data: { ...validRecord, date: '2026-01-15T10:30+06:30' } });
  expect(response.status()).toBe(201);
  expect((await response.json()).date).toBe('2026-01-15T04:00:00.000Z');
});

test('accepts an ISO timestamp without a timezone as before', async ({ request }) => {
  const response = await request.post(endpoint, { data: { ...validRecord, date: '2026-01-15T10:30:00' } });
  expect(response.status()).toBe(201);
  expect(await prisma.distribution.count()).toBe(1);
});

for (const { search, quantities } of [
  { search: 'hLaInG', quantities: [10, 20, 30] },
  { search: 'wAtEr', quantities: [20, 50] },
  { search: 'no-match', quantities: [] },
]) {
  test(`searches township and aid type case-insensitively: ${search}`, async ({ request }) => {
    await prisma.distribution.createMany({ data: seedRecords });
    const response = await request.get(endpoint, { params: { search, sortBy: 'quantity', order: 'asc' } });
    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body.data.map((record: { quantity: number }) => record.quantity)).toEqual(quantities);
    expect(body.pagination.total).toBe(quantities.length);
  });
}

test('combines exact township and aid type filters instead of partial matching', async ({ request }) => {
  await prisma.distribution.createMany({ data: seedRecords });
  const response = await request.get(endpoint, { params: { township: 'Hlaing', aidType: 'Food' } });
  expect(response.status()).toBe(200);
  const body = await response.json();
  expect(body.data.map((record: { quantity: number }) => record.quantity)).toEqual([10]);
  expect(body.pagination.total).toBe(1);
});

test('combines search with exact filters', async ({ request }) => {
  await prisma.distribution.createMany({ data: seedRecords });
  const response = await request.get(endpoint, { params: { search: 'hLaInG', aidType: 'Water' } });
  expect(response.status()).toBe(200);
  expect((await response.json()).data.map((record: { quantity: number }) => record.quantity)).toEqual([20]);
});

test('filters by an integer quantity', async ({ request }) => {
  await prisma.distribution.createMany({ data: seedRecords });
  const response = await request.get(endpoint, { params: { quantity: 30 } });
  expect(response.status()).toBe(200);
  expect((await response.json()).data.map((record: { township: string }) => record.township)).toEqual(['Hlaing Thar Yar']);
});

for (const { sortBy, order, quantities } of [
  { sortBy: 'quantity', order: 'asc', quantities: [10, 20, 30, 40, 50] },
  { sortBy: 'quantity', order: 'desc', quantities: [50, 40, 30, 20, 10] },
  { sortBy: 'date', order: 'asc', quantities: [10, 20, 30, 40, 50] },
  { sortBy: 'date', order: 'desc', quantities: [50, 40, 30, 20, 10] },
]) {
  test(`sorts ${sortBy} ${order}`, async ({ request }) => {
    await prisma.distribution.createMany({ data: seedRecords });
    const response = await request.get(endpoint, { params: { sortBy, order } });
    expect(response.status()).toBe(200);
    expect((await response.json()).data.map((record: { quantity: number }) => record.quantity)).toEqual(quantities);
  });
}

test('defaults to newest date first with the documented pagination metadata', async ({ request }) => {
  await prisma.distribution.createMany({ data: seedRecords });
  const response = await request.get(endpoint);
  expect(response.status()).toBe(200);
  const body = await response.json();
  expect(body.data.map((record: { quantity: number }) => record.quantity)).toEqual([50, 40, 30, 20, 10]);
  expect(body.pagination).toEqual({ total: 5, page: 1, limit: 10, pages: 1 });
});

test('paginates with accurate totals and no overlapping rows', async ({ request }) => {
  await prisma.distribution.createMany({ data: seedRecords });
  const pages = [];
  for (const page of [1, 2, 3, 4]) {
    const response = await request.get(endpoint, { params: { sortBy: 'quantity', order: 'asc', limit: 2, page } });
    expect(response.status()).toBe(200);
    pages.push(await response.json());
  }
  expect(pages.map(body => body.data.map((record: { quantity: number }) => record.quantity))).toEqual([[10, 20], [30, 40], [50], []]);
  expect(pages.map(body => body.pagination)).toEqual([
    { total: 5, page: 1, limit: 2, pages: 3 },
    { total: 5, page: 2, limit: 2, pages: 3 },
    { total: 5, page: 3, limit: 2, pages: 3 },
    { total: 5, page: 4, limit: 2, pages: 3 },
  ]);
  const ids = pages.flatMap(body => body.data.map((record: { id: number }) => record.id));
  expect(new Set(ids).size).toBe(5);
});

test('returns consistent empty pagination', async ({ request }) => {
  const response = await request.get(endpoint);
  expect(response.status()).toBe(200);
  expect(await response.json()).toEqual({ data: [], pagination: { total: 0, page: 1, limit: 10, pages: 0 } });
});

test('bulk import persists every record and reports the count', async ({ request }) => {
  const response = await request.post(`${endpoint}/import`, {
    data: { records: [validRecord, { township: 'Pyay', aidType: 'Water', quantity: 12, date: '2026-02-01' }] },
  });
  expect(response.status()).toBe(201);
  expect((await response.json()).count).toBe(2);
  expect(await prisma.distribution.count()).toBe(2);
  const stored = await prisma.distribution.findMany({ orderBy: { quantity: 'asc' } });
  expect(stored.map(record => [record.township, record.aidType, record.quantity])).toEqual([
    ['Pyay', 'Water', 12], ['Hlaing', 'Food', 25],
  ]);
});

for (const quantity of [-1, 0, 1.5, 'many', null, 2_147_483_648]) {
  test(`rejects invalid quantity ${JSON.stringify(quantity)} without persisting`, async ({ request }) => {
    const response = await request.post(endpoint, { data: { ...validRecord, quantity } });
    expect(response.status()).toBe(400);
    expect(await prisma.distribution.count()).toBe(0);
  });
}

for (const date of ['not-a-date', '2026-02-30', '2026-13-01', '']) {
  test(`rejects invalid date ${JSON.stringify(date)} without persisting`, async ({ request }) => {
    const response = await request.post(endpoint, { data: { ...validRecord, date } });
    expect(response.status()).toBe(400);
    expect(await prisma.distribution.count()).toBe(0);
  });
}

for (const { field, value } of [
  { field: 'quantity', value: true },
  { field: 'quantity', value: [2] },
  { field: 'quantity', value: '2' },
  { field: 'township', value: true },
  { field: 'township', value: ['Hlaing'] },
  { field: 'aidType', value: 2 },
  { field: 'date', value: ['2026-01-15'] },
]) {
  test(`rejects a coerced body type for ${field}: ${JSON.stringify(value)}`, async ({ request }) => {
    expect((await request.post(endpoint, { data: { ...validRecord, [field]: value } })).status()).toBe(400);
    expect(await prisma.distribution.count()).toBe(0);
  });
}

for (const field of ['township', 'aidType', 'quantity', 'date']) {
  test(`rejects a missing ${field}`, async ({ request }) => {
    const body: Record<string, unknown> = { ...validRecord };
    delete body[field];
    expect((await request.post(endpoint, { data: body })).status()).toBe(400);
    expect(await prisma.distribution.count()).toBe(0);
  });
}

for (const field of ['township', 'aidType']) {
  for (const value of ['', '   ']) {
    test(`rejects blank ${field} ${JSON.stringify(value)}`, async ({ request }) => {
      expect((await request.post(endpoint, { data: { ...validRecord, [field]: value } })).status()).toBe(400);
      expect(await prisma.distribution.count()).toBe(0);
    });
  }
}

const invalidQueries: Array<Record<string, string>> = [
  { page: '0' }, { page: '-1' }, { page: '1.5' }, { page: '1oops' },
  { limit: '0' }, { limit: '-1' }, { limit: '1.5' }, { limit: 'many' },
  { sortBy: 'notAField' }, { order: 'sideways' },
];
for (const params of invalidQueries) {
  test(`rejects invalid query ${JSON.stringify(params)}`, async ({ request }) => {
    expect((await request.get(endpoint, { params })).status()).toBe(400);
  });
}

test('rejects malformed JSON', async ({ request }) => {
  const response = await request.post(endpoint, { data: Buffer.from('{'), headers: { 'Content-Type': 'application/json' } });
  expect(response.status()).toBe(400);
  expect(await prisma.distribution.count()).toBe(0);
});

test('rejects a bulk import missing records', async ({ request }) => {
  expect((await request.post(`${endpoint}/import`, { data: {} })).status()).toBe(400);
  expect(await prisma.distribution.count()).toBe(0);
});

test('rejects a malformed bulk records value', async ({ request }) => {
  expect((await request.post(`${endpoint}/import`, { data: { records: 'invalid' } })).status()).toBe(400);
  expect(await prisma.distribution.count()).toBe(0);
});

test('rejects an invalid bulk record without partially importing the valid record', async ({ request }) => {
  const response = await request.post(`${endpoint}/import`, { data: { records: [validRecord, { ...validRecord, quantity: -1 }] } });
  expect(response.status()).toBe(400);
  expect(await prisma.distribution.count()).toBe(0);
});

test('rejects coerced JSON types in bulk records without importing any rows', async ({ request }) => {
  const response = await request.post(`${endpoint}/import`, { data: { records: [validRecord, { ...validRecord, quantity: true }] } });
  expect(response.status()).toBe(400);
  expect(await prisma.distribution.count()).toBe(0);
});
