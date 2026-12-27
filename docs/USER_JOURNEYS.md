# User Journeys

Connected journeys for each role, step by step, with the API call behind each step and what happens when it fails. A journey is done only when its unhappy paths are handled too.

Notation: **Screen** (route) → API → result. "Recover" says how the user gets out of a failure.

## 1. Patient

### 1.1 Find a doctor and book (the core journey)

| # | Screen | What happens | API | Failure and recovery |
|---|---|---|---|---|
| 1 | **Home** `/` (signed out) or **Patient home** `/patient` | Specialty chips and a search box | `GET /specialties` | Specialties fail to load: the search box still works |
| 2 | **Find a doctor** `/doctors?specialty=…&date=…` | Results with fee, experience, rating (or "New"), next slot; filters for specialty, fee range, minimum rating, experience, date; sort | `GET /search/doctors` | No results: suggest clearing the strictest filter. Error: retry button, filters kept in the URL |
| 3 | **Doctor profile** `/doctors/:id` | About, specialties, fee, reviews, a day strip and time grid in the patient's time zone | `GET /doctors/:id`, `GET /availability?doctorId&startDate&endDate&status=AVAILABLE`, `GET /doctors/:id/reviews` | Unverified or deactivated doctor: 404 page with a link back to search |
| 4 | Pick a slot, consultation type (video, audio, chat), optional note → **Continue** | Signed out: sign in or sign up, then back to the same slot | — | — |
| 5 | **Confirm** (sheet on mobile, panel on desktop) | Summary: doctor, time with time zone, type, fee | `POST /bookings` with `Idempotency-Key` | `SLOT_UNAVAILABLE`: "Just taken", grid refreshes, the next free time is highlighted. `DOCTOR_UNAVAILABLE`: back to search |
| 6 | **Pay** `/patient/appointments/:id/pay` | Hold countdown ("Pay within 14:32"); opens the provider's checkout | `POST /payments/initiate`, provider checkout | Checkout closed: stay on the page, "Pay now" again. Hold expired: explain and offer to rebook the same doctor |
| 7 | **Payment status** (same page) | Polls until `SUCCESS` or `FAILED` (2 s, then backing off, up to 2 minutes) | `GET /payments/consultation/:id` | Still pending after 2 minutes: "We'll notify you", link to the appointment. Failed: retry payment |
| 8 | **Booked** | Confirmation with booking reference, add-to-calendar file, what happens next, link to the intake form | `GET /bookings/:id` | — |

### 1.2 Before and during the visit

| # | Screen | What happens | API | Failure and recovery |
|---|---|---|---|---|
| 1 | **Appointments** `/patient/appointments` | Tabs Upcoming / Past / Cancelled; the next one first | `GET /bookings/my-bookings?status=…` | Empty: "No appointments yet" with Find a doctor |
| 2 | **Appointment** `/patient/appointments/:id` | One page for every state: pay, intake, join, reschedule, cancel, prescription, invoice, review | `GET /bookings/:id` (+ related) | Not found: back to the list |
| 3 | **Intake form** | Symptoms, duration, current medicines, allergies, notes; once | `POST /consultations/:id/intake` | Field errors inline; already sent: shows it read-only |
| 4 | **Reschedule** (sheet) | Slots of the same doctor | `POST /bookings/:id/reschedule` with `Idempotency-Key` | Taken: refresh the grid. Too late to reschedule: message from the API |
| 5 | **Cancel** (confirmation dialog with reason) | Explains the refund rule before confirming | `POST /bookings/:id/cancel` | The refund state shows afterwards (`REFUND_PENDING`) |
| 6 | **Consultation room** `/consultations/:id` | Pre-join: camera and microphone preview, device pickers, network hint; opens when the window opens; chat panel; attachments | `POST /consultations/:id/room-token`, `POST …/chat-ticket`, `GET/POST …/messages`, attachments, files | Too early: countdown to opening. Camera blocked: instructions to allow it, or continue with audio or chat. Socket drops: reconnects with a fresh ticket and fetches missed messages (`after` cursor) |

### 1.3 After the visit

| # | Screen | API | Notes |
|---|---|---|---|
| 1 | **Prescriptions** `/patient/prescriptions` | `GET /prescriptions/my` | Newest first; amended ones show "Version 2" |
| 2 | **Prescription** `/patient/prescriptions/:id` | `GET /prescriptions/consultation/:consultationId`, `GET /prescriptions/:id/pdf` | Medicines table, advice, history of versions, download PDF |
| 3 | **Review** (on the appointment page) | `POST /consultations/:id/review`, `PATCH /reviews/:id` | Only after `COMPLETED`; editable for 7 days |
| 4 | **Invoice** | `GET /payments/consultation/:id/invoice` | `409 INVOICE_NOT_READY`: "Being prepared", retry shortly |
| 5 | **Payments** `/patient/payments` | `GET /payments/my` | Status, refunds |

### 1.4 Account

Sign up `/sign-up` (role chosen: patient or doctor) → verify email (banner with resend until verified) → profile `/patient/profile` → settings `/settings` (password, two-step sign-in, notification preferences, time zone, sign out everywhere). Forgot password `/forgot-password` → email → `/reset-password?token=…` → sign in.

## 2. Doctor

| # | Screen | What happens | API | Failure and recovery |
|---|---|---|---|---|
| 1 | **Sign up as a doctor** | Account first | `POST /auth/register` (role DOCTOR) | Email taken: sign-in link |
| 2 | **Professional profile** `/doctor/profile` | Licence number, specialties, experience, fee, bio | `POST /doctors/profile` | Licence already registered: explain |
| 3 | **Verification** `/doctor/profile` (the same page) | Council, year, upload licence, degree, government ID; save draft; submit | `/doctors/me/verification-requests`, `POST /files/uploads` → PUT → `complete` | Wrong file type or too large: rejected before upload. Rejected request: reason shown, start a new one. Until approved, a banner explains that patients can't find the doctor yet |
| 4 | **Schedule** `/doctor/schedule` | Weekly templates (weekday, hours, slot length, buffer), a single day in bulk, single slots, the next 14 days at a glance | `/availability/templates`, `/availability/bulk`, `/availability/mine` | Overlap or booked slot: the API's reason inline |
| 5 | **Today** `/doctor` | Today's consultations in order, the next one highlighted, `In progress` once both parties are in the call (the API does not say who alone has joined), verification state, earnings this month | `GET /bookings/my-bookings`, `GET /doctors/me/earnings/summary` | Nothing today: next upcoming day |
| 6 | **New bookings** | Recently booked consultations (no accept/decline: paid bookings are confirmed) | notifications + `my-bookings` | — |
| 7 | **Patient** (from a consultation) | Intake answers, past consultations with this doctor | `GET /consultations/:id/intake`, `GET /doctors/me/patients/:id/history` | No intake: says so |
| 8 | **Consultation room** | Call, chat, attachments, notes (autosave), start / complete / no-show | `room-token`, chat, `PATCH …/notes`, `PATCH …/status` | `CONCURRENCY_CONFLICT`: reload and show the current state |
| 9 | **Write prescription** | Diagnosis, medicines with autocomplete (dose, frequency, duration), advice; preview | `GET /medicines?q=`, `POST /prescriptions` | Validation inline |
| 10 | **Amend** (7 days, latest version) | Reason required | `POST /prescriptions/:id/amendments` | Window closed: read-only |
| 11 | **Earnings** `/doctor/earnings` | Summary, chart, ledger, payouts | `/doctors/me/earnings*`, `/doctors/me/payouts` | — |

## 3. Admin

| # | Screen | What happens | API | Failure and recovery |
|---|---|---|---|---|
| 1 | **Sign in** with MFA | Password, then the 6-digit code (or a recovery code); first time: enrol with QR code and save recovery codes | `/auth/login`, `/auth/mfa/login`, `/auth/mfa/setup`, `/auth/mfa/verify` | `MFA_REQUIRED` anywhere: back to enrolment |
| 2 | **Overview** `/admin` | Totals, revenue and bookings over time, pending verifications, open disputes | `GET /admin/analytics`, `GET /admin/analytics/timeseries` | — |
| 3 | **Verification queue** `/admin/verifications` | Submitted requests, oldest first | `GET /admin/verification-requests?status=SUBMITTED` | Empty: "Nothing to review" |
| 4 | **Verification detail** | Doctor, licence, documents (opened through short-lived download links), approve with note or reject with reason | `GET /admin/verification-requests/:id`, `/files/:id/download`, approve, reject | Already decided by another admin: shows the decision |
| 5 | **Doctors** `/admin/doctors` | Verified filter, search, revoke with reason | `/admin/doctors`, `/admin/doctors/:id/revoke-verification` | — |
| 6 | **Users** `/admin/users` (patients via role filter) | Activate, deactivate, unlock, reset MFA (needs the admin's own code), each with a reason | `/admin/users*` | — |
| 7 | **Appointments** `/admin/appointments` | Filter by status, doctor, patient, dates | `GET /admin/bookings` | — |
| 8 | **Payments** `/admin/payments` | Payments, refund (amount, reason), disputes, payout balances and recording a payout | `/admin/payments*`, `/admin/disputes*`, `/admin/payouts*` | `PAYOUT_MISMATCH`: shows the new balance |
| 9 | **Reviews** `/admin/reviews` | Hide with reason, unhide | `/admin/reviews*` | — |
| 10 | **Audit log** `/admin/audit` | Filters, details, CSV export of a date range (at most 366 days) | `/admin/audit-logs`, `/admin/audit-logs/export` | Rate limited: countdown |
| 11 | **System status** `/admin/system` | API and dependency health; where settings live | `/healthz`, `/readyz` | Not ready: which dependency |

## 4. Rules every journey follows

- Loading: skeletons shaped like the content, never a blank page or a full-screen spinner.
- Empty: says why it is empty and offers the next action.
- Errors: plain language from `detail`, the action that failed can be retried, nothing the user typed is lost.
- Success: a short toast for small actions; a page for milestones (booked, paid, prescription sent).
- Destructive or irreversible actions (cancel, reject, deactivate, refund, revoke) use a confirmation dialog that names the consequence and asks for the reason the API requires.
- Every page can be reached by URL, and back returns to where the user was (filters live in the URL).
