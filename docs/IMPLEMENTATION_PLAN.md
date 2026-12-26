# Implementation Plan

Built in phases. A phase is finished only when its exit checks pass; a screen is finished only when its main workflow works against the real backend, with its loading, empty and error states.

## Gates for every phase

- `npm run typecheck`, `npm run lint`, `npm run deps:check` (module boundaries, no cycles), `npm run format:check` clean.
- `npm test` (unit, component, integration) green.
- `npm run build` succeeds.
- The phase's journeys run against the local backend (seeded) at 390 px and 1440 px.
- Documentation updated (this plan's status table, README, integration map if usage changed).

## Phases

| # | Phase | Contents | Exit checks |
|---|---|---|---|
| 1 | Research | `RESEARCH.md`, `API_INTEGRATION_MAP.md`, `USER_JOURNEYS.md`, `FRONTEND_ARCHITECTURE.md`, `DESIGN_SYSTEM.md`, this plan | Every requested screen mapped to an endpoint or listed as unsupported |
| 2 | Design system | Tokens in CSS, fonts, primitives, shared components, logo, a `/dev/components` page (development builds only) | Contrast pairs as documented; keyboard and screen-reader checks of primitives |
| 3 | Foundation | Next.js app, env validation, API client and generated types, error model, session routes, proxy, middleware refresh with single flight, role guards, layouts and navigation, providers, CI | Sign in (with and without MFA), refresh across parallel requests without logout, sign out; role redirects; unit tests for proxy, refresh, error mapping |
| 4 | Patient portal | Home, search and filters, doctor profile with slots and reviews, booking, payment (sandbox and Razorpay), appointments, appointment page (intake, reschedule, cancel, review, invoice), consultation room (call, chat, attachments), prescriptions, notifications, profile, settings, sign-up, forgot / reset password, email verification | Journey 1.1–1.4 end to end; integration tests for search, booking states, payment states, cancellation |
| 5 | Doctor portal | Onboarding, verification with uploads, schedule (templates, bulk, slots), today, appointments, new bookings, patient view, consultation room with notes and status, prescription write and amend, earnings | Journey 2 end to end; tests for prescription form, schedule validation, status actions |
| 6 | Admin portal | MFA enrolment, overview with series, verification queue and decisions, doctors, users and patients, appointments, payments (refunds, disputes, payouts), reviews, audit log and export, system status | Journey 3 end to end; tests for decisions, confirmations, table filters |
| 7 | Polish | Motion, responsive passes at all six widths, accessibility audit (axe in Playwright + keyboard pass), copy review, empty and error states review | No axe violations on key pages; no horizontal overflow at 360 px |
| 8 | Quality assurance | All tests, lint, types, build, Playwright journeys against the backend, README with setup and deployment, known limitations | Everything green; limitations documented |

## Status

| Phase | State | Notes |
|---|---|---|
| 1 Research | done | This folder |
| 2 Design system | done | Tokens in `globals.css`, primitives in `components/ui`, shared pieces in `components/shared` |
| 3 Foundation | done | Session routes, proxy, middleware refresh and guards, CSP, layouts per role, generated API types |
| 4 Patient portal | done | Search to booking to payment checked end to end against the local backend (mock payments) |
| 5 Doctor portal | done | Onboarding with verification uploads, weekly hours, open times, agenda, earnings checked end to end |
| 6 Admin portal | done | Two-step enrolment lock, all screens; approve, refund and filters checked end to end |
| 7 Polish | done | axe (WCAG 2.2 A/AA) on every page at 390 and 1440 px with no serious or critical findings; nothing sticks out sideways at 360–1440 px; LiveKit loaded only in the room |
| 8 Quality assurance | done | Typecheck, lint, boundaries, format, 166 unit and integration tests, build, 72 end-to-end checks (74 with the booking journey), README, API gaps |

Not verified end to end: a live video call (needs a booking inside its time window and two browsers with media devices) and real Razorpay checkout (local runs use the mock provider).

## Risks

| Risk | Mitigation |
|---|---|
| Refresh-token reuse detection logs users out under parallel requests | Refresh only in middleware, single flight per token, early refresh (60 s), tested with parallel requests against the real backend |
| Several frontend instances race on refresh | Sticky sessions until a shared lock exists (ADR-3) |
| Payment result arrives by webhook after the checkout closes | Poll payment status with backoff; clear "still processing" state |
| Calls fail on restrictive networks | Pre-join device check; chat stays available as a fallback |
| Backend contract changes | Types regenerated from `openapi.json` in CI; a mismatch fails the build |
| Missing backend features requested by the brief | Listed in `RESEARCH.md §1.6`; never faked in the UI |
