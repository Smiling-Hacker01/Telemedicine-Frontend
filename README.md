# Divish Telemedicine — Frontend

The web app for Divish Telemedicine: online consultations with Ayurvedic doctors. One Next.js app serves three areas:

- **Patients** find a doctor, book and pay, join the video consultation, and keep their prescriptions, payments and reviews.
- **Doctors** set up and verify their practice, publish open times, run consultations, write prescriptions, and follow their earnings.
- **Administrators** (two-step sign-in required) review doctor verifications, manage users, watch bookings and payments, handle refunds, disputes and payouts, moderate reviews, and read the audit log.

It talks to the Divish Telemedicine backend (a separate repository) through its own server, so access tokens never reach browser JavaScript.

## Contents

- [Quick start](#quick-start)
- [Configuration](#configuration)
- [Scripts](#scripts)
- [Testing](#testing)
- [Branches and pull requests](#branches-and-pull-requests)
- [How it works](#how-it-works)
- [Deployment](#deployment)
- [Known limitations](#known-limitations)
- [Documentation](#documentation)

## Quick start

You need Node.js 22.12 or later and the backend running locally (its README covers Docker, migrations and seed data).

```bash
npm ci
cp .env.example .env.local     # the defaults match the backend's local setup
npm run dev                    # http://localhost:3001
```

Start the backend with `APP_PUBLIC_URL=http://localhost:3001`, so the links in its emails (verify email, reset password, bookings) open this app.

Seeded accounts (local development only):

| Role          | Email                                                                        |
| ------------- | ---------------------------------------------------------------------------- |
| Patient       | `rahul.verma@example.com`, `sneha.patel@example.com`                         |
| Doctor        | `dr.sharma@divish.local`, `dr.ananya@divish.local`, `dr.rajesh@divish.local` |
| Administrator | `admin@divish.local`                                                         |

The password is the one the backend's seed sets. The administrator must turn on two-step sign-in the first time: the app opens `/admin/security` and keeps every other admin page closed until it is done.

## Configuration

All variables are checked at start-up (`src/config/env.ts`, `src/config/server-env.ts`); the app refuses to start with a missing or malformed one.

| Variable                                             | Where it is used   | Local value                                                       | Notes                                                                                                                 |
| ---------------------------------------------------- | ------------------ | ----------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `API_BASE_URL`                                       | server only        | `http://localhost:3000`                                           | The backend, as this app's server reaches it. Never sent to browsers.                                                 |
| `NEXT_PUBLIC_APP_URL`                                | server and browser | `http://localhost:3001`                                           | This app's public URL. Used for the Origin check on writes, and `https://` here turns on `upgrade-insecure-requests`. |
| `NEXT_PUBLIC_WS_BASE_URL`                            | browser            | `ws://localhost:3000`                                             | The backend's public socket URL (chat). `wss://` in production.                                                       |
| `NEXT_PUBLIC_SMS_ENABLED`                            | browser            | `false`                                                           | Shows the text-message reminder option only when the backend really sends SMS.                                        |
| `CSP_CONNECT_ORIGINS`                                | server only        | `http://localhost:9002 ws://localhost:7880 http://localhost:7880` | Other origins browsers may connect to: file storage (uploads) and LiveKit (calls). Space separated.                   |
| `SESSION_COOKIE_SECURE`                              | server only        | `false`                                                           | `true` everywhere except plain-http local development. Also gives the cookies the `__Host-` prefix.                   |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | server only        | empty                                                             | Shared refresh-token rotation when several instances run. Both or neither; required on Vercel.                        |

The only secret this app holds is the Upstash token, when one is set. Tokens are kept in httpOnly cookies set by the app's own server.

## Scripts

| Command                           | What it does                                                                                                                                                                                      |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run dev`                     | Development server on port 3001                                                                                                                                                                   |
| `npm run build` / `npm start`     | Production build, and serving it on port 3001                                                                                                                                                     |
| `npm run typecheck`               | TypeScript, strict                                                                                                                                                                                |
| `npm run lint`                    | ESLint, no warnings allowed                                                                                                                                                                       |
| `npm run deps:check`              | Module boundaries and circular imports (dependency-cruiser)                                                                                                                                       |
| `npm run format` / `format:check` | Prettier                                                                                                                                                                                          |
| `npm test`                        | Unit and integration tests (Vitest)                                                                                                                                                               |
| `npm run test:e2e`                | Playwright journeys against a running app and backend                                                                                                                                             |
| `npm run api:types`               | Regenerates `src/lib/api/schema.d.ts` from `contracts/backend-openapi.json`. Set `OPENAPI_SOURCE` to a file or URL (for example `http://localhost:3000/docs/json`) to refresh the contract first. |
| `npm run check`                   | Typecheck, lint, boundaries, format and tests together                                                                                                                                            |

## Testing

| Level       | Where                                | Runs against                                                                                                   |
| ----------- | ------------------------------------ | -------------------------------------------------------------------------------------------------------------- |
| Unit        | `src/**/*.test.ts`, next to the code | Nothing external                                                                                               |
| Integration | `tests/integration`                  | Real components and query client; the API is mocked with MSW, and any request without a handler fails the test |
| End-to-end  | `tests/e2e`                          | A running app and a seeded backend, in Chromium at 1440 px and 390 px                                          |

The end-to-end suite opens every page for every role. It checks that each page loads, that nothing sticks out sideways (at 360, 390, 430, 768, 1024 and 1440 px for the key pages), and that axe finds no serious or critical WCAG 2.2 AA problem. It also covers sign-in redirects, every doctor profile, and, when asked, a real booking and payment.

To run it locally:

```bash
npm run build && npm start            # a production build: the dev server compiles pages on demand and is too slow
E2E_PASSWORD=<seed password> E2E_ADMIN_TOTP_SECRET=<base32 secret> E2E_BOOKING=1 npm run test:e2e
```

- `E2E_PASSWORD` is the seeded accounts' password (the backend's seed sets it). It is required; nothing in the repository holds it.
- `E2E_ADMIN_TOTP_SECRET` is the administrator's authenticator secret (the text shown under the QR code when two-step sign-in was turned on). Without it the admin journeys are skipped.
- `E2E_BOOKING=1` lets the suite create a booking and pay for it (needs `PAYMENT_PROVIDER=mock` on the backend and a doctor with open times). Leave it unset against shared environments.
- `E2E_BASE_URL` and `E2E_*_EMAIL` point the suite at another deployment and other accounts.
- Locally every request reaches the backend from the same address, so the backend's general limit (120 requests a minute per address) is soon reached. Start the backend with a higher `RATE_LIMIT_MAX_PER_MINUTE` for the run. Each role signs in only once (the `setup` project), so the login limit isn't touched.

CI (`.github/workflows/ci.yml`) runs a dependency audit, the contract check, types, lint, boundaries, format, tests and the build on every push and pull request. The end-to-end job runs on demand against a deployed environment.

## Branches and pull requests

Code moves in one direction:

```text
feature branch ──PR──▶ deploy ──PR──▶ staging ──PR──▶ main
```

- Work happens on a short-lived branch (`feat/…`, `fix/…`, `chore/…`, `docs/…`) cut from `deploy`.
- `deploy`, `staging` and `main` take changes only through pull requests. Pushing to them directly, force-pushing and deleting them are blocked by the repository's branch rules, for everyone.
- A pull request can be merged only when two checks pass on its latest commit, with the branch up to date with its target:
  - **Quality gate**: the dependency audit, the API contract check, types, lint, import boundaries, formatting, unit and integration tests, and the production build.
  - **Promotion order**: a pull request into `staging` must come from `deploy`, and one into `main` must come from `staging`.
- Review conversations must be resolved before merging.

## How it works

- **Session (backend for frontend).** Sign-in, two-step sign-in, sign-up, password change, MFA enrolment and sign-out go through `/api/session/*`. These routes call the backend and keep the tokens in httpOnly, SameSite=Lax cookies. Every other API call goes through `/api/backend/*`, a proxy that adds the bearer token. It refuses the token routes, forwards only a short list of headers each way, and passes on the browser's address (`X-Forwarded-For`) so the backend's per-address limits apply per user.
- **Refresh.** The middleware refreshes an access token a minute before it expires. Simultaneous requests share one refresh: the backend's refresh tokens are single use, and reusing one ends the session.
- **Access.** The middleware sends signed-out visitors to sign in (and back afterwards), keeps each role in its own area, and keeps an administrator without two-step sign-in on `/admin/security`. The backend checks every call again.
- **Security headers.** A per-request nonce-based Content Security Policy, no framing, and an Origin check on every write.
- **Data.** TanStack Query in signed-in areas; server rendering for public pages (home, doctor search and profiles). Filters and page numbers live in the URL. API types are generated from the backend's OpenAPI document. Nothing in the app is mock data.

The details, folder layout, module rules and decisions are in [docs/FRONTEND_ARCHITECTURE.md](docs/FRONTEND_ARCHITECTURE.md).

## Deployment

Two ways are documented: **Vercel** (free Hobby plan), step by step in [docs/DEPLOYMENT_VERCEL.md](docs/DEPLOYMENT_VERCEL.md), or **Docker** next to the backend. The Docker setup: the backend repository's `docker-compose.prod.yml` builds it from this repository's [Dockerfile](Dockerfile) and puts Caddy (HTTPS) in front. The step-by-step guide, from DNS to backups, is the backend's `docs/deployment.md`.

To build the image on its own:

```bash
docker build \
  --build-arg NEXT_PUBLIC_APP_URL=https://app.example.com \
  --build-arg NEXT_PUBLIC_WS_BASE_URL=wss://api.example.com \
  -t divish-web .
docker run -p 3001:3001 \
  -e API_BASE_URL=http://<backend>:3000 \
  -e NEXT_PUBLIC_APP_URL=https://app.example.com \
  -e NEXT_PUBLIC_WS_BASE_URL=wss://api.example.com \
  -e CSP_CONNECT_ORIGINS="https://<bucket-endpoint> wss://live.example.com https://live.example.com" \
  -e SESSION_COOKIE_SECURE=true \
  divish-web
```

`NEXT_PUBLIC_` values are written into the browser code when the image is built, so changing one means building again. Without Docker, `npm run build` produces `.next/standalone`: copy `public` and `.next/static` into it and run `node server.js` there under a process manager.

Whatever runs it:

1. **Serve it over HTTPS** with `NEXT_PUBLIC_APP_URL=https://…` and `SESSION_COOKIE_SECURE=true`.
2. **Point the backend at it.** The backend's `APP_PUBLIC_URL` must be this app's URL (email links), and its `CORS_ORIGIN` must include it (the chat socket handshake comes straight from browsers).
3. **Set `CSP_CONNECT_ORIGINS`** to the public origins of file storage and LiveKit, and `NEXT_PUBLIC_WS_BASE_URL` to the backend's `wss://` URL.
4. **Forward the client address.** The load balancer in front of this app must set `X-Forwarded-For`. The backend currently trusts that header from any caller (`trustProxy: true`). Restrict it to your proxies' addresses or hop count, or a client could choose its own address for rate limiting. In the backend's `docker-compose.prod.yml` this holds: the API is reachable only through Caddy, which replaces any `X-Forwarded-For` a client sends, and through this app.
5. **Several instances need the shared store.** Refresh rotation is shared within a process by memory and across instances by Upstash Redis. With more than one instance, set `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` (ADR-3 in the architecture doc).
6. **Make the backend reachable from this server** at `API_BASE_URL`. A private network address is best; browsers never call it directly, except for the chat socket, file storage and LiveKit.

## Known limitations

- **Backend contract limits.** None remain: the gaps found while building the UI were fixed in the backend. [docs/API_GAPS.md](docs/API_GAPS.md) records what each was and what replaced it.
- **Features the backend doesn't offer** (doctor accept/decline, profile photos, account deletion, real SMS, push notifications, chat read receipts, call recordings and others) are not shown. See [docs/RESEARCH.md §1.6](docs/RESEARCH.md#16-what-the-backend-does-not-support-no-fake-ui-for-these).
- **Mock refunds stay pending** until the payment sandbox sends `refund.processed`, as a real provider would; the admin payments list shows them as "refund in progress".
- **English only.** Text is written in plain English; there is no translation layer yet.
- **Bundle size.** Signed-in pages load about 350 kB of JavaScript on first visit (compressed sizes as `next build` reports them). The video-call library is loaded only when a consultation room opens. The appointment pages still share one bundle with the consultation panels (intake, notes, attachments); splitting those further is possible but not done.

## Documentation

| Document                                                       | What it covers                                                                  |
| -------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| [docs/RESEARCH.md](docs/RESEARCH.md)                           | The backend as it is, product and accessibility research, decisions that follow |
| [docs/FRONTEND_ARCHITECTURE.md](docs/FRONTEND_ARCHITECTURE.md) | Stack, folders, module rules, session design, testing, decisions (ADRs)         |
| [docs/API_INTEGRATION_MAP.md](docs/API_INTEGRATION_MAP.md)     | Every endpoint and the screen that uses it                                      |
| [docs/API_GAPS.md](docs/API_GAPS.md)                           | Where the API limited the UI, and how each was fixed                            |
| [docs/USER_JOURNEYS.md](docs/USER_JOURNEYS.md)                 | The journeys per role                                                           |
| [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md)                 | Colour, type, spacing, components, writing and accessibility rules              |
| [docs/IMPLEMENTATION_PLAN.md](docs/IMPLEMENTATION_PLAN.md)     | Phases, gates and status                                                        |
| [docs/DEPLOYMENT_VERCEL.md](docs/DEPLOYMENT_VERCEL.md)         | Deploying on Vercel's free plan, step by step                                   |
