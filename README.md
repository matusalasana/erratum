# Erratum

Erratum is a developer-focused error monitoring application for capturing application events, grouping them into incidents, and inspecting logs across projects. The interface follows the supplied Stitch designs: a compact dark console with severity-led incident lists, project views, and detailed event context.

## Features

- Email and password registration, sign-in, account updates, and cookie-based sessions.
- Organization onboarding, organization membership and roles, member management, and notification preferences.
- Project management and project-scoped API keys. Keys are stored as hashes and shown only when created.
- Authenticated event ingestion, fingerprint-based incident grouping, incident status/assignee updates, searchable logs, and dashboard summaries.
- PostgreSQL persistence, Drizzle migrations, sample data seeding, and organization-configured telemetry retention.
- Responsive React interface for dashboards, incidents, logs, projects, members, notifications, and settings.

## Stack

- **Client:** React, TypeScript, Vite, React Router, TanStack Query, React Hook Form, Zod, Tailwind CSS.
- **API:** Node.js, TypeScript, Express, Zod, JWT session cookies, bcrypt.
- **Database:** PostgreSQL, Drizzle ORM and Drizzle Kit.
- **Tests:** Vitest.

## Requirements

- Node.js 22 or newer and npm.
- PostgreSQL 15 or newer, available locally or through a PostgreSQL-compatible service.

## Local development

1. Install the workspace dependencies:

   ```sh
   npm install
   ```

2. Create local environment files:

   ```sh
   cp server/.env.example server/.env
   cp client/.env.example client/.env
   ```

3. Create a PostgreSQL database named `erratum` (or update `DATABASE_URL` in `server/.env`). Set `AUTH_JWT_SECRET` to a unique random value of at least 32 characters. The example database URL is for local development only.

4. Create and apply the database migration, then optionally seed a demo workspace:

   ```sh
   npm run db:generate
   npm run db:migrate
   SEED_DEMO_PASSWORD='use-a-unique-local-password' npm run db:seed
   ```

   The seed script creates `demo@erratum.dev` unless `SEED_DEMO_EMAIL` is set. It refuses to run unless `SEED_DEMO_PASSWORD` is set to 12–72 characters. Use demo credentials only in a local development database.

5. Start the API and frontend:

   ```sh
   npm run dev
   ```

   The Vite client is available at [http://localhost:5173](http://localhost:5173), and the API health check is at [http://localhost:3000/health](http://localhost:3000/health). The client proxies API requests to the local server.

## Useful commands

| Command | Description |
| --- | --- |
| `npm run dev` | Start the client and API in watch mode. |
| `npm run typecheck` | Type-check both workspaces. |
| `npm test` | Run the Vitest suite. |
| `npm run build` | Build the API and production client. |
| `npm run db:generate` | Generate a Drizzle migration from the current schema. |
| `npm run db:migrate` | Apply pending migrations to `DATABASE_URL`. |
| `npm run db:seed` | Insert the local demo user, organization, projects, and sample incidents. |

Database commands read `server/.env`. Check that `DATABASE_URL` points to the intended database before running migrations or seed data.

## Environment

The server reads `server/.env`:

| Variable | Purpose |
| --- | --- |
| `NODE_ENV` | `development`, `test`, or `production`. |
| `PORT` | API listen port (default `3000`). |
| `DATABASE_URL` | PostgreSQL connection URL. Required. |
| `CLIENT_ORIGIN` | Exact browser origin allowed by CORS (default `http://localhost:5173`). |
| `AUTH_JWT_SECRET` | Secret used to sign access tokens. Required; at least 32 characters. |
| `AUTH_JWT_ISSUER` / `AUTH_JWT_AUDIENCE` | JWT issuer and audience. |
| `AUTH_TOKEN_TTL_SECONDS` | Access-token lifetime (default `900`). |
| `AUTH_COOKIE_NAME` | Name of the HttpOnly session cookie. |
| `SEED_DEMO_EMAIL` / `SEED_DEMO_PASSWORD` | Optional demo account credentials used by the seed script. |

The client reads `client/.env`; `VITE_API_BASE_URL` defaults to `/api/v1`.

## API overview

All successful API responses use a `{ "data": ... }` envelope. Errors use `{ "error": { "code": ..., "message": ... } }`.

### Authentication (`/api/auth`)

- `POST /register`, `POST /login`, `POST /logout`
- `GET /me`, `PATCH /account`, `PUT /password`

### Workspace and monitoring (`/api/v1`)

These endpoints require a signed-in user and, where applicable, an organization membership. Send `X-Organization-Id` to select an organization when the user belongs to more than one.

- `GET|POST /organizations`; `GET /workspace`; `PATCH|DELETE /organization`
- `GET /dashboard`
- `GET /incidents`, `GET|PATCH /incidents/:incidentId`
- `GET /logs`
- `GET|POST /projects`, `GET|DELETE /projects/:projectId`
- `GET|POST /projects/:projectId/api-keys`; `DELETE /projects/:projectId/api-keys/:keyId`
- `GET|POST /members`; `PATCH|DELETE /members/:userId`
- `GET /notifications`, `PATCH /notifications/read`, `PATCH /notification-settings`

Inviting a member adds an existing registered user by email; invitations are not emailed.

### Ingest an event

Create a project API key in the application, then send events to `POST /api/v1/ingest/events`. This endpoint uses the project API key rather than a browser session:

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

Supported levels are `info`, `warn`, `error`, and `fatal`; environments are `production`, `staging`, and `development`. The project ID must match the project to which the API key is scoped.

## Security and deployment notes

- Set a unique, high-entropy `AUTH_JWT_SECRET`, use HTTPS, and configure `CLIENT_ORIGIN` to the exact deployed client origin.
- Session cookies are HttpOnly and SameSite; authentication endpoints are rate-limited, and state-changing requests are checked against the configured client origin.
- API keys are project-scoped and hashed in the database. Copy a key when it is created; it cannot be retrieved later.
- Never commit `.env` files or use the development seed account in a production environment.
- Configure PostgreSQL backups, monitoring, and resource limits for your deployment. Review retention requirements before setting organization retention periods.

Email delivery, SSO, Cloudinary uploads, external Sentry reporting, Redis/Upstash, Slack/webhook notification delivery, and deployment automation are not configured in this repository. Notification preferences are persisted, but delivery integrations require additional provider setup. This application uses its own JWT-cookie authentication implementation; it does not currently use Better Auth.
