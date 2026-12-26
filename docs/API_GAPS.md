# API Gaps

Places where the backend's current contract limits the frontend. None is faked in the UI; each entry says what the UI does today and what would remove the limit. The backend was not changed for any of them.

Features the backend doesn't offer at all (doctor accept/decline, avatars, account deletion and so on) are listed in [RESEARCH.md §1.6](RESEARCH.md#16-what-the-backend-does-not-support-no-fake-ui-for-these).

| # | Area | What the API does | Effect on the UI | What the UI does | What would fix it |
|---|---|---|---|---|---|
| 1 | Schedule | `GET /availability` lists only verified doctors' slots, including when the doctor asks for their own. | An unverified doctor can add open times but can't see them. | The calendar shows a notice explaining that open times appear once the profile is verified. Weekly hours (templates) are listed normally. | Let a doctor list their own slots whatever their verification state (for example `GET /doctors/me/availability`). |
| 2 | Consultations | `SCHEDULED → IN_PROGRESS` has no time window: a doctor can start a consultation days early. | Starting early would open the room and change the status before the patient expects it. | "Start consultation" shows only while the room is open (10 minutes before the start until the booked end), the same window the API uses for joining. | Enforce the open window on the start transition as well. |
| 3 | Reviews | There is no way to fetch "my review of consultation X". | The appointment page needs it to show "Write a review" or the existing review. | Pages through `GET /reviews/mine` (50 at a time, at most 20 pages) and picks the match. | `GET /consultations/{id}/review`, or a `consultationId` filter on `/reviews/mine`. |
| 4 | Bookings | Booking references still start with `AMR-` (`bookings.repository.ts`, and the pattern in `bookings.schemas.ts`), left over from the old name. | Patients see `AMR-…` on bookings, invoices and emails. | Shows the reference as the API gives it. | Change the prefix (and the pattern that validates it) to the new brand's. Existing references stay valid only if the pattern accepts both. |
| 5 | Doctor profile | `GET /doctors/me/profile` answers `404 NOT_FOUND` when the doctor has no profile yet, the same code as a missing resource. | The UI can't tell "not set up yet" from a real error by code. | Treats any 404 on this route as "no profile yet" and shows the set-up form. | A specific code such as `DOCTOR_PROFILE_REQUIRED` (already used elsewhere), or `200` with `null`. |
| 6 | Admin payments | The admin payment record includes refunds but not disputes, and no "available to refund" figure. | The refund and dispute dialogs can't count open disputes when showing what is left. | Subtracts settled and in-flight refunds (paise-exact, as the API does) and relies on the API's message when an open dispute lowers the limit further. | Add `disputes` (or `available`) to `AdminPaymentRecord`. |
| 7 | Admin overview | `completionRate` is a formatted string (`"50.00%"`), not a number. | The UI has to parse a display string. | Parses the documented `NN.NN%` form and shows "—" for anything else. | Send a number (a ratio or a percentage) and leave formatting to clients. |

## Behaviour worth knowing (not gaps)

- **Mock refunds stay pending.** With `PAYMENT_PROVIDER=mock`, a refund stays `PENDING` until the sandbox sends a `refund.processed` webhook, as a real provider would. The admin payments list shows it as "refund in progress" until then.
- **Admin routes need an MFA-verified token.** Every `/admin/*` route answers `MFA_REQUIRED` until the session passed two-step sign-in; enrolling (`POST /auth/mfa/verify`) returns new tokens that are verified. The frontend locks the admin area to `/admin/security` until then (ADR-8).
