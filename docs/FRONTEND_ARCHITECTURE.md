# Frontend Architecture

How the Divish Telemedicine frontend is organised, how it talks to the backend, and the rules that keep it maintainable. Each decision lists the reason; decisions that could reasonably go another way are recorded as ADRs at the end.

## 1. Stack

| Concern | Choice | Version line | Why |
|---|---|---|---|
| Framework | Next.js (App Router) | 15.5 | Server-side route handlers make the session proxy possible; server rendering for public pages |
| UI library | React | 19 | Required by Next 15 |
| Language | TypeScript, `strict` plus `noUncheckedIndexedAccess` | 5.9 | TypeScript 7 is too new for Next 15's tooling |
| Styling | Tailwind CSS | 4 | Design tokens as CSS variables, no runtime cost |
| Primitives | shadcn/ui (Radix underneath), copied into `components/ui` | — | Accessible behaviour (focus, keyboard, ARIA) without a dependency we can't change |
| Server state | TanStack Query | 5 | Caching, retries, invalidation, polling |
| Forms | React Hook Form + Zod | 7 / 4 | The same Zod schemas validate in the browser and describe errors |
| Icons | Lucide | — | One consistent stroke icon set |
| Motion | Motion (formerly Framer Motion) | — | Only for meaningful transitions (sheets, step changes) |
| Charts | Recharts | 3 | Revenue, bookings and earnings series |
| Calls | LiveKit client + components | 2 | The backend issues LiveKit tokens |
| API types | `openapi-typescript` over the backend's `openapi.json` | 7 | One source of truth for shapes |
| Tests | Vitest + Testing Library, MSW (tests only), Playwright | — | Unit, component, integration and end-to-end |
| Boundaries | dependency-cruiser + ESLint `no-restricted-imports` | — | Enforces the module rules in CI |

## 2. Folder structure

```text
Divish-Telemedicine-Frontend/
├── docs/                      Research, architecture, design system, plan, API gaps
├── contracts/                 The backend's openapi.json (source of the generated types)
├── public/                    Static assets (logo, favicon)
├── scripts/                   api-types.mjs: regenerates src/lib/api/schema.d.ts
├── src/
│   ├── app/                   Routing, layouts and page composition only
│   │   ├── (public)/          Home, find a doctor, doctor profile, prescription check
│   │   ├── (auth)/            Sign in, two-step, sign up, forgot / reset password, verify email
│   │   ├── (account)/         Any signed-in role: settings, notifications,
│   │   │                      bookings/[id] (email deep link), consultations/[id] (the room)
│   │   ├── patient/           Patient area (guarded)
│   │   ├── doctor/            Doctor area (guarded)
│   │   ├── admin/             Admin area (guarded; locked to /admin/security until two-step sign-in)
│   │   └── api/
│   │       ├── backend/[...path]/route.ts   The API proxy
│   │       └── session/…/route.ts           Sign-in, two-step, sign-up, password, MFA enrolment, sign-out
│   ├── features/              Domain functionality, one folder per feature
│   ├── components/
│   │   ├── ui/                Primitives (button, input, select, dialog, sheet, table, tabs, …)
│   │   └── shared/            Cross-feature pieces (page header, states, status badge, money,
│   │                          date-time, data table, list filters, series chart, confirm dialog, file upload)
│   ├── layouts/               Public, auth, patient, doctor and admin shells with their navigation
│   ├── lib/                   Infrastructure: API client and errors, session (BFF and the user context), security (CSP),
│   │                          formatting, time series, uploads, forms, full page loads
│   ├── providers/             Query client, tooltips, toasts
│   ├── config/                Validated environment, navigation per role
│   └── middleware.ts          Route guards, token refresh and CSP (Node.js runtime)
├── tests/
│   ├── integration/           Feature flows against a mocked API (MSW)
│   ├── e2e/                   Playwright against a running, seeded backend
│   └── utils/                 Test setup, render helper, router stand-in, MSW server, token helper
└── .github/workflows/ci.yml
```

### 2.1 Inside a feature

```text
features/schedule/
├── index.ts          The public API: only what other modules may import
├── server.ts         (optional) Server-only reads for Server Components; the second public entry
├── api.ts            Query and mutation hooks (TanStack Query) and their query keys
├── schemas.ts        Zod schemas for forms
├── rules.ts          Pure rules and helpers, mirroring the backend where the UI needs them early
├── rules.test.ts     Unit tests sit next to the code they test
└── components/       Components owned by the feature
```

A file exists only when it has content: `account` is an `index.ts` and its components. Types come from the generated API schema (`Schema<"Name">`), so there is no `types.ts`. A feature has two public entries at most: `index.ts` (client-safe) and `server.ts` (imports `server-only`, used by Server Components). dependency-cruiser refuses any other cross-feature import.

### 2.2 Features

| Feature | Owns |
|---|---|
| `auth` | Sign-in, two-step step, sign-up, forgot / reset password, email verification, MFA enrolment |
| `account` | Settings: overview, password, two-step sign-in, time zone |
| `patient-profile` | The patient's own profile |
| `doctor-discovery` | Search, filters, results, public doctor profile (server-rendered) |
| `landing` | Home page pieces: the 3D hero (three.js, loaded after the page), specialty marquee, product showcase, tilt cards |
| `booking` | Slot picker, confirm, reschedule, idempotency per intent |
| `payments` | Checkout (Razorpay or sandbox), status polling, history, invoices |
| `appointments` | Lists, the appointment page for patients and doctors, the doctor's agenda |
| `consultation` | Room: pre-join, call, chat (socket), attachments, intake, notes, status actions |
| `prescriptions` | Patient list and detail, PDF, public check, doctor write and amend |
| `reviews` | Write, edit, my reviews |
| `notifications` | Bell, inbox, preferences, unread polling |
| `doctor-profile` | The doctor's practice details and verification request with documents |
| `schedule` | Open times (single and bulk) and weekly hours |
| `earnings` | Doctor earnings summary, series, ledger, payouts |
| `admin-overview` | Dashboard figures, revenue series, service status (server) |
| `admin-people` | Users (activate, deactivate, unlock, reset two-step), doctors, verification queue and decisions |
| `admin-operations` | Appointments (with admin cancel), payments, refunds, disputes, payouts |
| `admin-trust` | Review moderation, audit log and CSV export |

The admin area is four features rather than one per screen: screens that share data and actions (payments, refunds, disputes, payouts) live together, and no feature exists only to hold one table.

## 3. Module rules

| From ↓ may import → | app | layouts | features | components/shared | components/ui | lib | providers | config |
|---|---|---|---|---|---|---|---|---|
| **app** | — | ✓ | ✓ (index only) | ✓ | ✓ | ✓ | ✓ | ✓ |
| **layouts** | ✗ | — | ✓ (index only) | ✓ | ✓ | ✓ | ✓ | ✓ |
| **features** | ✗ | ✗ | other features' `index.ts` only | ✓ | ✓ | ✓ | ✗ | ✓ |
| **components/shared** | ✗ | ✗ | ✗ | — | ✓ | ✓ | ✗ | ✓ |
| **components/ui** | ✗ | ✗ | ✗ | ✗ | — | `lib/utils` only | ✗ | ✗ |
| **lib** | ✗ | ✗ | ✗ | ✗ | ✗ | — | ✗ | ✓ |
| **providers** | ✗ | ✗ | ✗ | ✗ | ✓ | ✓ | — | ✓ |

- No circular dependencies anywhere (dependency-cruiser `no-circular`).
- Pages (`app/**/page.tsx`) read route params, check access, and render feature components. No fetching logic, no business rules.
- One API client (`lib/api/client.ts`). Features call it through their `api.ts`; no `fetch` to the backend anywhere else.
- Global state is limited to the session user and the query cache. Form state stays in the form; UI state stays in the component; filters live in the URL.
- A component over ~200 lines, or with more than one reason to change, is split.

## 4. Talking to the backend

### 4.1 Session (backend-for-frontend)

The backend returns tokens in JSON and has single-use refresh tokens with reuse detection. So:

1. **Tokens live only in httpOnly cookies** on the frontend's domain: `dt_at` (access, 15 min) and `dt_rt` (refresh, 7 days), both `Secure` in production, `SameSite=Lax`, `Path=/`. Browser JavaScript can't read them.
2. **Session route handlers** (`app/api/session/*`) are the only code that sees tokens: login, MFA login, recovery login, register, MFA enrolment, change password, logout, logout everywhere. They call the backend, set or clear the cookies, and return only the user. The MFA ticket between the two login steps is also an httpOnly cookie (`dt_mfa`, 5 minutes).
3. **The proxy** (`app/api/backend/[...path]`) forwards every other call with `Authorization: Bearer <dt_at>`. It refuses the token-returning paths (`auth/login`, `auth/refresh-token`, `auth/mfa/*`, `auth/change-password`, …) so a token can't leak through it, streams binary responses (PDF, CSV) as they come, and passes `retry-after`, `content-disposition` and the correlation id through.
4. **Refresh happens in middleware** (Node.js runtime), before the page or the proxy runs: when the access token expires within 60 seconds, middleware rotates it and writes the new cookies to both the request (for the code that runs next) and the response. Server Components can't set cookies, so refreshing anywhere else would lose the new pair and the next rotation would trip reuse detection.
5. **Single-flight refresh:** concurrent requests carrying the same refresh token share one rotation, and the result is kept for 30 seconds for requests that still carry the old token. Within one process an in-memory map does this. Across instances (Vercel, several containers) a shared Upstash Redis store does: one instance takes a lock that outlasts the backend call (100 seconds), calls the backend and stores the result; the others wait for it (`lib/session/shared-rotation.ts`, ADR-3). The store sees only a hash of the token, and the stored pair is encrypted with a key derived from the old refresh token, so only a request already holding it can read the new one.
6. **CSRF:** cookies are `SameSite=Lax`, and the proxy and session routes reject state-changing requests whose `Origin` is not the frontend's own.
7. **Signed out by the backend** (refresh rejected, account deactivated): cookies are cleared and the user goes to sign-in with a `returnTo`.

### 4.2 Data fetching

- **Public pages** (find a doctor, doctor profile, prescription check) are server-rendered with the server API client, so they are fast and indexable.
- **Signed-in areas** render the shell on the server (with the session user from `GET /auth/me`) and fetch data in the browser with TanStack Query through the proxy. Query keys are owned by each feature's `api.ts`; mutations invalidate exactly the keys they change.
- Lists are paginated by the API (`page`, `limit`); the UI keeps `page` in the URL.
- Polling only where the backend has no push: unread notifications (60 s, visible tab only), payment status (during checkout), invoice readiness.

### 4.3 Direct connections (no session token involved)

- **Uploads:** `POST /files/uploads` through the proxy returns a presigned URL; the browser `PUT`s the bytes to storage with progress; then `complete` through the proxy. The URL's signature covers the content type and the exact size, so the request sends the file itself with the returned headers; the bucket's CORS rule must allow `PUT` and the `content-type` header from this app's origin.
- **Calls:** the room token and LiveKit URL come through the proxy; the browser connects to LiveKit.
- **Chat:** a one-time ticket through the proxy, then a WebSocket to `NEXT_PUBLIC_WS_BASE_URL/ws/consultations/:id?ticket=…`. On disconnect: new ticket, reconnect with backoff, then fetch messages `after` the last one received.
- **Razorpay Checkout:** its script is loaded only on the payment page.

### 4.4 Errors

`lib/api/errors.ts` turns any failure into an `ApiError` (`status`, `errorCode`, `detail`, `fieldErrors`, `retryAfter`, `correlationId`). Forms map `fieldErrors` onto fields; known `errorCode`s get specific messages (see the integration map); everything else shows `detail` with a retry. Route segments have `error.tsx` boundaries; a `not-found.tsx` per area. The correlation id is shown in small print on unexpected errors so support can find the request.

## 5. Routing and access

- `middleware.ts` reads the role from the access token (decoded only for routing; the backend verifies it) and redirects: signed out → `/sign-in?returnTo=…`; wrong area → the role's home; admin without MFA → enrolment.
- Layouts re-check on the server with `GET /auth/me`; the backend remains the security boundary.
- Navigation items come from `config/navigation.ts` per role, so the patient never sees admin links.

## 6. Environment

| Variable | Where | Example | Purpose |
|---|---|---|---|
| `API_BASE_URL` | server | `http://localhost:3000` | The backend, reached by the proxy and server rendering |
| `NEXT_PUBLIC_WS_BASE_URL` | browser | `ws://localhost:3000` | Chat sockets |
| `NEXT_PUBLIC_APP_URL` | both | `http://localhost:3001` | Canonical links, `Origin` check |
| `NEXT_PUBLIC_SMS_ENABLED` | browser | `false` | Show the SMS reminder option only when SMS is live |
| `CSP_CONNECT_ORIGINS` | server | `http://localhost:9002 ws://localhost:7880` | Origins the browser may also connect to: file storage and LiveKit (space separated) |
| `SESSION_COOKIE_SECURE` | server | `true` in production | `Secure` cookies (false only for local http) |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | server | empty locally | Shared refresh rotation across instances. Both or neither; required on Vercel |

All are validated (`config/env.ts`, `config/server-env.ts`); a missing one fails fast. `NEXT_PUBLIC_` values are inlined at build time, so the production image takes them as build arguments ([Dockerfile](../Dockerfile)). The backend's `APP_PUBLIC_URL` must point at this app (email links) and its `CORS_ORIGIN` must include it (for the chat socket handshake).

## 7. Testing

| Level | Tool | Where | Covers |
|---|---|---|---|
| Unit | Vitest | `src/**/*.test.ts`, next to the code | Session claims, route guard, proxy allow-list and header filtering, refresh single flight, Origin check, CSP, error mapping, form error mapping, formatting and time zones, time series ranges, slot grouping, appointment and room rules, schedule layout, chat merge, notification links, verification checklist, refundable amount |
| Integration | Vitest + Testing Library + MSW | `tests/integration` | Real feature components with the real query client against mocked endpoints: sign-in (validation, MFA, safe return address, rate limit), session expiry and MFA redirects, error states, admin refund (idempotency key, limits, API refusal), verification review |
| End-to-end | Playwright + axe | `tests/e2e` | Every page per role at 390 px and 1440 px against the seeded backend: loads, no sideways scrolling, no serious or critical WCAG 2.2 AA violations; sign-in redirects; booking and payment (opt-in, `E2E_BOOKING=1`); all six widths for key pages |
| Static | `tsc`, ESLint, dependency-cruiser, Prettier | | Types, lint, module boundaries, formatting |

MSW runs only in tests and fails a test on any request without a handler, so nothing reaches a network. Two seams make browser behaviour testable: `tests/utils/navigation.ts` stands in for `next/navigation`, and full page loads go through `lib/navigation.ts`.

## 8. Decisions (ADRs)

- **ADR-1 — Next.js with a proxy instead of a single-page app talking to the API directly.** A SPA would have to keep tokens in browser storage (the backend sets no cookies). The proxy keeps them in httpOnly cookies and also removes CORS from the main path.
- **ADR-2 — Refresh in middleware, not in the proxy alone.** Server Components can't write cookies; refreshing there would lose the rotated token and trip the backend's reuse detection.
- **ADR-3 — Single flight, in process and shared.** The in-memory map is enough for one instance. Several instances (Vercel runs many) share rotation through Upstash Redis over its REST API: plain HTTPS, so it works from serverless functions with no connection pool and no extra dependency. If the store cannot be reached on the first try, the instance rotates on its own (a rare race can then end a session; nobody is locked out); once it has seen another instance holding the lock it gives up instead of calling the backend a second time. A backend grace window for just-rotated tokens was rejected: it weakens reuse detection.
- **ADR-4 — Types from `openapi.json`, not hand-written.** The backend publishes a generated, checked spec; copying it by hand would drift.
- **ADR-5 — Client-side data in signed-in areas.** Simpler cache invalidation after mutations and live states (payment, chat), at the cost of a skeleton on first load. Public pages stay server-rendered.
- **ADR-6 — Feature modules with enforced public APIs.** Teams can work on one feature without reading the others; the rules are checked by tools, not by review alone.
- **ADR-7 — No mock data in the app.** MSW handlers live under `tests/` only; production code always calls the API and shows a real error when it fails.
- **ADR-8 — Admin area locked until two-step sign-in.** The backend refuses every admin route without an MFA-verified token; the middleware sends such a session to `/admin/security`, and the admin shell shows only that page (no other links, no notification polling) until enrolment.
