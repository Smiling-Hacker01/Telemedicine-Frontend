# Research

What the frontend has to work with, what it must not assume, and what we learned from established telemedicine products. Written before any code.

## 1. The backend as it is

Source: the backend repository (`Telemedicine-System-Backend`) at the commit that renamed the product to Divish Telemedicine. Read: `docs/api/openapi.json` (generated from the route schemas, so it matches the code), the route files for role guards, the DTOs, the auth service, and the middleware. The backend is not changed for the frontend.

### 1.1 Shape

- Fastify 5, TypeScript, PostgreSQL, Redis, a separate worker process for background jobs, LiveKit for calls, S3-compatible storage for files.
- Every endpoint is under `/api/v1`. Health checks: `GET /healthz` (liveness), `GET /readyz` (database and Redis).
- **119 API operations** in 20 areas (auth, patients, doctors, verification, availability, search, bookings, consultations, chat, attachments, intake, prescriptions, medicines, payments, invoices, earnings, reviews, notifications, files, admin). The full list with roles is in [API_INTEGRATION_MAP.md](API_INTEGRATION_MAP.md).
- Real-time chat is a WebSocket at `/ws/consultations/:id?ticket=…` (not in the OpenAPI document).

### 1.2 Response contract

- Success: `{ success: true, data, message?, correlationId? }`.
- Paginated lists: the same plus `meta` (`page`, `limit`, `total`, `totalPages`).
- Errors: `{ status, title, errorCode, detail, errors? }`. `errorCode` is stable and is what the UI branches on (`SLOT_UNAVAILABLE`, `MFA_REQUIRED`, `REVIEW_EXISTS`, …). `errors` carries field-level validation problems.
- Money is a **string** with two decimals (`"750.00"`), never a float. Dates are ISO strings; calendar dates are `YYYY-MM-DD`.
- A doctor's `rating` is `null` until the first review.

### 1.3 Authentication

- `POST /auth/login` returns either a session (`user`, `tokens`) or `{ mfaRequired: true, mfaTicket }`; the second step is `POST /auth/mfa/login` (TOTP) or `/auth/mfa/recovery-login`.
- Tokens are returned **in the JSON body**. The backend sets no cookies. Access token: 15 minutes. Refresh token: 7 days, **single use**: presenting one twice revokes the whole session family (reuse detection).
- Registration accepts `PATIENT` or `DOCTOR`. Admins cannot self-register.
- **Admins must use MFA.** An admin session without MFA gets `403 MFA_REQUIRED` on every `/admin` route; only `me`, `mfa/setup`, `mfa/verify` and `logout-all` work, so an admin can enrol without logging in again.
- Email verification and password reset links point at the frontend: `{APP_PUBLIC_URL}/verify-email?token=…` and `/reset-password?token=…`. Emails also link to `/bookings/:id` and `/consultations/:id`. **These four routes must exist in the frontend.**
- CORS allows configured origins with credentials.

**Consequence for the frontend:** tokens must not reach browser JavaScript. The Next.js server holds them in httpOnly cookies and proxies API calls (a backend-for-frontend). Because refresh tokens are single use, refreshing must be serialized per session, or parallel requests would trigger reuse detection and log the user out. See [FRONTEND_ARCHITECTURE.md](FRONTEND_ARCHITECTURE.md).

### 1.4 Roles and what each can do (verified in the route guards)

| Capability | Patient | Doctor | Admin |
|---|---|---|---|
| Search doctors, view profiles, reviews, slots | ✓ (also signed out) | ✓ | ✓ |
| Patient profile | own | — | read via users |
| Book, reschedule, cancel | book / reschedule: ✓; cancel: ✓ | cancel ✓ | override status |
| Pay, payment status, invoice, payment history | ✓ | — | all payments, refunds, disputes |
| Consultation room, chat, attachments | ✓ (own) | ✓ (own) | — |
| Intake form | writes | reads | — |
| Clinical notes, status (start, complete, no-show) | — | ✓ | override |
| Prescriptions | list own, PDF | write, amend (7 days) | — |
| Medicine search | — | ✓ | ✓ |
| Availability slots and weekly templates | — | ✓ | — |
| Verification request with documents | — | ✓ | approve, reject, revoke |
| Earnings, payouts | — | own | balances, record payouts |
| Reviews | write once per completed visit, edit 7 days | read own (public list) | hide, unhide |
| Notifications and preferences | ✓ | ✓ | ✓ |
| Users (activate, deactivate, unlock, reset MFA), audit log, CSV export, analytics | — | — | ✓ |

### 1.5 Behaviours the UI must respect

- **Booking:** `POST /bookings` holds the slot and creates a `PENDING_PAYMENT` consultation with a payment deadline (default 15 minutes). Unpaid bookings expire and the slot reopens. Payment success moves it to `SCHEDULED`. There is **no doctor accept/decline step**: a paid booking is confirmed.
- **Idempotency:** booking, rescheduling and admin money actions accept an `Idempotency-Key` header; the admin refund requires it. The frontend sends one per user intent, so a double click or a retry never books twice.
- **Payments:** `POST /payments/initiate` returns a checkout object (`provider`, `orderId`, `keyId`, `amountMinor`, `currency`). With Razorpay the browser opens Razorpay Checkout; the backend learns the result from Razorpay's webhook, so the UI polls `GET /payments/consultation/:id` for the final state. With the mock provider (development only) a sandbox endpoint completes the payment.
- **Consultation states:** `PENDING_PAYMENT → SCHEDULED → IN_PROGRESS → COMPLETED`, or `CANCELLED` / `NO_SHOW`. A call starts the consultation automatically when both parties join.
- **Calls:** `POST /consultations/:id/room-token` returns a LiveKit token and server URL, inside an opening window around the start time.
- **Chat:** history over REST (cursor paging), live messages over the WebSocket after `POST /consultations/:id/chat-ticket`. Messages carry a `clientMessageId` so a resend is not duplicated.
- **Files:** two purposes only: `doctor-verification` (PDF, PNG, JPEG up to 10 MB) and `consultation-attachment` (PDF, PNG, JPEG, WebP up to 20 MB). Upload is three steps: request a presigned URL, `PUT` the bytes to storage, then `complete` (the backend sniffs the real type).
- **Rate limits** exist on login, password reset, verification resend, exports and prescription checks: the UI shows the `retry-after` time instead of a generic error.

### 1.6 What the backend does not support (no fake UI for these)

| Requested in the brief | Backend reality | Frontend decision |
|---|---|---|
| Doctor "appointment requests" to accept or decline | Bookings are confirmed by payment | A "New bookings" view (recently booked, from notifications and the schedule). No accept/decline buttons. |
| Doctor prescription history list | Only per consultation (`/prescriptions/consultation/:id`) | History is built from the doctor's completed consultations, each opening its prescription. |
| Admin "system settings" | Settings are deployment configuration; no API | A read-only **System status** page (`/healthz`, `/readyz`) that says where settings live. No editable fields. |
| Profile photos | No upload purpose for avatars | Initials avatars. No stock photos of doctors. |
| Admin creating users | Not available | Not offered. |
| Account deletion, data export by the user | Not available | Documented as a limitation. |
| Real SMS delivery | Development outbox only (backend `docs/parking-lot.md` #1) | The SMS reminder toggle is shown only when the deployment says SMS is live (`NEXT_PUBLIC_SMS_ENABLED`). |
| Clinic locations, maps, insurance | Online consultations only | Not shown. |
| Push or real-time notifications | Polling (`/notifications/unread-count`) | Poll every 60 seconds while the tab is visible. |
| Read receipts in chat, call recordings | Not available (parking lot) | Not shown. |

## 2. Product and UX research

The products below were studied for patterns, not copied. Divish Telemedicine has its own identity (see [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md)).

### 2.1 Doctor discovery and booking

- **Show availability early.** Booking conversion improves when patients see open slots before they have to compare pages or create an account ([Zocdoc case study](https://www.zocdoc.com/resources/case-studies/next-level-urgent-care-increased-booking-conversion/)); Zocdoc ranks results partly by upcoming bookable availability ([How Zocdoc works](https://www.zocdoc.com/resources/blog/article/how-zocdoc-works-for-patients/)). → Our search cards show the **next available slot** and the date filter limits results to doctors free that day. Signed-out users can search and view profiles; sign-in is asked for only at "Book".
- **Visual slot grid, not a dropdown.** Slot selection is a large drop-off point and a visible grid of times is recommended over a dropdown ([ProductGrowth on appointment booking](https://productgrowth.in/insights/healthtech/appointment-booking/), unaudited figures); a calendar view reduces recall errors ([Pratt critique of Zocdoc iOS](https://ixd.prattsi.org/2024/01/design-critique-zocdoc-ios-app/)). → A day strip plus a grid of time chips, grouped Morning / Afternoon / Evening, in the patient's time zone.
- **Pay at booking.** Practo collects payment at booking; Apollo at the visit ([ProductGrowth](https://productgrowth.in/insights/healthtech/appointment-booking/)). Our backend holds the slot until payment, so the flow is book → pay → confirmed, with the remaining hold time visible.
- **Guided entry.** Guided search improved search-to-booking conversion ([Zocdoc guided search](https://www.zocdoc.com/about/news/zocdoc-introduces-guided-search-helping-patients-more-confidently-connect-with-the-right-providers/)). → The patient home starts with specialty chips from `/specialties` and a free-text search.
- **Usability complaints about Practo** centre on navigation that changes between flows ([usability review](https://medium.com/indianic/exploring-the-ease-and-challenges-of-practo-a-usability-review-1fe4514d675b)). → One stable navigation per role; the same appointment page serves every state of a booking.

### 2.2 The consultation

- A **pre-call check** (camera, microphone, preview, connection) and a **useful waiting room** reduce failed visits; tell the patient when the doctor is running late and offer a fallback when the network is poor ([Twilio telehealth video UX](https://www.twilio.com/en-us/blog/insights/best-practices/5-video-ux-tips-telehealth-app), [AAMC telehealth checklist](https://www.aamc.org/media/58731/download), [HHS: preparing for a video visit](https://telehealth.hhs.gov/patients/preparing-for-a-video-visit)). → Our consultation page is a pre-join screen with device preview, the intake form as the "waiting task", and chat as the fallback channel when video fails.
- Clinicians need to see who is waiting. → The API does not expose who alone is in a room; the doctor's "Today" view orders consultations by start time, highlights the next one, and shows `In progress` once both parties have joined (the backend starts the consultation then).

### 2.3 Accessibility (WCAG 2.2 AA)

New AA criteria that shape components ([W3C: What's new in WCAG 2.2](https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/), [WebAIM](https://webaim.org/standards/wcag/wcag22)):
- **Target size (minimum):** pointer targets at least 24×24 px. We use 40 px controls (44 px on touch).
- **Focus not obscured:** sticky headers and the mobile bottom bar must not cover a focused element (`scroll-padding` on the page).
- **Dragging movements:** no drag-only interactions (the weekly schedule editor uses forms, not drag).
- **Accessible authentication:** no cognitive tests; paste is allowed in password and code fields, and one-time codes use `autocomplete="one-time-code"`.

### 2.4 Session security in Next.js

Community guidance for external JWT backends converges on a backend-for-frontend: the browser never receives the JWT, Route Handlers set httpOnly cookies on the frontend's own domain, and refreshes are serialized to avoid races between parallel requests ([BFF pattern write-up](https://dev.to/favour_okpara_9dc22591b2f/implementing-secure-authentication-in-nextjs-with-external-apis-a-bff-pattern-approach-hmg), [Next.js 15 refresh-rotation thread](https://nextjs-forum-web.vercel.app/post/1485538063923806318), [Authgear on Next.js sessions](https://www.authgear.com/post/nextjs-session-management/)). Our backend's reuse detection makes the serialization mandatory, not optional.

## 3. Decisions that follow

1. Next.js App Router with a server-side API proxy and httpOnly session cookies (no tokens in `localStorage`).
2. Types generated from the backend's committed `openapi.json`, so a backend change shows up as a type error.
3. Three role areas (`/patient`, `/doctor`, `/admin`) with their own navigation and layouts; public pages (search, doctor profile, sign-in) outside them.
4. Every unsupported feature from section 1.6 is either reshaped to what the API does or shown as unavailable, never faked.
