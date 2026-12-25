# Erratum

**Incident intelligence for engineering teams.** Erratum captures application events, groups related errors into incidents, and brings searchable logs and project context into one focused workspace.

## Contents

- [What you can do](#what-you-can-do)
- [Technology](#technology)
- [Get started](#get-started)
- [Development commands](#development-commands)
- [Configuration](#configuration)
- [API reference](#api-reference)
- [Send an event](#send-an-event)
- [Security and integrations](#security-and-integrations)

## What you can do

- Register and sign in with email and password; manage accounts with HttpOnly cookie-based sessions.
- Create organizations, manage members and roles, and configure notification preferences.
- Organize projects and create project-scoped API keys. Keys are hashed and shown only once.
- Ingest events, group incidents by fingerprint, update incident status and assignee, and search logs.
- Explore dashboard summaries, projects, incidents, logs, notifications, and workspace settings in a responsive dark interface.
- Persist application data in PostgreSQL, manage schema with Drizzle migrations, and optionally seed a local demo workspace.

## Technology

| Area | Tools |
| --- | --- |
| Web client | React, TypeScript, Vite, React Router, TanStack Query, React Hook Form, Zod, Tailwind CSS |
| API | Node.js, TypeScript, Express, Zod, JWT session cookies, bcrypt |
| Database | PostgreSQL, Drizzle ORM, Drizzle Kit |
| Tests | Vitest |

## Get started

### Requirements

- Node.js 22 or newer and npm.
- PostgreSQL 15 or newer, available locally or through a PostgreSQL-compatible service.

### Run locally

1. Install dependencies from the repository root:

   ```sh
   npm install
   ```

2. Create local environment files:

   ```sh
   cp server/.env.example server/.env
   cp client/.env.example client/.env
   ```

3. Create a PostgreSQL database named `erratum` or update `DATABASE_URL` in `server/.env`. Set `AUTH_JWT_SECRET` to a unique random value of at least 32 characters. The example database URL is for local development only.

4. Generate and apply the database migration:

   ```sh
   npm run db:generate
   npm run db:migrate
   ```

5. Optionally seed a local demo workspace:

   ```sh
   SEED_DEMO_PASSWORD='use-a-unique-local-password' npm run db:seed
   ```

   The seed script creates `demo@erratum.dev` unless `SEED_DEMO_EMAIL` is set. `SEED_DEMO_PASSWORD` is required and must be 12–72 characters. Use demo credentials only in a local development database.

6. Start the API and client:

   ```sh
   npm run dev
   ```

   The client is available at [http://localhost:5173](http://localhost:5173); the API health check is [http://localhost:3000/health](http://localhost:3000/health). The Vite client proxies API requests to the local server.

## Development commands

Run these from the repository root:

| Command | Description |
| --- | --- |
| `npm run dev` | Start the client and API in watch mode. |
| `npm run typecheck` | Type-check both workspaces. |
| `npm test` | Run the Vitest suite. |
| `npm run build` | Build the API and production client. |
| `npm run db:generate` | Generate a Drizzle migration from the current schema. |
| `npm run db:migrate` | Apply pending migrations to `DATABASE_URL`. |
| `npm run db:seed` | Insert the local demo user, organization, projects, and sample incidents. |

Database commands read `server/.env`. Confirm `DATABASE_URL` points to the intended database before generating migrations, migrating, or seeding.

## Configuration

The server reads `server/.env`:

| Variable | Purpose |
| --- | --- |
| `NODE_ENV` | Runtime mode: `development`, `test`, or `production`. |
| `PORT` | API port (default `3000`). |
| `DATABASE_URL` | PostgreSQL connection URL. Required. |
| `CLIENT_ORIGIN` | Exact browser origin allowed by CORS (default `http://localhost:5173`). |
| `AUTH_JWT_SECRET` | Required signing secret; use a unique value of at least 32 characters. |
| `AUTH_JWT_ISSUER` / `AUTH_JWT_AUDIENCE` | JWT issuer and audience. |
| `AUTH_TOKEN_TTL_SECONDS` | Access-token lifetime in seconds (default `900`). |
| `AUTH_COOKIE_NAME` | Name of the HttpOnly session cookie. |
| `SEED_DEMO_EMAIL` / `SEED_DEMO_PASSWORD` | Optional demo account credentials for the seed script. |

The client reads `client/.env`; `VITE_API_BASE_URL` defaults to `/api/v1`.

## API reference

Successful responses use a `{ "data": ... }` envelope. Errors use `{ "error": { "code": ..., "message": ... } }`.

### Authentication — `/api/auth`

| Method | Endpoint |
| --- | --- |
| `POST` | `/register`, `/login`, `/logout` |
| `GET` | `/me` |
| `PATCH` | `/account` |
| `PUT` | `/password` |

### Workspace and monitoring — `/api/v1`

These endpoints require a signed-in user and, where applicable, organization membership. Send `X-Organization-Id` to select an organization when the user belongs to more than one.

| Method | Endpoint |
| --- | --- |
| `GET`, `POST` | `/organizations` |
| `GET` | `/workspace`, `/dashboard`, `/incidents`, `/logs`, `/notifications` |
| `GET`, `PATCH` | `/incidents/:incidentId` |
| `GET`, `POST` | `/projects`, `/projects/:projectId/api-keys`, `/members` |
| `GET`, `DELETE` | `/projects/:projectId` |
| `DELETE` | `/projects/:projectId/api-keys/:keyId` |
| `PATCH`, `DELETE` | `/organization`, `/members/:userId` |
| `PATCH` | `/notifications/read`, `/notification-settings` |

Inviting a member adds an existing registered user by email; invitations are not emailed.

### Send an event

Create a project API key in Erratum, then send events to `POST /api/v1/ingest/events`. This endpoint uses the project API key rather than a browser session:

```sh
curl http://localhost:3000/api/v1/ingest/events \
  -H 'Authorization: Bearer erm_live_REPLACE_WITH_PROJECT_KEY' \
  -H 'Content-Type: application/json' \
  -d '{
    "projectId": "REPLACE_WITH_PROJECT_UUID",
    "environment": "production",
    "level": "error",
    "message": "Payment request failed",
    "source": "src/payments/charge.ts:42",
    "payload": { "orderId": "example-order" }
  }'
```

Supported levels are `info`, `warn`, `error`, and `fatal`; supported environments are `production`, `staging`, and `development`. The project ID must match the project to which the API key is scoped.

## Security and integrations

- Use a unique, high-entropy `AUTH_JWT_SECRET`, serve production traffic over HTTPS, and configure `CLIENT_ORIGIN` to the exact deployed client origin.
- Session cookies are HttpOnly and SameSite. Authentication endpoints are rate-limited, and state-changing requests are checked against the configured client origin.
- API keys are project-scoped and hashed in the database. Copy each key when created; it cannot be retrieved later.
- Never commit `.env` files or use the demo seed account in production.
- Configure PostgreSQL backups, monitoring, and resource limits. Review retention requirements before setting organization retention periods.

This repository does not configure email delivery, SSO, Cloudinary uploads, external Sentry reporting, Redis/Upstash, Slack or webhook notification delivery, or deployment automation. Notification preferences are persisted, but delivery integrations require additional provider setup. Erratum uses its own JWT-cookie authentication implementation; it does not currently use Better Auth.
