# E-Wallet

**A multi-currency digital wallet with secure transfers, automatic FX conversion, daily spending limits, fraud scoring, and a responsive React dashboard.**

e-wallet was built as a full-stack project. It provides a complete wallet experience: registration, simulated funding, peer-to-peer transfers, withdrawals, transaction history, analytics, exchange rates, server-side validation, and a seeded demo environment.

## Demo

| Email | Password | Wallet |
| --- | --- | --- |
| `demo@e-wallet.dev` | `Password123!` | USD |
| `alice@e-wallet.dev` | `Password123!` | EUR |
| `maya@e-wallet.dev` | `Password123!` | GBP |

The seeded demo account includes transaction history, analytics data, a near-limit daily balance, and a fraud-flagged vendor settlement so the detection flow can be explored immediately.

[Watch the 18-second product walkthrough](docs/demo.mp4)

### Screenshots

| Dashboard | Send money |
| :---: | :---: |
| ![Dashboard](docs/screenshots/dashboard.png) | ![Transfer](docs/screenshots/transfer.png) |

| Transaction history | Exchange rates |
| :---: | :---: |
| ![Transactions](docs/screenshots/activity.png) | ![Exchange rates](docs/screenshots/exchange-rates.png) |

| Transaction details | Sign in |
| :---: | :---: |
| ![Transaction details](docs/screenshots/transaction-detail.png) | ![Login](docs/screenshots/login.png) |

| Mobile dashboard | Mobile activity |
| :---: | :---: |
| ![Mobile dashboard](docs/screenshots/mobile-dashboard.png) | ![Mobile activity](docs/screenshots/mobile-activity.png) |

## Features

- JWT authentication with registration, login, protected routes, and profile hydration.
- One wallet per user with a chosen base currency.
- Simulated funding, peer-to-peer transfers, and withdrawals.
- Automatic conversion between USD, EUR, GBP, INR, and AED.
- Atomic ledger updates using database transactions and pessimistic wallet locking.
- Daily outgoing limit enforced in USD using UTC day boundaries.
- Fraud scoring for high-value transfers, transaction velocity, repeated high-value activity, and near-limit spending.
- Optional `Idempotency-Key` support for safe retries of write operations.
- Paginated transaction history with type, direction, status, date, and free-text filters.
- Seven-day activity analytics and spending-limit summaries.
- Exchange-rate directory and client-side currency converter.
- Per-user/IP throttling with stricter limits on authentication endpoints.
- Swagger API documentation and a consistent response envelope.
- Responsive React UI with accessible controls, loading states, empty states, and toast feedback.

## Tech Stack

| Layer | Technologies |
| --- | --- |
| Backend | NestJS 12, TypeScript, TypeORM 0.3, PostgreSQL 16, JWT, class-validator, Swagger, Helmet |
| Money & data | `decimal.js`, PostgreSQL `numeric`, UUID primary keys |
| Security | bcrypt, global JWT guard, per-user/IP throttling, CORS allowlist, request validation |
| Frontend | React 19, Vite 8, TypeScript, React Router 7, TanStack Query, controlled forms, Sonner, Lucide |
| Testing | Vitest |
| Tooling | pnpm, oxlint, Prettier, Docker, Docker Compose, Nginx |

## Architecture

```text
React SPA (Vite)
      |
      | REST /api/v1
      v
NestJS API
  |-- Auth + JWT guard
  |-- Users / wallets
  |-- Transactions + ledger
  |-- Exchange-rate conversion
  |-- Fraud scoring
  |-- Throttling
      |
      v
PostgreSQL
```

The frontend is a single-page application served by Nginx in Docker or by Vite in development. During development, Vite proxies `/api` requests to the backend at `localhost:3000`, avoiding CORS issues. The API also enables an explicit CORS allowlist for direct browser access.

### Repository layout

```text
.
├── backend/
│   ├── src/
│   │   ├── common/            # Filters, guards, interceptors, money helpers
│   │   ├── config/            # Environment validation, TypeORM, Swagger
│   │   ├── database/          # Migration and deterministic seed
│   │   ├── entities/          # Centralized TypeORM entities and index barrel
│   │   └── modules/
│   │       ├── auth/
│   │       ├── users/
│   │       ├── wallets/
│   │       ├── exchange-rates/
│   │       ├── fraud/
│   │       ├── transactions/
│   │       └── health/
│   ├── Dockerfile
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── components/        # UI primitives and application shell
│   │   ├── hooks/             # Auth and API query hooks
│   │   ├── lib/               # API client, formatting, errors, query client
│   │   ├── pages/             # Auth, dashboard, transfer, history, rates
│   │   ├── styles/            # Responsive design system
│   │   └── types/
│   ├── Dockerfile
│   └── nginx.conf
├── docs/
│   ├── demo.mp4
│   └── screenshots/
├── docker-compose.yml
└── .env.example
```

## Quick Start

### Prerequisites

- Node.js 22+ (tested with Node 24)
- pnpm 12+ (Corepack uses the version pinned in `package.json` inside Docker)
- PostgreSQL 14+ locally, or Docker with Compose

### Option 1: Docker Compose (PostgreSQL + Redis)

```bash
cp .env.example .env
docker compose up -d
```

Compose runs only PostgreSQL and Redis. Start the backend and frontend locally as shown in the next section.

To stop the stack:

```bash
docker compose down
```

To remove the database volume as well:

```bash
docker compose down -v
```

### Option 2: Local Development

Start PostgreSQL and Redis using Docker:

```bash
docker compose up -d db redis
```

Then start the API:

```bash
cd backend
pnpm install
cp .env.example .env
pnpm run seed
pnpm run start:dev
```

In a second terminal, start the frontend:

```bash
cd frontend
pnpm install
pnpm run dev
```

The frontend runs at `http://localhost:5173` and proxies API requests to `http://localhost:3000`.

If you already have PostgreSQL installed, create an `ewallet` database and user, then update `backend/.env` as needed. The seed script builds the project and applies migrations before inserting demo data.

## Environment Variables

### Backend

Copy `backend/.env.example` to `backend/.env`.

| Variable | Default | Purpose |
| --- | --- | --- |
| `NODE_ENV` | `development` | Runtime environment |
| `PORT` | `3000` | API port |
| `DATABASE_HOST` | `localhost` | PostgreSQL host |
| `DATABASE_PORT` | `5432` | PostgreSQL port |
| `DATABASE_NAME` | `ewallet` | Database name |
| `DATABASE_USER` | `ewallet` | Database user |
| `DATABASE_PASSWORD` | `ewallet` | Database password |
| `DATABASE_MIGRATIONS_RUN` | `true` | Apply TypeORM migrations on boot |
| `DATABASE_SSL` | `false` | Enable TLS for PostgreSQL |
| `JWT_SECRET` | required | Signing secret; use at least 32 random characters |
| `JWT_EXPIRES_IN_SECONDS` | `86400` | Access-token lifetime |
| `REDIS_HOST` | `localhost` | Redis host for BullMQ queues |
| `REDIS_PORT` | `6379` | Redis port |
| `REDIS_PASSWORD` | empty | Redis password, if required |
| `REDIS_DB` | `0` | Redis database index |
| `CORS_ORIGIN` | `http://localhost:5173,http://localhost:4173` | Comma-separated browser origins |
| `DAILY_TRANSACTION_LIMIT_USD` | `10000` | Daily outgoing limit |
| `HIGH_VALUE_THRESHOLD_USD` | `2500` | Fraud high-value threshold |
| `VELOCITY_WINDOW_MINUTES` | `10` | Fraud velocity window |
| `VELOCITY_MAX_OUTGOING_TRANSACTIONS` | `5` | Outgoing transactions allowed before velocity scoring |
| `HIGH_VALUE_VELOCITY_COUNT` | `3` | High-value transactions that trigger repeated-value scoring |

Environment values are validated at startup. Missing or invalid values fail fast.

### Docker Compose

Copy `.env.example` to `.env` in the repository root.

| Variable | Default | Purpose |
| --- | --- | --- |
| `POSTGRES_HOST` | `localhost` | Local PostgreSQL host used by external tools |
| `POSTGRES_PORT` | `5432` | Host port exposed by the PostgreSQL container |
| `POSTGRES_DB` | `ewallet` | PostgreSQL database name |
| `POSTGRES_USER` | `ewallet` | PostgreSQL username |
| `POSTGRES_PASSWORD` | `ewallet` | PostgreSQL password |
| `POSTGRES_URL` | `postgresql://ewallet:ewallet@localhost:5432/ewallet` | Full local PostgreSQL connection URL |
| `REDIS_HOST` | `localhost` | Local Redis host used by external tools |
| `REDIS_PORT` | `6379` | Host port exposed by the Redis container |
| `REDIS_PASSWORD` | empty | Redis password, if configured |
| `REDIS_DB` | `0` | Redis database index |
| `REDIS_URL` | `redis://localhost:6379/0` | Full local Redis connection URL |

## API Overview

All endpoints are prefixed with `/api/v1`. Successful responses use this envelope:

```json
{
  "success": true,
  "data": {},
  "timestamp": "2026-01-01T00:00:00.000Z"
}
```

Protected endpoints require `Authorization: Bearer <accessToken>`. Interactive documentation is available at `/api/docs`.

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/health` | Public | Health check |
| `POST` | `/auth/register` | Public | Register a user and create their wallet |
| `POST` | `/auth/login` | Public | Authenticate and receive a JWT |
| `GET` | `/auth/me` | Yes | Current user and wallet profile |
| `GET` | `/wallets/me` | Yes | Current wallet balance |
| `GET` | `/wallets/lookup?email=` | Yes | Look up a recipient before transferring |
| `GET` | `/exchange-rates` | Public | Supported currencies and USD reference rates |
| `POST` | `/transactions/fund` | Yes | Simulated wallet funding |
| `POST` | `/transactions/transfer` | Yes | Transfer with automatic FX conversion |
| `POST` | `/transactions/withdraw` | Yes | Simulated withdrawal |
| `GET` | `/transactions` | Yes | Filtered, paginated transaction history |
| `GET` | `/transactions/:id` | Yes | Single owned transaction |
| `GET` | `/transactions/limits` | Yes | Daily limit usage and fraud policy |
| `GET` | `/transactions/analytics?days=7` | Yes | Totals and daily activity series, 7-30 days |

### Example: log in

```bash
curl -s -X POST http://localhost:3000/api/v1/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"demo@e-wallet.dev","password":"Password123!"}'
```

Copy `data.accessToken` from the response into `TOKEN`.

### Example: transfer funds

```bash
curl -s -X POST http://localhost:3000/api/v1/transactions/transfer \
  -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' \
  -H 'Idempotency-Key: portfolio-transfer-001' \
  -d '{
    "recipientEmail": "alice@e-wallet.dev",
    "amount": "125.00",
    "currency": "USD",
    "description": "Design review lunch"
  }'
```

Amounts are sent as decimal strings, not JSON numbers, to preserve precision.

## Business Rules

### Wallet and transfers

- Each user has one wallet with a base currency selected at registration.
- A transfer debits the sender in their wallet currency and credits the recipient in theirs.
- The exchange rate is the target currency per one source currency, derived from USD reference rates.
- Wallet balances and ledger entries are updated inside a single database transaction.
- Wallets are locked with `pessimistic_write` during outgoing operations to prevent concurrent overspending.
- Funding and withdrawals are simulated ledger operations; no external payment rail is called.
- The maximum amount per transaction is `1,000,000.00` in the submitted currency.
- Amounts must be positive decimal strings with at most two decimal places.

### Daily limit

- The limit applies to outgoing `DEBIT` transactions: transfers and withdrawals.
- Usage is calculated in USD from the start of the current UTC day.
- `COMPLETED` and `FLAGGED` transactions count toward the limit.
- Funding and failed transactions do not count.
- The default limit is `$10,000.00` per user per UTC day.

### Fraud scoring

The fraud service returns a score from 0 to 100 and a list of reasons. A transaction with a score of 50 or higher is marked `FLAGGED`. Flagged transactions still settle against the ledger, but receive a visible fraud status and reasons.

| Signal | Score |
| --- | ---: |
| High-value transaction at or above the configured threshold | +30 |
| Repeated high-value transactions within the velocity window | +40 |
| Outgoing transaction count reaches the velocity threshold | +35 |
| Projected daily spend reaches 80% of the daily limit | +10 |

### Idempotency

`POST /transactions/fund`, `/transfer`, and `/withdraw` accept an optional `Idempotency-Key` header.

- Keys are unique per user.
- Repeating the same key returns the original transaction instead of creating a duplicate.
- Concurrent duplicate writes are handled via a database unique index and replay lookup.
- Repeated requests return the original transaction, including its original status.

### Pagination and filtering

`GET /transactions` supports:

- `page` (default `1`)
- `limit` (default `10`, maximum `50`)
- `type` (`FUNDING`, `TRANSFER`, `WITHDRAWAL`)
- `direction` (`CREDIT`, `DEBIT`)
- `status` (`COMPLETED`, `FLAGGED`, `FAILED`)
- `from` and `to` ISO timestamps
- `search` across description, reference, and counterparty email

## Data Model

| Table | Purpose |
| --- | --- |
| `users` | Identity, hashed password, display name |
| `wallets` | One wallet per user, base currency, decimal balance |
| `transactions` | Ledger entries with balances, FX metadata, status, fraud data |
| `exchange_rates` | Supported currencies and USD reference rates |

Important constraints and indexes include:

- Unique user email.
- Unique wallet owner (`user_id`).
- UUID primary keys and unique human-readable transaction references.
- Unique partial index on `(user_id, idempotency_key)`.
- Indexes for user history, status, direction, currency, and timestamps.
- Check constraints for positive balances and exchange rates.

## Testing and Quality

Run backend tests:

```bash
cd backend
pnpm test
```

Current unit tests cover fraud scoring boundaries and exchange-rate conversion behavior.

Run backend static checks:

```bash
cd backend
pnpm run lint
pnpm run typecheck
```

Build and lint the frontend:

```bash
cd frontend
pnpm run build
pnpm run lint
```

Additional backend scripts:

```bash
pnpm run test:cov
pnpm run format:check
```

## Design Decisions

- **Decimal money, not floats.** Amounts are stored as `numeric` and handled with `decimal.js`. API contracts use strings to avoid JSON floating-point loss.
- **Database-backed ledger.** Wallet balances and immutable transaction records are updated atomically rather than relying on client state.
- **Server-authoritative limits.** Daily limits and fraud checks are enforced in the API, inside the same transaction as the balance update.
- **Deterministic fraud scoring.** The heuristic is transparent, testable, and easy to explain, unlike an opaque model.
- **USD-normalized limits.** Transactions in any currency are converted to USD for limit and velocity checks.
- **React Query for server state.** Wallet, history, analytics, and rates have explicit query keys and invalidation after writes.
- **Responsive by design.** Desktop tables become mobile cards, navigation collapses, and forms remain usable on small screens.
- **Fail-fast configuration.** Environment validation prevents the API from booting with missing or invalid settings.
- **Consistent API contracts.** A global interceptor wraps successful responses, and a global filter normalizes errors.

## Assignment Coverage

| Requirement | Implementation |
| --- | --- |
| User registration and JWT login | `/auth/register`, `/auth/login`, global JWT guard |
| One unique wallet per user | `wallets.user_id` unique constraint, wallet created with registration |
| Funding, transfer, and withdrawal | Transaction endpoints with atomic ledger updates |
| Transaction history | Paginated, filterable `/transactions` plus owned detail endpoint |
| Multi-currency wallet support | USD, EUR, GBP, INR, AED with seeded reference rates and conversion |
| Daily transaction limit | UTC daily USD limit for outgoing ledger entries |
| Fraud detection | Rule-based scoring and `FLAGGED` status with reasons |
| Rate limiting | Global per-user/IP limits and stricter auth limits |
| PostgreSQL and TypeORM | Migrations, entities, indexes, constraints, pessimistic locks |
| Docker support | Compose stack for PostgreSQL and Redis; API and frontend run locally |
| Documentation and demo | This README, Swagger, screenshots, and walkthrough video |
| Frontend | React/Vite SPA with auth, dashboard, transfer, activity, rates, and mobile layouts |

## Known Tradeoffs

- Exchange rates are seeded reference values, not a live market feed. A production integration would refresh rates from a provider and store rate history.
- Funding and withdrawals are ledger simulations. Real deployment would require payment-provider callbacks, reconciliation, and webhook handling.
- Fraud detection is a deterministic heuristic. A production system could add device intelligence, geolocation, behavioral baselines, and case management.
- Throttling uses the default in-memory storage. Horizontal scaling should move counters to Redis or another shared store.
- Access tokens are kept in browser storage for assignment simplicity. A hardened deployment should use short-lived access tokens with secure, `HttpOnly`, `SameSite` refresh cookies.
- A user has one base-currency wallet. Multi-currency transfers are supported through conversion rather than separate currency balances.
- The included tests are focused unit tests; a production repository should add API integration and transaction-concurrency tests against PostgreSQL.
- Docker configuration is provided for reproducible local startup, but deployment hardening, secrets management, backups, and observability are outside this assignment's scope.

## License

MIT
