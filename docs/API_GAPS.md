# API Gaps

Places where the backend's contract limits the frontend.

**None remain.** Every gap found while building the frontend was fixed in the backend, and the UI's workarounds were removed:

| Area | Was | Now |
|---|---|---|
| Bookings | References started with `AMR-`, the old name. | They start with `DVT-`. |
| Doctor profile | `GET /doctors/me/profile` answered a generic `404 NOT_FOUND` before the doctor created a profile. | `404 DOCTOR_PROFILE_REQUIRED`, as on every other doctor-only route. |
| Admin overview | `completionRate` was a display string (`"50.00%"`). | A plain percentage (`"50.00"`), like every other rate. |
| Schedule | `GET /availability` listed only verified doctors' slots, so an unverified doctor could not see the open times they added. | `GET /availability/mine` lists a doctor's own slots whatever their verification state. |
| Consultations | A doctor could start a consultation days early. | Starting follows the joining window (10 minutes before the start until the booked end): `409 CONSULTATION_NOT_OPEN` otherwise. |
| Reviews | No way to fetch "my review of consultation X"; the UI paged through `/reviews/mine`. | `GET /consultations/{id}/review` returns it, or `null`. |
| Admin payments | The record carried refunds but not disputes, or what was left to refund. | It carries `disputes` and `funds` (returned, refunding, disputed, available), worked out by the rule the refund and dispute endpoints enforce. |

If another gap turns up, list it above this table: what the API does, what the UI does meanwhile, and what would fix it.

Features the backend doesn't offer at all (doctor accept/decline, avatars, account deletion and so on) are listed in [RESEARCH.md §1.6](RESEARCH.md#16-what-the-backend-does-not-support-no-fake-ui-for-these).

## Behaviour worth knowing (not gaps)

- **Mock refunds stay pending.** With `PAYMENT_PROVIDER=mock`, a refund stays `PENDING` until the sandbox sends a `refund.processed` webhook, as a real provider would. The admin payments list shows it as "refund in progress" until then.
- **Admin routes need an MFA-verified token.** Every `/admin/*` route answers `MFA_REQUIRED` until the session passed two-step sign-in; enrolling (`POST /auth/mfa/verify`) returns new tokens that are verified. The frontend locks the admin area to `/admin/security` until then (ADR-8).
