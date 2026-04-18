# Website Review — Constance's Hair Art
**Reviewer:** Claude (Senior Full-Stack / WebDev)
**Date:** 2026-04-10
**Stack:** Next.js 14 App Router · TypeScript · Tailwind · Prisma 7 + SQLite · NextAuth.js v4

---

## Overall Impression

The site is well-structured, visually coherent, and has all the core features working: booking flow, admin dashboard, email notifications. The Afro-Scandinavian design concept is solid — the colour palette, typography (Playfair Display + Inter), and layout feel premium and purposeful. Good foundation. But there are several issues that **must** be fixed before going live, especially on the security side.

---

## SECTION 1 — SECURITY

### 1.1 CRITICAL: `.env` is NOT in `.gitignore`

**File:** `.gitignore`

The file only ignores `.env*.local`. The plain `.env` file — which contains
`NEXTAUTH_SECRET`, `SMTP_PASS`, `SMTP_USER`, and `OWNER_EMAIL` — will be committed to git
and potentially pushed to a public or shared repository.

**Fix:** Add `.env` to `.gitignore`.

```
.env
.env.*
!.env.example
```

Also create a `.env.example` file with empty values so developers know what to configure.

---

### 1.2 CRITICAL: `dev.db` (SQLite database) is NOT in `.gitignore`

**File:** `.gitignore`

The database file `dev.db` (40 KB on disk) is tracked by git. It contains all customer
appointment data (names, emails, phone numbers) and the hashed admin password. This is
a GDPR violation risk and a security problem.

**Fix:** Add to `.gitignore`:

```
dev.db
*.db
*.db-journal
*.db-shm
*.db-wal
```

---

### 1.3 CRITICAL: `NEXTAUTH_SECRET` is still the placeholder value

**File:** `.env`

```
NEXTAUTH_SECRET="change-this-to-a-long-random-secret-before-deploy"
```

This string is the actual secret being used. If an attacker knows this value (and it's
sitting in git history), they can forge valid session tokens and log in as admin.

**Fix:** Before deploy, generate a real secret:
```bash
openssl rand -base64 32
```

---

### 1.4 HIGH: Admin signout uses GET request (CSRF-vulnerable)

**File:** `src/app/admin/layout.tsx:33`

```tsx
<Link href="/api/auth/signout">Logg ut</Link>
```

This triggers a GET request to the NextAuth signout endpoint. A malicious third-party site
can embed `<img src="https://constance.roganett.com/api/auth/signout">` and silently log
the admin out. NextAuth's signout is designed to be triggered via `signOut()` (POST with
CSRF token).

**Fix:** Convert the admin layout to a Client Component for the signout button, and use:

```tsx
"use client";
import { signOut } from "next-auth/react";

<button onClick={() => signOut({ callbackUrl: "/admin/login" })}>Logg ut</button>
```

---

### 1.5 HIGH: No rate limiting on `/api/book` or `/admin/login`

Anyone can spam the booking endpoint to fill up the calendar with fake bookings, or
brute-force the admin login indefinitely. There is zero throttling anywhere.

**Fix:** Add server-side rate limiting. Options:
- Install `next-rate-limit` or `@upstash/ratelimit` (Redis-backed for production)
- For a simple self-hosted VPS: implement IP-based rate limiting in middleware using
  an in-memory map (acceptable for single-instance deployments)
- At minimum, protect `/api/book` (max ~5 requests/minute/IP) and `/admin/login`
  (max 5 attempts/15 minutes/IP)

---

### 1.6 HIGH: Race condition in double-booking prevention

**File:** `src/app/api/book/route.ts:103–122`

The conflict check (read) and the appointment creation (write) are two separate database
operations. Two simultaneous POST requests to `/api/book` for the same time slot can both
pass the conflict check and both insert successfully — creating a double-booking.

```ts
// Step 1: check conflicts  ← both requests pass this
// Step 2: create appointment ← both requests insert
```

**Fix:** Wrap the check+insert in a SQLite transaction with a UNIQUE constraint, or use
an application-level mutex (e.g., a per-date lock). With SQLite specifically, adding a
UNIQUE constraint on `(date)` is the safest guarantee:

```sql
ALTER TABLE Appointment ADD CONSTRAINT unique_slot UNIQUE (date);
```

Or handle it in Prisma schema:
```prisma
@@unique([date])
```
(though this prevents two different services from starting at the same time, which may be acceptable for a single-stylist salon)

---

### 1.7 HIGH: Inefficient and incomplete conflict query

**File:** `src/app/api/book/route.ts:103–110`

```ts
const conflicts = await prisma.appointment.findMany({
  where: {
    status: { not: "CANCELLED" },
    AND: [{ date: { lt: slotEnd } }],
  },
});
```

This fetches **every non-cancelled appointment in the entire database** where the
appointment date is before the new slot's end time — which will grow unboundedly over time.
The actual overlap filtering happens in JS memory. This should be done in the database query.

**Fix:**
```ts
const conflicts = await prisma.appointment.findMany({
  where: {
    status: { not: "CANCELLED" },
    date: { lt: slotEnd },
    // Add: only look at appointments near the target date
  },
});
```
Better approach — add a proper overlap filter:
```ts
where: {
  status: { not: "CANCELLED" },
  AND: [
    { date: { lt: slotEnd } },         // existing starts before new slot ends
    { date: { gte: startOfDay(date) } }, // only look at appointments on the same day
  ],
}
```
Then still do the end-time JS check for correctness, but the DB now does most of the
filtering.

---

### 1.8 MEDIUM: Missing HTTP security headers

**File:** `next.config.mjs`

No security headers are configured. Without them, the site is vulnerable to:
- Clickjacking (no `X-Frame-Options`)
- MIME-type sniffing (no `X-Content-Type-Options`)
- Cross-site scripting via iframes (no `Content-Security-Policy`)

**Fix:** Add headers to `next.config.mjs`:

```js
const securityHeaders = [
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig = {
  async headers() {
    return [{ source: "/(.*)", headers: securityHeaders }];
  },
  // ...rest of config
};
```

---

### 1.9 MEDIUM: Admin password visible in seed script logs

**File:** `prisma/seed.ts:188`

```ts
console.log("Admin login: username=constance, password=constance2024");
```

This logs the plaintext password to stdout every time the seed runs (including in CI/CD
pipelines that may store logs). Remove this line — or replace with a reminder only.

---

### 1.10 LOW: No input length limits on user-submitted fields

**File:** `src/app/api/book/route.ts`

The `notes` field and other fields have no maximum length. A malicious user can submit
megabytes of data in a single booking request to bloat the database.

**Fix:** Add `.max()` constraints to the Zod schema:

```ts
const bookingSchema = z.object({
  clientName: z.string().min(2).max(100),
  clientEmail: z.string().email().max(254),
  clientPhone: z.string().min(5).max(30),
  notes: z.string().max(1000).optional(),
  // ...
});
```

---

## SECTION 2 — BUGS

### 2.1 CRITICAL: Timezone bug in availability API

**File:** `src/app/api/availability/route.ts:62–63`

```ts
const openTime = setMinutes(setHours(date, OPEN_HOUR), 0);  // 09:00
const closeTime = setMinutes(setHours(date, CLOSE_HOUR), 0); // 18:00
```

The client sends an ISO date string (UTC). `setHours(date, 9)` sets the hour to 9 in
**server local time**, not Norway time. In production on a UTC server, Norway is UTC+1
(winter) or UTC+2 (summer). This means the availability API will show slots from
08:00–17:00 or 07:00–16:00 Norway time instead of 09:00–18:00.

**Fix:** Use explicit timezone handling via `date-fns-tz`:

```ts
import { toZonedTime, fromZonedTime } from "date-fns-tz";
const TZ = "Europe/Oslo";

const zonedDate = toZonedTime(date, TZ);
const openTime = fromZonedTime(setHours(setMinutes(zonedDate, 0), 9), TZ);
const closeTime = fromZonedTime(setHours(setMinutes(zonedDate, 0), 18), TZ);
```

---

### 2.2 MEDIUM: HTML `lang` attribute is "en" but content is Norwegian

**File:** `src/app/layout.tsx:21`

```tsx
<html lang="en">
```

The entire website is in Norwegian (`nb`/`no`). This affects screen readers, browser
translation prompts, and SEO signals.

**Fix:** Change to `<html lang="nb">` (Norwegian Bokmål).

---

### 2.3 MEDIUM: `getFeaturedServices()` has non-deterministic ordering

**File:** `src/app/page.tsx:13–19`

```ts
const services = await prisma.service.findMany({
  where: { category: { in: ["Knotless Braids", "Box Braids", "Cornrows"] } },
  take: 6,
});
```

Without an `orderBy`, the database can return services in any order. The homepage will
show different services on each request/deploy.

**Fix:** Add deterministic ordering:

```ts
orderBy: [{ category: "asc" }, { priceMin: "asc" }],
```

---

### 2.4 MEDIUM: Admin dashboard only shows last 7 days

**File:** `src/app/api/admin/appointments/route.ts:11`

```ts
where: { date: { gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } },
```

This also **hides upcoming future appointments** if they are in the next 7 days but the
query is from `-7d` to `now`. Wait — actually the filter says `>= 7 days ago`, so future
appointments ARE included. But it means appointments older than 7 days disappear from the
dashboard even if they are still relevant (e.g., a cancelled appointment from 10 days ago).

More importantly: there's no way to see the full appointment history.

**Fix:** Show upcoming appointments from today forward, plus a separate "history" view or
at minimum extend the lookback window (e.g., 30 days past + all future):

```ts
where: {
  date: { gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) }
},
orderBy: { date: "asc" },
```

---

### 2.5 LOW: Calendar allows booking indefinitely far into the future

**File:** `src/app/booking/page.tsx` — Calendar component

There is no upper bound on how far into the future a user can navigate and book. A user
could theoretically book 10 years from now.

**Fix:** Limit calendar navigation to e.g. 3 months ahead:

```ts
disabled={viewMonth >= addMonths(startOfMonth(today), 3)}
```

---

### 2.6 LOW: No loading/error state when services API fails

**File:** `src/app/booking/page.tsx:200–203`

```ts
fetch("/api/services")
  .then((r) => r.json())
  .then((d) => setServices(d.grouped));
```

No `.catch()` handler. If the API fails, the user sees an empty booking form with no
error message and no indication of what went wrong.

**Fix:** Add error state and user-facing error message.

---

## SECTION 3 — DESIGN & UX

### 3.1 Language inconsistency (English/Norwegian mixed)

- **Navbar links** (`Home`, `About`, `Gallery`, `Book Now`) — **English**
- **Footer headings** (`Navigate`, `Find Us`, `Book an Appointment`) — **English**
- **Meta title/description** — English
- **All page content** — Norwegian

This looks unpolished and confusing. The entire UI should be consistently in Norwegian
since the target audience is Stavanger locals.

**Suggested Norwegian nav labels:**
| Current | Suggested |
|---------|-----------|
| Home | Hjem |
| About | Om Constance |
| Gallery | Galleri |
| Book Now | Book time |

---

### 3.2 Placeholder content that must be replaced before launch

| Location | Issue |
|---|---|
| Footer `tel:+4700000000` | Fake phone number |
| Footer Instagram `instagram.com` | Generic link, not Constance's profile |
| Footer / About: "Stavanger, Norway" | No street address |
| Gallery images | 12 Unsplash stock photos, not real work photos |
| Reviews section | 3 hardcoded fake reviews |
| Google Maps embed | Shows all of Stavanger, not the salon location |

Showing fake reviews as if they are real customer testimonials can be misleading. Consider
labelling them clearly as "Example reviews" or replacing with real ones, or removing the
section entirely until real reviews are available.

---

### 3.3 Missing SEO essentials

The site targets local customers in Stavanger. Currently missing:

- **No `sitemap.xml`** — Google won't discover all pages efficiently
- **No `robots.txt`** — crawlers have no guidance
- **No Open Graph tags** — sharing the URL on Facebook/WhatsApp shows no preview image
- **No JSON-LD structured data** — missing `LocalBusiness` schema that Google uses for
  Maps and local search results (this alone can significantly boost local SEO)
- **No canonical URL tags**

**Quick wins to add in `layout.tsx`:**

```tsx
export const metadata: Metadata = {
  title: "Constance's Hair Art | Frisør Stavanger",
  description: "Profesjonell afrikansk hårstyling i Stavanger. Box braids, cornrows og twists. Book time online. 20 år erfaring. 5/5 stjerner.",
  openGraph: {
    title: "Constance's Hair Art",
    description: "Afro-skandinavisk hårstyling i Stavanger",
    url: "https://constance.roganett.com",
    type: "website",
  },
};
```

---

### 3.4 No custom 404 page

When a user visits a non-existent page, they see Next.js's default 404. A branded 404
page with a link back to the booking page would be more professional.

**Fix:** Create `src/app/not-found.tsx`.

---

### 3.5 Admin dashboard UX improvements

- **No pagination** — if there are 100+ appointments, they all load at once
- **No search/filter by name** — hard to find a specific client
- **No status-change email to client** — when admin confirms or cancels, the client is
  not notified (the confirmation email only goes out at time of booking)
- **No way to manage services** via the admin UI — requires direct DB access to add/
  edit/remove services
- **No admin password change feature** — Constance must access the DB directly to change
  her password

---

### 3.6 No favicon or brand icon

The site uses the default Next.js favicon. A simple custom icon (scissors, or stylized
"C") would be a small but noticeable touch of professionalism.

---

## SECTION 4 — CODE QUALITY

### 4.1 `prisma/schema.prisma` — no relation between Appointment and Service

```prisma
model Appointment {
  serviceId   String
  // ...
}
```

There is no Prisma relation defined between `Appointment` and `Service`. This means Prisma
cannot do join queries, and the code does a manual second query to get service names in
the admin API. Not a breaking bug, but suboptimal.

**Fix:** Add a relation:

```prisma
model Appointment {
  serviceId   String
  service     Service  @relation(fields: [serviceId], references: [id])
}

model Service {
  appointments Appointment[]
}
```

---

### 4.2 `NEXTAUTH_URL` set to production URL in `.env`

```
NEXTAUTH_URL="http://constance.roganett.com"
```

Using `http://` (not `https://`) and the production URL in the dev `.env` will cause
NextAuth redirect issues in development. Should be:

```
NEXTAUTH_URL="http://localhost:3000"
```
(and in production deployment environment, set it to `https://constance.roganett.com`)

Also note: `http://` (not `https://`) is used — the production URL should use HTTPS.

---

### 4.3 `prisma/migrations/` should be committed to git

Currently the `prisma/migrations/` directory exists but is not ignored and not explicitly
tracked. Database migrations should be committed so that the production database can be
migrated correctly. Confirm this directory is being tracked with `git add prisma/migrations`.

---

### 4.4 Email transport created fresh per request

**File:** `src/app/api/book/route.ts:23–29`

A new Nodemailer transport is created on every booking request. For high load this is
inefficient, though for a single-stylist salon it's entirely acceptable. Minor note.

---

### 4.5 Missing `@types/nodemailer` type coverage

`@types/nodemailer` is already in `devDependencies` — good. No action needed.

---

## SECTION 5 — WHAT'S DONE WELL

- **Booking flow** is smooth and well-designed. The three-step flow (service → date/time
  → contact) with a clear visual step indicator is exactly right for this use case.
- **Availability engine** correctly handles overlapping appointments with different durations
  (aside from the timezone bug). The logic of checking slot overlap is sound.
- **Double-booking prevention exists** — the concept is right, just needs to be made
  atomic.
- **Authentication** uses bcrypt with cost factor 12, which is appropriate.
- **Zod validation** is used both client-side and server-side — the right pattern.
- **Admin dashboard** works cleanly: session is verified server-side, status updates are
  immediate, and the UI is clear.
- **Email notifications** go to both the client and owner — very practical.
- **Design system** is consistent and beautiful — the terracotta/mahogany/gold palette is
  distinctive and memorable.
- **Responsive design** is handled throughout — mobile menu, responsive grid layouts.
- **Prisma singleton** pattern in `src/lib/prisma.ts` is implemented correctly for Next.js.
- **Server Components where appropriate** — the homepage and about page are server
  components fetching data directly, which is the correct Next.js 14 pattern.
- **Client Components where appropriate** — booking, gallery, and admin dashboard are
  client components for interactivity.

---

## PRIORITY SUMMARY

| # | Item | Severity | Effort |
|---|------|----------|--------|
| 1 | Add `.env` and `dev.db` to `.gitignore` | CRITICAL | 5 min |
| 2 | Change `NEXTAUTH_SECRET` to a real random value | CRITICAL | 5 min |
| 3 | Fix admin signout (GET → POST via `signOut()`) | HIGH | 15 min |
| 4 | Add rate limiting to `/api/book` and `/admin/login` | HIGH | 1–2 h |
| 5 | Fix race condition with DB transaction | HIGH | 1 h |
| 6 | Fix timezone bug in availability API | CRITICAL | 30 min |
| 7 | Add security headers in `next.config.mjs` | HIGH | 20 min |
| 8 | Translate Navbar and Footer to Norwegian | MEDIUM | 20 min |
| 9 | Fix `lang="en"` → `lang="nb"` in layout | MEDIUM | 2 min |
| 10 | Add OG tags, sitemap, JSON-LD LocalBusiness | MEDIUM | 2–3 h |
| 11 | Fix efficiency of conflict query in `/api/book` | MEDIUM | 20 min |
| 12 | Add status-change email to client | MEDIUM | 1 h |
| 13 | Add admin password change feature | MEDIUM | 2 h |
| 14 | Replace placeholder content (phone, Instagram, address) | HIGH | 10 min |
| 15 | Create custom 404 page | LOW | 30 min |
| 16 | Add Prisma relation between Appointment ↔ Service | LOW | 20 min |
| 17 | Add input max-length validation (Zod `.max()`) | MEDIUM | 15 min |
| 18 | Fix `NEXTAUTH_URL` to localhost in dev env | MEDIUM | 2 min |
| 19 | Add upper bound to calendar (max 3 months out) | LOW | 10 min |
| 20 | Add error/loading state for services fetch | LOW | 20 min |

---

*End of review. Let's discuss which items to tackle first.*
