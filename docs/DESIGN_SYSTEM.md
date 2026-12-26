# Design System

The visual and interaction language of Divish Telemedicine. The aim is calm, trustworthy and precise: a clinical tool that respects the patient's anxiety and the doctor's time. Tokens are CSS variables in `src/app/globals.css` and exposed to Tailwind; components live in `src/components/ui` (primitives) and `src/components/shared`.

## 1. Principles

1. **Clarity over decoration.** Every element answers a question the user has right now ("when is my appointment?", "who is next?"). No ornamental gradients, glass or floating shapes.
2. **One primary action per view.** It is the only filled button in its area; everything else is secondary or a link.
3. **Honest states.** Loading looks like the content it will become; empty explains why; errors say what happened and how to recover. Nothing pretends to work.
4. **Time and money are exact.** Times always show the time zone when it can differ from the viewer's; money always shows the currency; numbers use tabular figures.
5. **Same language, different density.** Patients get room and guidance, doctors get focus and speed, admins get density and filters, all from one token set.

## 2. Colour

Measured contrast (WCAG 2.x) is listed for every text pairing; all body text is ≥ 4.5:1, large text and control boundaries ≥ 3:1.

### 2.1 Neutrals (warm, slightly green, so the primary feels native)

| Token | Hex | Use | Contrast |
|---|---|---|---|
| `canvas` | `#F7F6F2` | Page background | — |
| `surface` | `#FFFFFF` | Cards, panels, inputs | — |
| `surface-muted` | `#F0EEE8` | Table headers, quiet sections | — |
| `border` | `#E0DCD3` | Dividers, card edges | decorative |
| `border-strong` | `#7E8782` | Input and checkbox boundaries | 3.70 on surface, 3.42 on canvas |
| `ink` | `#17211F` | Primary text, headings | 15.25 on canvas |
| `ink-secondary` | `#47524F` | Supporting text | 7.50 on canvas |
| `ink-tertiary` | `#66716D` | Hints, timestamps, placeholders | 4.68 on canvas, 5.06 on surface |

### 2.2 Brand

| Token | Hex | Use | Contrast |
|---|---|---|---|
| `primary` | `#0E5A52` | Primary buttons, links, focus ring, active nav | white on it 8.07; it on canvas 7.46 |
| `primary-hover` | `#0B4A43` | Hover / pressed | — |
| `primary-tint` | `#E4F0EC` | Selected rows, active chips, highlights | primary text on it 6.91 |

A deep teal-green: medical without the hospital-blue cliché, and calm enough to carry a whole interface. It is used sparingly; most of the screen is neutral.

### 2.3 Status (text colour on its tint)

| Token | Text | Tint | Contrast | Meaning |
|---|---|---|---|---|
| `success` | `#1D6B40` | `#E6F2EA` | 5.65 | Paid, completed, verified, approved |
| `warning` | `#8A4B08` | `#FBF0DF` | 6.03 | Awaiting payment, pending review, expiring |
| `danger` | `#B42318` | `#FBE9E7` | 5.61 | Cancelled, failed, rejected, destructive buttons (white on it 6.57) |
| `info` | `#1F5294` | `#E8EFF8` | 6.73 | Scheduled, in progress, informational notices |

Status is never colour alone: every badge has a word ("Paid", "Awaiting payment") and, in tables, an icon.

### 2.4 Status mapping

| Consultation | Badge | Payment | Badge |
|---|---|---|---|
| `PENDING_PAYMENT` | warning "Awaiting payment" | `INITIATED`, `PENDING` | warning "Processing" |
| `SCHEDULED` | info "Scheduled" | `SUCCESS` | success "Paid" |
| `IN_PROGRESS` | info "In progress" (pulsing dot, reduced-motion aware) | `FAILED` | danger "Failed" |
| `COMPLETED` | success "Completed" | `REFUND_PENDING` | warning "Refund pending" |
| `CANCELLED` | neutral "Cancelled" | `REFUNDED` | neutral "Refunded" |
| `NO_SHOW` | danger "Missed" | | |

## 3. Typography

- **IBM Plex Sans** for everything (loaded with `next/font`, self-hosted, `display: swap`). It is technical and humane at once, has true tabular figures, and covers Latin well; it avoids the default-template look of Inter.
- **IBM Plex Mono** only for identifiers people read out or copy: booking references, invoice numbers, recovery codes.

| Token | Size / line height | Weight | Use |
|---|---|---|---|
| `display` | 30 / 36 | 600 | Public home hero only |
| `title-lg` | 24 / 32 | 600 | Page titles |
| `title` | 20 / 28 | 600 | Section titles |
| `subtitle` | 16 / 24 | 600 | Card titles, table group headers |
| `body` | 15 / 24 | 400 | Default text |
| `body-sm` | 14 / 20 | 400 | Tables, secondary text, admin default |
| `caption` | 12.5 / 16 | 500 | Labels, badges, timestamps |

Headings stay modest: hierarchy comes from weight and space, not size. Numbers in tables, prices and times use `font-variant-numeric: tabular-nums`.

## 4. Space, shape, depth

- **Spacing:** 4 px base: 4, 8, 12, 16, 20, 24, 32, 40, 56, 72. Card padding 20 (mobile 16); page gutters 16 / 24 / 32 by breakpoint; sections separated by 32–40.
- **Radius:** 6 px controls, 10 px cards and dialogs, full only for chips, badges and avatars. Never more than 12.
- **Elevation:** borders first. Shadows only on things that float: dropdowns and popovers `0 4px 16px rgb(23 33 31 / 0.08)`, dialogs and sheets `0 12px 32px rgb(23 33 31 / 0.12)`. Cards on the canvas use a border, not a shadow.
- **Layout widths:** reading content max 720 px; patient pages 1120 px; doctor and admin areas fluid with a 1440 px cap.

## 5. Motion

- 150 ms for hover and press, 200 ms for menus and toasts, 250 ms for sheets and dialogs; `cubic-bezier(0.2, 0, 0, 1)` in, a faster ease out.
- Movement explains a change of place (a sheet rises from where it was summoned, a step slides in its direction). Nothing loops except the live-call indicator and loading shimmer.
- `prefers-reduced-motion`: transitions become fades or nothing; the shimmer stops.
- **The home page is the exception.** It is the one place meant to impress, so it has more motion:
  - The hero's 3D scene: the Earth, tilted 23.4° and turning slowly with India in view first, with an atmosphere glow, and pills and a cross floating round it. It is built with three.js, loads only after the page is interactive, draws frames only while on screen, and holds still under reduced motion. The canvas is larger than its box and see-through, so nothing is cut off at an edge. A flat picture of the Earth shows first, and stays if WebGL is unavailable.
  - Floating cards, drifting background shapes and a marquee of real specialties.
  - Sections that rise in, and a product window that tilts upright as it scrolls into view. These use CSS scroll-driven animations, so they need no JavaScript; browsers without support simply show the content.
  - Cards that lean towards a mouse pointer (not touch).
  - Everything stops under `prefers-reduced-motion`. The portals keep the quiet rules above.

### 5.1 Decoration on every page

`components/shared/decor.tsx` holds the pieces that carry the home page's look to the rest of the app, in 2D:

- `Backdrop`: soft colour and a dot grid behind a section. Light for page headers, brand for dark panels.
- `CareOrbit`: a care emblem for brand-coloured panels. One icon in a glass disc with a heartbeat line, and small icon tiles turning on a dashed ring (they stay upright). The sign-in panel uses a heart, the patient banner a heart and the doctor banner a stethoscope, each with icons for what that person does here. The Earth stays on the home page only.
- `WelcomeBanner`: the brand-coloured greeting at the top of the patient and doctor dashboards.
- `PageGlow`: a wash of colour at the top of every portal page.

Every `PageHeader` is a banner on a light `Backdrop`. Soft shapes are radial gradients, never `blur()` filters: they look the same and cost far less to draw, which matters on low-end phones.

## 6. Iconography and imagery

- Lucide, 1.75 px stroke, 16 px inline / 20 px in buttons and nav. Icons support labels; an icon-only button always has an accessible name and a tooltip.
- The Earth texture is NASA's Blue Marble Next Generation with topography and bathymetry (public domain, via Wikimedia Commons), in `public/textures`. `earth-roughness.png` is derived from it so oceans shine and land doesn't.
- The home page's phone is an iPhone 15 drawn in CSS (`features/landing/components/iphone-frame.tsx`). Its screens are the app's own mobile pages captured at 393 points wide (the screen below the status bar is 393 × 798); a tall page scrolls slowly and back.
- Product imagery is real: screens of the app itself (in `public/images/product`), captured from a seeded test environment. Retake them when those screens change.
- No stock photography of doctors and no illustrated mascots. People are shown as **initials avatars** (tinted by a stable hash of the id, from a set of six muted tints that all pass contrast).
- Empty states use a single quiet line icon and a sentence, not an illustration.
- The logo: a wordmark "Divish" in Plex Sans 600 with a mark of two offset arcs forming a "d" and a pulse; one colour (primary or ink), no gradient.

## 7. Components

Primitives (in `components/ui`, built on Radix through shadcn): Button (primary, secondary, ghost, danger; sizes 36 / 40 / 44), Input, Textarea, Select, Combobox, Checkbox, Radio group, Switch, Label, Field (label + control + hint + error), Dialog, Sheet, Popover, Dropdown menu, Tabs, Tooltip, Badge, Avatar, Skeleton, Toast (Sonner), Table, Separator, Progress.

Shared (in `components/shared`):

| Component | Notes |
|---|---|
| `PageHeader` | Title, optional description, one primary action, breadcrumbs in admin |
| `EmptyState` / `ErrorState` | Icon, sentence, next action; error shows the correlation id |
| `StatusBadge` | From the mapping in §2.4 |
| `Money` | String amounts from the API, formatted with `Intl.NumberFormat("en-IN")`; never parsed to float for arithmetic |
| `DateTime` | Formats in the viewer's zone, adds the zone when it differs from the doctor's or the patient's |
| `DataTable` | Sorting and filters from the URL; turns into a stacked card list below 768 px |
| `ConfirmDialog` | Names the consequence; requires a reason when the API does |
| `FileUpload` | Type and size checked before upload, progress, retry, the three-step presigned flow |
| `Countdown` | Payment hold, call opening; announces changes politely to screen readers once a minute |
| `SlotGrid` | Day strip + time chips grouped by part of day; keyboard navigable as a grid |

## 8. Layout per role

| | Patient | Doctor | Admin |
|---|---|---|---|
| Navigation (desktop) | Top bar: Home, Find a doctor, Appointments, Prescriptions; bell; account menu | Left rail: Today, Schedule, Appointments, Patients, Prescriptions, Earnings; verification state in the rail footer | Left sidebar with groups (Overview; People; Clinical; Money; Trust & safety; System), collapsible |
| Navigation (mobile) | Bottom tab bar (4 items) + bell in the header | Bottom tab bar: Today, Schedule, Appointments, More | Header with a menu sheet; tables become cards |
| Density | `body` 15 px, generous cards | `body` 15 px, list-first, few cards | `body-sm` 14 px, tables, filters always visible |
| Home answers | My next appointment, find a doctor, recent visits, prescriptions, pending actions | Who's next today, today's list, schedule gaps, verification, earnings this month | What needs attention (verifications, disputes, failed payments), trends |

## 9. Responsive rules

Breakpoints: `sm` 640, `md` 768, `lg` 1024, `xl` 1280. Verified at 360, 390, 430, 768, 1024 and 1440 px.

- No horizontal scrolling of the page at any width; wide tables become cards under `md`.
- Touch targets 44 px on touch devices, 40 px with a pointer, never below 24 px (WCAG 2.5.8).
- Sheets replace dialogs and popovers on small screens; the slot grid scrolls days horizontally inside its own area with visible buttons (no drag needed).
- Sticky headers and the bottom bar reserve space with `scroll-padding` so focused fields are never hidden (WCAG 2.4.11).

## 10. Writing

- Plain, specific, kind: "Your appointment with Dr Ananya Iyer is confirmed for Tue 14 Jan, 10:30 IST", not "Booking successful!".
- Buttons say what they do: "Pay ₹600", "Cancel appointment", "Send prescription".
- Errors say what happened and what to do; never blame the user; no exclamation marks.
- Medical text stays the doctor's words; the interface never paraphrases a diagnosis.
- No emoji in the interface.

## 11. Accessibility checklist

- Semantic landmarks per layout; one `h1` per page; skip link to main content.
- Every input has a visible label; hints and errors linked with `aria-describedby`; errors announced on submit and the first invalid field focused.
- Focus ring 2 px `primary` with 2 px offset, always visible on keyboard focus.
- Dialogs trap focus and return it; `Esc` closes non-destructive overlays.
- Live regions for toasts, payment status changes and new chat messages (polite).
- Colour never carries meaning alone; charts have a table alternative and text summaries.
- Password and code fields allow paste; codes use `inputmode="numeric"` and `autocomplete="one-time-code"`.
