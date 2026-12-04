# API tests

Playwright exercises the real Fastify API and PostgreSQL. These API tests use HTTP requests and do not require a browser download.

## Local setup

Use the project's supported Node version (`>=23.11.0`), install dependencies, and generate Prisma's client:

```bash
npm ci
npx prisma generate
```

Start a local PostgreSQL instance and create a dedicated database, such as `impact_tracker_api_test`. For the local PostgreSQL instance on port `55432`:

```bash
createdb -h 127.0.0.1 -p 55432 -U postgres -W impact_tracker_api_test
cp .env.test.example .env.test.local
```

Set `TEST_DATABASE_URL` in `.env.test.local` to the local test database and its credentials. This file is ignored by Git. The default API port is `3101`; change `TEST_API_PORT` if needed.

```bash
npm test
npm run test:api
npm run test:report
npm run build
```

`npm test` and `npm run test:api` run the same complete API suite. The HTML report is written to `playwright-report/`; failed tests keep traces in `test-results/`. Both directories are ignored. Open a failed trace with `npx playwright show-trace <path-to-trace.zip>`.

## Isolation and cleanup

The launcher and test fixtures validate that the database URL uses PostgreSQL on `localhost`, `127.0.0.1`, or `::1`, and that the database name ends in `_test`. Database names use letters, numbers, underscores, and hyphens. Host query overrides are refused because Prisma gives them precedence over the URL hostname. They never fall back to development `DATABASE_URL`. Environment variables override `.env.test.local`.

The launcher refuses an occupied API port and runs `prisma db push --skip-generate` against the validated test database before launching the API. It does not create the database or reset/drop it. Playwright starts its own API process with `reuseExistingServer: false` and stops it after the run.

The distribution tests delete **all Distribution rows in their dedicated test database** before and after each test. Use a disposable database and run one suite at a time against that database. Frontend tests should use a separate database such as `impact_tracker_ui_test` and API port `3102`.

## Reusing the API launcher for frontend tests

Run this from the backend directory, with the UI test URL supplied through the environment:

```bash
TEST_API_PORT=3102 TEST_DATABASE_URL="$UI_TEST_DATABASE_URL" node scripts/test-server.mjs
```

The launcher binds `127.0.0.1`, overrides the API's `DATABASE_URL`, `HOST`, `PORT`, and `NODE_ENV=test`, and forwards `SIGINT`/`SIGTERM` to the API process. It honors both overrides even when `.env.test.local` contains API-suite defaults. Ensure the Prisma client is generated before launching.

`scripts/test-env.mjs` exports `getTestEnvironment(overrides = process.env)` and `projectRoot`. Importing this module does not start a process or contact the database. The function validates configuration and returns `{ databaseURL, port, baseURL, serverEnv }`. The executable `scripts/test-server.mjs` starts the server when run and should not be imported by tests.

## Coverage

The suite covers health, create/read/database persistence, date-only and ISO timestamp inputs (including minute precision and omitted timezone), case-insensitive township/aid search, combined exact filters, integer filters, ascending/descending sorting, default ordering, pagination totals and non-overlap, empty results, bulk import, malformed requests, and rejected invalid body/query values. Separate configuration cases exercise the test database and port guards, including occupied-port refusal.

Request validation returns HTTP `400` for invalid dates, missing/blank required values, nonpositive/fractional/out-of-range quantities, invalid page/limit values, and unsupported sort fields or directions. Valid quantities are whole numbers from `1` through PostgreSQL's signed integer maximum, `2147483647`.

JSON body fields keep their declared types: boolean, array, and numeric-string quantities are rejected. Numeric query parameters are parsed as integers. `npm run build` typechecks the API entry point and routes as well as Playwright's configuration, tests, and imported helpers.
