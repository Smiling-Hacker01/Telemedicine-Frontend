# API Integration Map

Every backend endpoint, who may call it, and the screen that uses it. Generated from the backend's `docs/api/openapi.json` (119 operations, not counting the health and metrics endpoints); roles are taken from the backend's route guards, not guessed. Paths are relative to `/api/v1`. A `?` marks an optional field.

## How the frontend calls the API

- **Through the frontend's own server.** Browser code calls `/api/backend/<path>` on the Next.js app. The route handler there attaches the access token from the httpOnly session cookie, forwards the request to `API_BASE_URL/api/v1/<path>`, refreshes the session once (serialized) on `401`, and streams the answer back. The browser never sees a token. Server components call the same client directly on the server.
- **Types** come from the backend contract: `npm run api:types` runs `openapi-typescript` over the backend's committed `openapi.json` and writes `src/lib/api/schema.d.ts`. The one API client (`src/lib/api/client.ts`) is typed against it, so a renamed field breaks the build, not the page.
- **Responses** are unwrapped once: the client returns `data` (and `meta` for lists). Errors become an `ApiError` with `status`, `errorCode`, `detail` and field `errors`, which forms map onto their fields.
- **Idempotency:** booking, rescheduling and admin money actions send an `Idempotency-Key` generated once per user intent (kept across retries of that intent).
- **Not through the proxy:** file bytes go straight to storage with the presigned URL; video uses the LiveKit URL and token from `room-token`; chat opens the WebSocket at `NEXT_PUBLIC_WS_BASE_URL/ws/consultations/:id?ticket=…` after the proxy fetched a one-time ticket. None of these carry the session token.
- **Server-to-server endpoints** (`/payments/webhook`, `/webhooks/livekit`) and `/auth/refresh-token` / `/auth/logout` are never called from the browser; the last two only from the session layer.

## Deep links the backend sends in emails

| Link | Frontend route | Behaviour |
|---|---|---|
| `/verify-email?token=…` | `app/(auth)/verify-email` | Posts the token, shows the result, offers to resend when expired |
| `/reset-password?token=…` | `app/(auth)/reset-password` | New-password form; signs every session out (backend behaviour) |
| `/bookings/:id` | redirects by role to the appointment page | Signs in first if needed, then returns |
| `/consultations/:id` | redirects by role to the consultation room | Same |

## Error codes the UI handles specially

| errorCode | Where | What the user sees |
|---|---|---|
| `MFA_REQUIRED` | any admin call | Sent to MFA enrolment |
| `SLOT_UNAVAILABLE` | booking, rescheduling | "This time was just taken", slot list refreshed |
| `DOCTOR_UNAVAILABLE` | booking | Doctor no longer bookable, back to search |
| `IDEMPOTENCY_IN_PROGRESS` | booking, money | Waits and retries the same key |
| `CONCURRENCY_CONFLICT` | status changes | Reloads the consultation and explains |
| `REVIEW_EXISTS`, `REVIEW_EDIT_WINDOW_CLOSED`, `REVIEW_HIDDEN`, `REVIEW_NOT_ALLOWED` | reviews | Specific message; edit offered when allowed |
| `PAYOUT_MISMATCH` | admin payouts | Shows the current balance from the reply |
| `429` with `retry-after` | login, reset, resend, export | "Try again in N seconds" with a countdown |
| `400` with `errors` | every form | Messages under the fields |

## Endpoints by area

### Authentication and account

| Method | Path | Role | Screen | Query | Body | Success |
|---|---|---|---|---|---|---|
| POST | `/auth/register` | Public | Sign up, sign in, MFA step, forgot / reset password, verify email |  | email, password, role?, firstName, lastName, phone? | 201 user, tokens |
| POST | `/auth/login` | Public | Sign up, sign in, MFA step, forgot / reset password, verify email |  | email, password | 200 mfaRequired, mfaTicket, user |
| POST | `/auth/refresh-token` | BFF only | Session handling in the server proxy (never called by the browser) |  | refreshToken | 200 tokens |
| POST | `/auth/logout` | BFF only | Session handling in the server proxy (never called by the browser) |  | refreshToken | 204 |
| POST | `/auth/mfa/login` | Public | Sign up, sign in, MFA step, forgot / reset password, verify email |  | mfaTicket, totpToken | 200 user, tokens |
| POST | `/auth/mfa/recovery-login` | Public | Sign up, sign in, MFA step, forgot / reset password, verify email |  | mfaTicket, recoveryCode | 200 user, tokens, remainingRecoveryCodes |
| POST | `/auth/verify-email` | Public | Sign up, sign in, MFA step, forgot / reset password, verify email |  | token | 200 emailVerified |
| POST | `/auth/forgot-password` | Public | Sign up, sign in, MFA step, forgot / reset password, verify email |  | email | 202 |
| POST | `/auth/reset-password` | Public | Sign up, sign in, MFA step, forgot / reset password, verify email |  | token, newPassword | 200 |
| POST | `/auth/verify-email/resend` | Signed in | Account settings: password, MFA, sign out everywhere, session user |  |  | 202 sent |
| POST | `/auth/change-password` | Signed in | Account settings: password, MFA, sign out everywhere, session user |  | currentPassword, newPassword | 200 tokens |
| GET | `/auth/me` | Signed in | Account settings: password, MFA, sign out everywhere, session user |  |  | 200 Me |
| POST | `/auth/mfa/setup` | Signed in | Account settings: password, MFA, sign out everywhere, session user |  | totpToken? | 200 secret, uri |
| POST | `/auth/mfa/verify` | Signed in | Account settings: password, MFA, sign out everywhere, session user |  | token | 200 mfaEnabled, recoveryCodes, tokens |
| POST | `/auth/mfa/disable` | Signed in | Account settings: password, MFA, sign out everywhere, session user |  | password, totpToken | 200 mfaEnabled |
| POST | `/auth/logout-all` | Signed in | Account settings: password, MFA, sign out everywhere, session user |  |  | 204 |

### Discovery

| Method | Path | Role | Screen | Query | Body | Success |
|---|---|---|---|---|---|---|
| GET | `/doctors/{id}` | Public | Doctor profile |  |  | 200 doctor |
| GET | `/doctors/{id}/reviews` | Public | Doctor profile: reviews | page?, limit? |  | 200 page of [PublicReview] |
| GET | `/search/doctors` | Public | Find a doctor (search, filters, specialty chips) | query?, specialty?, minFee?, maxFee?, minRating?, minExperience?, availableDate?, tz?, page?, limit?, sortBy? |  | 200 page of [DoctorSearchCard] |
| GET | `/specialties/` | Public | Find a doctor (search, filters, specialty chips) |  |  | 200 specialties |

### Doctor profile and verification

| Method | Path | Role | Screen | Query | Body | Success |
|---|---|---|---|---|---|---|
| POST | `/doctors/profile` | Doctor | Doctor onboarding and professional profile |  | licenseNumber, specialties, experienceYears, consultationFee, bio? | 201 doctor |
| GET | `/doctors/me/profile` | Doctor | Doctor onboarding and professional profile |  |  | 200 doctor |
| PATCH | `/doctors/me/profile` | Doctor | Doctor onboarding and professional profile |  | licenseNumber?, specialties?, experienceYears?, consultationFee?, bio? | 200 doctor |
| POST | `/doctors/me/verification-requests` | Doctor | Verification status and request (with document upload) |  | registrationCouncil?, registrationYear?, licenseFileId?, degreeFileId?, governmentIdFileId? | 201 request |
| GET | `/doctors/me/verification-requests` | Doctor | Verification status and request (with document upload) |  |  | 200 requests |
| GET | `/doctors/me/verification-requests/{id}` | Doctor | Verification status and request (with document upload) |  |  | 200 request |
| PATCH | `/doctors/me/verification-requests/{id}` | Doctor | Verification status and request (with document upload) |  | registrationCouncil?, registrationYear?, licenseFileId?, degreeFileId?, governmentIdFileId? | 200 request |
| POST | `/doctors/me/verification-requests/{id}/submit` | Doctor | Verification status and request (with document upload) |  |  | 200 request |

### Consultations

| Method | Path | Role | Screen | Query | Body | Success |
|---|---|---|---|---|---|---|
| GET | `/doctors/me/patients/{patientId}/history` | Doctor | Patient details: history with this doctor | page?, limit? |  | 200 page of [Consultation] |
| GET | `/consultations/{id}` | Patient / Doctor (party) | Consultation room: call, chat, attachments (deep link /consultations/:id) |  |  | 200 consultation |
| PATCH | `/consultations/{id}/status` | Doctor (admin override for status) | Consultation room: start, complete, no-show, clinical notes |  | status, cancellationReason?, overrideReason? | 200 consultation |
| PATCH | `/consultations/{id}/notes` | Doctor (admin override for status) | Consultation room: start, complete, no-show, clinical notes |  | clinicalNotes | 200 consultation |
| POST | `/consultations/{id}/room-token` | Patient / Doctor (party) | Consultation room: call, chat, attachments (deep link /consultations/:id) |  |  | 200 room |
| POST | `/consultations/{id}/chat-ticket` | Patient / Doctor (party) | Consultation room: call, chat, attachments (deep link /consultations/:id) |  |  | 201 ChatTicket |
| GET | `/consultations/{id}/messages` | Patient / Doctor (party) | Consultation room: call, chat, attachments (deep link /consultations/:id) | before?, after?, limit? |  | 200 messages, hasMore |
| POST | `/consultations/{id}/messages` | Patient / Doctor (party) | Consultation room: call, chat, attachments (deep link /consultations/:id) |  | clientMessageId, body | 200 message |
| POST | `/consultations/{id}/attachments` | Patient / Doctor (party) | Consultation room: call, chat, attachments (deep link /consultations/:id) |  | fileId | 200 attachment |
| GET | `/consultations/{id}/attachments` | Patient / Doctor (party) | Consultation room: call, chat, attachments (deep link /consultations/:id) |  |  | 200 attachments |
| GET | `/consultations/{id}/attachments/{attachmentId}/download` | Patient / Doctor (party) | Consultation room: call, chat, attachments (deep link /consultations/:id) |  |  | 200 download |
| POST | `/consultations/{id}/intake` | Patient | Pre-visit intake form |  | symptoms, duration, currentMedicines, allergies, notes? | 201 intake |
| GET | `/consultations/{id}/intake` | Patient / Doctor | Intake summary in the consultation |  |  | 200 intake |

### Payments and money

| Method | Path | Role | Screen | Query | Body | Success |
|---|---|---|---|---|---|---|
| GET | `/doctors/me/earnings` | Doctor | Earnings and payouts | page?, limit?, status? |  | 200 page of [LedgerEntry] |
| GET | `/doctors/me/earnings/summary` | Doctor | Earnings and payouts |  |  | 200 earnings |
| GET | `/doctors/me/payouts` | Doctor | Earnings and payouts | page?, limit? |  | 200 page of [Payout] |
| GET | `/doctors/me/earnings/timeseries` | Doctor | Earnings and payouts | from, to, interval?, timeZone? |  | 200 series |
| POST | `/payments/initiate` | Patient | Checkout, payment status, payment history, invoice |  | consultationId | 200 InitiatedPayment |
| GET | `/payments/consultation/{consultationId}` | Patient | Checkout, payment status, payment history, invoice |  |  | 200 payment |
| GET | `/payments/my` | Patient | Checkout, payment status, payment history, invoice | page?, limit?, status? |  | 200 page of [PaymentRecord] |
| GET | `/payments/consultation/{consultationId}/invoice` | Patient | Checkout, payment status, payment history, invoice |  |  | 200 invoice |
| POST | `/payments/sandbox/{id}/complete` | Patient (development only) | Checkout with the mock provider |  | outcome, failureReason? | 200 no content |

### Reviews

| Method | Path | Role | Screen | Query | Body | Success |
|---|---|---|---|---|---|---|
| GET | `/consultations/{id}/review` | Patient | Appointment details: the review, or "Write a review" |  |  | 200 review or null |
| POST | `/consultations/{id}/review` | Patient | Appointment details: write a review |  | rating, comment? | 201 review |
| PATCH | `/reviews/{id}` | Patient | My reviews; edit within 7 days |  | rating?, comment? | 200 review |
| GET | `/reviews/mine` | Patient | My reviews; edit within 7 days | page?, limit? |  | 200 page of [MyReview] |

### Notifications

| Method | Path | Role | Screen | Query | Body | Success |
|---|---|---|---|---|---|---|
| GET | `/notifications/` | Signed in | Notification bell, inbox, notification settings | page?, limit?, unread? |  | 200 page of [Notification] |
| GET | `/notifications/unread-count` | Signed in | Notification bell, inbox, notification settings |  |  | 200 unread |
| POST | `/notifications/{id}/read` | Signed in | Notification bell, inbox, notification settings |  |  | 200 notification |
| POST | `/notifications/read-all` | Signed in | Notification bell, inbox, notification settings |  |  | 200 marked |
| GET | `/notifications/preferences` | Signed in | Notification bell, inbox, notification settings |  |  | 200 preferences |
| PATCH | `/notifications/preferences` | Signed in | Notification bell, inbox, notification settings |  | bookingEmail?, paymentEmail?, reminderEmail?, reminderSms?, timeZone? | 200 preferences |

### Availability

| Method | Path | Role | Screen | Query | Body | Success |
|---|---|---|---|---|---|---|
| GET | `/availability/` | Public | Doctor profile slot picker (verified doctors only) | doctorId?, startDate?, endDate?, status?, tz?, page?, limit? |  | 200 page of [Slot] |
| GET | `/availability/mine` | Doctor | Doctor schedule: the next two weeks, verified or not | startDate?, endDate?, status?, tz?, page?, limit? |  | 200 page of [Slot] |
| POST | `/availability/` | Doctor | Doctor schedule: slots, bulk day, weekly templates |  | startTime, endTime | 201 slot |
| POST | `/availability/bulk` | Doctor | Doctor schedule: slots, bulk day, weekly templates |  | date, startHour, endHour, slotDurationMinutes?, bufferMinutes?, timezone? | 201 created, reactivated, skipped, slots |
| DELETE | `/availability/{id}` | Doctor | Doctor schedule: slots, bulk day, weekly templates |  |  | 200 slot |
| GET | `/availability/templates` | Doctor | Doctor schedule: slots, bulk day, weekly templates |  |  | 200 templates |
| POST | `/availability/templates` | Doctor | Doctor schedule: slots, bulk day, weekly templates |  | weekday, startTime, endTime, slotDurationMinutes?, bufferMinutes?, timezone?, effectiveFrom?, effectiveTo? | 201 template, slots |
| PATCH | `/availability/templates/{id}` | Doctor | Doctor schedule: slots, bulk day, weekly templates |  | weekday?, startTime?, endTime?, slotDurationMinutes?, bufferMinutes?, timezone?, effectiveFrom?, effectiveTo? | 200 template, slots |
| DELETE | `/availability/templates/{id}` | Doctor | Doctor schedule: slots, bulk day, weekly templates |  |  | 200 template, slots |

### Bookings

| Method | Path | Role | Screen | Query | Body | Success |
|---|---|---|---|---|---|---|
| POST | `/bookings/` | Patient | Book appointment (slot picker → confirm) |  | slotId, consultationType?, notes? | 201 consultation |
| GET | `/bookings/my-bookings` | Patient / Doctor | Dashboards, upcoming and past appointments, doctor schedule | page?, limit?, status? |  | 200 page of [Consultation] |
| GET | `/bookings/{id}` | Signed in (party) | Appointment details (email deep link /bookings/:id) |  |  | 200 consultation |
| GET | `/bookings/by-reference/{reference}` | Signed in (party) | Appointment details (email deep link /bookings/:id) |  |  | 200 consultation |
| POST | `/bookings/{id}/reschedule` | Patient | Appointment details: reschedule |  | newSlotId | 200 consultation |
| POST | `/bookings/{id}/cancel` | Patient / Doctor | Appointment details: cancel with reason |  | cancellationReason | 200 consultation |

### Server to server

| Method | Path | Role | Screen | Query | Body | Success |
|---|---|---|---|---|---|---|
| POST | `/webhooks/livekit` | Server to server | Not used by the frontend |  |  | 200 |
| POST | `/payments/webhook` | Server to server | Not used by the frontend |  |  | 200 |

### Prescriptions

| Method | Path | Role | Screen | Query | Body | Success |
|---|---|---|---|---|---|---|
| POST | `/prescriptions/` | Doctor | Write and amend prescriptions; medicine autocomplete |  | consultationId, diagnosis, medications, advice? | 201 prescription |
| POST | `/prescriptions/{id}/amendments` | Doctor | Write and amend prescriptions; medicine autocomplete |  | diagnosis, medications, advice?, reason | 201 prescription |
| GET | `/prescriptions/my` | Patient | My prescriptions | page?, limit? |  | 200 page of [PrescriptionEntry] |
| GET | `/prescriptions/{id}/pdf` | Patient / Doctor (party) | Prescription details and PDF |  |  | 200 |
| GET | `/prescriptions/verify/{id}/{signatureDigest}` | Public | Prescription check page (QR code target) |  |  | 200 verification |
| GET | `/prescriptions/consultation/{consultationId}` | Patient / Doctor (party) | Prescription details and PDF |  |  | 200 prescription, history |
| GET | `/medicines/` | Doctor | Write and amend prescriptions; medicine autocomplete | q, system?, limit? |  | 200 medicines |

### Files

| Method | Path | Role | Screen | Query | Body | Success |
|---|---|---|---|---|---|---|
| POST | `/files/uploads` | Patient / Doctor / Admin | Uploads (verification documents, attachments) and downloads |  | purpose, filename, contentType, sizeBytes | 201 file, upload |
| POST | `/files/{id}/complete` | Patient / Doctor / Admin | Uploads (verification documents, attachments) and downloads |  |  | 200 file |
| GET | `/files/{id}` | Patient / Doctor / Admin | Uploads (verification documents, attachments) and downloads |  |  | 200 file |
| GET | `/files/{id}/download` | Patient / Doctor / Admin | Uploads (verification documents, attachments) and downloads |  |  | 200 download |

### Patient profile

| Method | Path | Role | Screen | Query | Body | Success |
|---|---|---|---|---|---|---|
| GET | `/patients/me/profile` | Patient | Patient profile and profile editing |  |  | 200 profile |
| PATCH | `/patients/me/profile` | Patient | Patient profile and profile editing |  | firstName?, lastName?, phone?, dateOfBirth?, gender?, bloodGroup?, address?, emergencyContactName?, emergencyContactPhone? | 200 profile |

### Admin

| Method | Path | Role | Screen | Query | Body | Success |
|---|---|---|---|---|---|---|
| GET | `/admin/payments` | Admin (MFA) | Payments monitoring, refunds, disputes, payouts | page?, limit?, status?, patientId?, doctorId?, from?, to? |  | 200 page of [AdminPaymentRecord] |
| POST | `/admin/payments/{id}/refund` | Admin (MFA) | Payments monitoring, refunds, disputes, payouts |  | amount?, reason | 202 refund |
| GET | `/admin/disputes` | Admin (MFA) | Payments monitoring, refunds, disputes, payouts | page?, limit?, status?, paymentId? |  | 200 page of [Dispute] |
| POST | `/admin/payments/{id}/disputes` | Admin (MFA) | Payments monitoring, refunds, disputes, payouts |  | amount, reason, respondBy? | 201 dispute |
| PATCH | `/admin/disputes/{id}` | Admin (MFA) | Payments monitoring, refunds, disputes, payouts |  | status?, note? | 200 dispute |
| GET | `/admin/payouts/balances` | Admin (MFA) | Payments monitoring, refunds, disputes, payouts | page?, limit? |  | 200 page of [DoctorBalance] |
| GET | `/admin/payouts` | Admin (MFA) | Payments monitoring, refunds, disputes, payouts | page?, limit?, doctorId? |  | 200 page of [Payout] |
| POST | `/admin/payouts` | Admin (MFA) | Payments monitoring, refunds, disputes, payouts |  | doctorId, amount, reference | 201 payout |
| GET | `/admin/reviews` | Admin (MFA) | Review moderation | page?, limit?, hidden?, doctorId?, rating? |  | 200 page of [AdminReview] |
| POST | `/admin/reviews/{id}/hide` | Admin (MFA) | Review moderation |  | reason | 200 review |
| POST | `/admin/reviews/{id}/unhide` | Admin (MFA) | Review moderation |  |  | 200 review |
| GET | `/admin/analytics/timeseries` | Admin (MFA) | Overview, reports, audit log and CSV export | from, to, interval?, timeZone? |  | 200 series |
| GET | `/admin/audit-logs/export` | Admin (MFA) | Overview, reports, audit log and CSV export | from, to, outcome?, action?, resourceType?, actorId? |  | 200 |
| GET | `/admin/analytics` | Admin (MFA) | Overview, reports, audit log and CSV export |  |  | 200 Dashboard |
| GET | `/admin/audit-logs` | Admin (MFA) | Overview, reports, audit log and CSV export | page?, limit?, action?, resourceType?, actorId?, outcome?, from?, to? |  | 200 page of [AuditLog] |
| GET | `/admin/doctors` | Admin (MFA) | Doctors, verification queue and decisions | page?, limit?, verified?, q? |  | 200 page of [AdminDoctor] |
| GET | `/admin/bookings` | Admin (MFA) | Appointment monitoring | page?, limit?, status?, doctorId?, patientId?, from?, to? |  | 200 page of [ConsultationSummary] |
| GET | `/admin/doctors/{id}` | Admin (MFA) | Doctors, verification queue and decisions |  |  | 200 doctor |
| GET | `/admin/verification-requests` | Admin (MFA) | Doctors, verification queue and decisions | page?, limit?, status?, doctorId? |  | 200 page of [id, doctorId, status, registrationCouncil, registrationYear, licenseNumber, licenseFile, degreeFile, governmentIdFile, submittedAt, reviewedAt, rejectionReason, createdAt, updatedAt, reviewedById, doctor] |
| GET | `/admin/verification-requests/{id}` | Admin (MFA) | Doctors, verification queue and decisions |  |  | 200 request |
| POST | `/admin/verification-requests/{id}/approve` | Admin (MFA) | Doctors, verification queue and decisions |  | note? | 200 request |
| POST | `/admin/verification-requests/{id}/reject` | Admin (MFA) | Doctors, verification queue and decisions |  | reason | 200 request |
| POST | `/admin/doctors/{id}/revoke-verification` | Admin (MFA) | Doctors, verification queue and decisions |  | reason | 200 doctor |
| GET | `/admin/users` | Admin (MFA) | Users and patients: activate, deactivate, unlock, reset MFA | page?, limit?, q?, role?, active?, locked?, emailVerified? |  | 200 page of [id, email, role, firstName, lastName, isActive, emailVerified, mfaEnabled, failedLoginAttempts, locked, lockedUntil, doctorId, doctorVerified, createdAt, updatedAt] |
| GET | `/admin/users/{id}` | Admin (MFA) | Users and patients: activate, deactivate, unlock, reset MFA |  |  | 200 user |
| POST | `/admin/users/{id}/deactivate` | Admin (MFA) | Users and patients: activate, deactivate, unlock, reset MFA |  | reason | 200 user |
| POST | `/admin/users/{id}/activate` | Admin (MFA) | Users and patients: activate, deactivate, unlock, reset MFA |  | reason | 200 user |
| POST | `/admin/users/{id}/unlock` | Admin (MFA) | Users and patients: activate, deactivate, unlock, reset MFA |  | reason | 200 user |
| POST | `/admin/users/{id}/reset-mfa` | Admin (MFA) | Users and patients: activate, deactivate, unlock, reset MFA |  | reason, totpToken | 200 user |

## Not available in the API

See [RESEARCH.md §1.6](RESEARCH.md#16-what-the-backend-does-not-support-no-fake-ui-for-these) for how each is handled: doctor accept/decline, a doctor-wide prescription list, editable system settings, avatars, admin-created users, account deletion, real SMS, clinic locations, push notifications, chat read receipts, call recordings.

Limits in what the API returns (as opposed to features it lacks) are in [API_GAPS.md](API_GAPS.md).
