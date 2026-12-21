# Shree Kuber Finance — Master Plan

## 1. What this is

A private web app for **Shree Kuber Finance**, a lender that gives every loan from its own money (no banks).
Customers come in every month and pay their EMI (hapto) in cash or by GPay. The admin records each payment,
any late penalty (kept separate), and the documents and cheques taken from the customer.

Changed on 2026-12-21 at the client's request: the app first tracked bank loans for a broker. The bank field and
bank logos were removed; old loans keep their stored `bankName` in the database but it is no longer shown.

There is only **one role: Admin**. No customer login, no third-party integrations.

## 2. End-user goals

| # | Goal | How the app does it |
|---|------|---------------------|
| 1 | Store customer details | Customer form: name, phone, alternate phone, email, address, city, PAN, Aadhaar (last 4), occupation, notes |
| 2 | Store any extra detail | **Custom fields**: admin adds any number of `label → value` pairs per customer |
| 3 | Record a loan | Loan form: loan type, **loan given on** date, file no., amount, interest %, tenure (months), interest method, first EMI date, processing fee. No bank: every loan is from Kuber Finance |
| 4 | Know the EMI | EMI calculated automatically and previewed live while typing |
| 5 | Month-by-month breakdown | Full **EMI schedule**: due date, EMI, principal part, interest part, balance left, status |
| 6 | Track payments | Mark any EMI as paid: date, amount, **paid by Cash or GPay** (+ optional UPI reference), **late penalty typed by hand and kept separate from the EMI**, note. Undo, or "mark all paid up to EMI #N" (mode left blank) |
| 6a | Documents & cheques | Per loan: note documents taken (name, details, date, with us / returned) and cheques taken (6-digit no., bank, amount, date, status: with us / deposited / cleared / bounced / returned). **Details only: no file or photo upload** |
| 7 | See where things stand | Per loan: EMIs paid / left, amount paid, principal left, interest paid / left, next due date, overdue count |
| 8 | Overview of everyone | Dashboard titled "Shree Kuber Finance": customers, active loans, total loan amount, collected (+ penalty), outstanding, EMIs due this month, overdue EMIs, and a **Collections** card: Cash / GPay / Late penalty for this month and all time |
| 9 | Look up one customer | Customer page: details, custom fields, all their loans and totals |
| 10 | Export | Excel (.xlsx) export: all data (Customers, Loans, EMI Schedule, Documents, Cheques sheets) or one customer |
| 11 | Use on phone | Mobile-first responsive UI, bottom tab bar, mobile-friendly inputs, Capacitor wrapper for Android/iOS |

## 3. Tech stack

| Layer | Choice | Why |
|-------|--------|-----|
| Frontend + Backend | **Next.js 15 (App Router) + TypeScript** | One project for UI and server; fastest to build |
| Reads | Server components query MongoDB directly | Fast first paint, no loading flicker |
| Writes | One API route `POST /api/do/<op>` called with `fetch` | Predictable; works the same in the Capacitor app |
| Database | **MongoDB Atlas** via Mongoose | Cloud DB, nothing to install |
| Auth | Single admin from env vars, signed JWT cookie (`jose`) | Simple, secure enough for one user |
| Excel | `exceljs` | Real .xlsx with formatting |
| Styling | Hand-written CSS (no UI library) | Classic, premium look; full control; no flicker |
| Icons | Custom illustrated SVG image files in `public/icons` (used as `<img>`) | No React icon library |
| Mobile app | Capacitor 6 (loads the hosted site) | Android/iOS app from the same code |

Node 18 is installed locally, so Next.js 15 is used (Next 16 needs Node 20+).

### Project layout

```
src/
  app/
    login/                  sign-in page
    (app)/                  every signed-in page (dashboard, customers, loans, calculator, export)
    api/do/[op]/route.ts    all writes: login, logout, save/delete customer & loan, mark paid, undo, bulk, close
    api/export/route.ts     Excel download
  server/                   validation + database writes behind /api/do (server-only)
  lib/
    emi.ts                  EMI engine (pure, unit-tested)
    loanView.ts             loan → schedule + totals (shared by server and browser)
    data.ts                 database reads for pages
    format.ts               ₹ / date formatting (hand-written, identical on server and phone)
    session.ts, auth.ts     signed cookie session
  components/               UI (AppShell, forms, schedule, icons helper)
  models/                   Mongoose models
public/icons/               custom SVG image icons
```

### Engineering notes (learned while testing)

- **Writes use `/api/do/<op>` instead of Server Actions.** In browser tests, the Next.js 15 client router sometimes
  stalled after a server action (the response arrived in ~15 ms but the page never updated). Plain `fetch` plus a
  client-side `router.replace` has no such stall.
- **The loan page updates itself.** Marking paid / undo / bulk / close return the updated loan and the page
  recomputes schedule and totals in the browser, so it updates in ~0.3 s every time. `router.refresh()` sometimes
  held the new data for ~5 s.
- **Link prefetch is off** (`prefetch={false}`): aborted prefetches could make later taps wait. All pages are dynamic,
  so prefetch gave little anyway.
- **Buttons stay disabled until the page's JavaScript is ready**, and forms use `method="post"`. Without this, a fast tap
  on a slow phone connection did a plain browser submit that put the password in the URL.
- **Money and dates are formatted by hand** (not `Intl`) so server HTML and phone browsers always match.

## 4. Data model

**Customer**
`name, phone, altPhone, email, address, city, pan, aadhaarLast4, occupation, notes, customFields[{label, value}], timestamps`

**Loan**
`customer (ref), loanType, accountNumber (shown as "File no."), loanDate, principal, annualRate, tenureMonths,
interestType (reducing|flat), firstEmiDate, processingFee, status (active|closed), notes,
payments[{installmentNo, paidOn, amount, mode (cash|gpay|""), reference, penalty, note}],
documents[{_id, name, details, receivedOn, status (held|returned)}],
cheques[{_id, chequeNo, bankName, amount, chequeDate, status (held|deposited|cleared|bounced|returned), note}], timestamps`

`bankName` is still in the schema (not required, not shown) so loans saved before 2026-12-21 keep it.
Penalty never counts toward the EMI amount, amount paid or any balance; it is totalled on its own (`summary.penaltyPaid`).

The EMI schedule is **not stored**: it is calculated from the loan's terms every time, so editing a loan
never leaves a stale schedule. Only payments are stored.

## 5. EMI maths

- Monthly rate `r = annualRate / 12 / 100`, months `n`.
- **Reducing balance** (standard bank method): `EMI = P·r·(1+r)^n / ((1+r)^n − 1)`.
  Each month: interest = balance × r, principal = EMI − interest. The last EMI absorbs rounding so the balance ends at 0.
- **Flat**: total interest = `P × annualRate/100 × n/12`; EMI = (P + total interest) / n.
- 0% interest: EMI = P / n.
- Due date of EMI k = first EMI date + (k − 1) months (clamped to month end, e.g. 31 Jan → 28 Feb).
- Status per EMI: **Paid**, **Overdue** (due date passed, unpaid), **Due** (this month), **Upcoming**.

Example: ₹15,000 at 10% for 36 months → EMI ₹484.01, total interest ₹2,424.28 (last EMI is a few paise smaller to absorb rounding).

## 6. Screens and flow

```
Login ─▶ Dashboard ─┬─▶ Customers ─▶ Customer detail ─┬─▶ Edit customer
                    │        └─▶ Add customer          ├─▶ Add loan ─▶ Loan detail (schedule, mark paid)
                    ├─▶ Loans (all, filter by status, search incl. cheque no.) ─▶ Loan detail
                    ├─▶ EMI Calculator
                    └─▶ Export (.xlsx)
```

Navigation: sidebar on desktop, bottom tab bar on mobile. Each tab has its own image icon.

## 7. UI rules

- Midnight & gold "private banking" look (from the user's reference mockup, 2026-12-20): midnight-indigo page headers
  with gold arcs and sparkles (`public/decor/hero.svg`), a wave-shaped bottom edge on phones, frosted-glass white cards
  on a pearl-lavender background, gold buttons inside headers, colour-toned stat icons, a floating glass tab bar.
  3D-style illustrations in `public/decor/` (bank, calculator, Excel). Fonts: Plus Jakarta Sans headings, Inter body
  and numbers. No serif fonts.
- Brand: "Shree Kuber Finance" (sidebar, top bar, login, page titles, manifest, Excel). The client has no logo, so the
  gold ₹-shield icon stays. Bank logos were removed on 2026-12-21.
- `/decor/` is public (excluded in middleware) so the login page can show it.
- Every confirmation uses the in-app dialog (`useConfirm` from `ConfirmDialog.tsx`), never the browser's `confirm()` popup:
  sign out, delete customer, delete loan, close/reopen loan, undo payment, mark-paid-up-to, remove document, remove cheque. Delete actions are red and focus Cancel.
- Password field has a show/hide eye button.
- No flashy animation. Only smooth scroll, subtle hover/press states and skeleton loaders.
- No layout shift / flicker: server-rendered pages, fixed-size icons, `loading.tsx` skeletons, dates formatted in UTC so server and browser agree.
- Mobile: 16px inputs (no iOS zoom), correct keyboards (`inputMode` numeric/tel/email), safe-area padding,
  tables turn into cards on small screens, tap targets ≥ 44px.
- Every server call handles errors and shows a message instead of crashing; error boundaries on every route.

### Input validation
- One rule set per form in `src/lib/rules.ts`, used by both the browser (`useValidation`) and the server
  (`src/server/*`), so the two can never disagree. The server check is the real one; the browser check is for speed.
- While typing, inputs refuse what can't be valid: the mobile field keeps digits only and stops at 10
  (a pasted `+91 98765-43210` becomes `9876543210`), amounts allow 2 decimals, PAN is upper-cased, etc.
- Errors show under the field on blur and on submit. Key rules: mobile = 10 digits starting 6–9, unique
  per customer; alternate ≠ mobile; PAN `ABCDE1234F`; Aadhaar last 4 digits; amount ₹1,000–₹100 crore;
  interest 0–50%; tenure 1–480 months; first EMI 2000 → today + 2 years; payment date not in the future;
  "already paid" ≤ tenure; processing fee ≤ amount; up to 30 custom fields, names unique; loan date not in the
  future and not after the first EMI; payment mode Cash or GPay; penalty ≥ ₹0; cheque no. exactly 6 digits;
  up to 50 documents and 50 cheques per loan.

### Lists and paging
- Customers and Loans: server-side pages of 20 with search; the page number lives in the URL (`?page=2`),
  so Back works and a page can be shared. Loans also has a "Due this month" filter.
- EMI schedule and calculator breakdown: 24 rows first, then "Show 24 more" / "Show all". A loan with
  12+ paid EMIs opens its schedule on "Unpaid".
- Dashboard: "EMIs this month" and "Overdue" show 6 each, with "View all" links into the Loans list.

## 8. Phases

| Phase | Scope | Status |
|-------|-------|--------|
| 1 | Project setup, master plan, env, DB connection, models | ✅ |
| 2 | EMI engine (schedule, statuses, summaries) + tests | ✅ |
| 3 | Auth (login/logout, protected routes) | ✅ |
| 4 | Design system: CSS, layout, sidebar + bottom tabs, image icons | ✅ |
| 5 | Customers: list/search, add, edit, delete, custom fields, detail page | ✅ |
| 6 | Loans: add/edit/delete, live EMI preview, schedule, mark paid / undo / bulk | ✅ |
| 7 | Dashboard + all-loans list + EMI calculator | ✅ |
| 8 | Excel export (all data, one customer) | ✅ |
| 9 | Mobile polish, PWA manifest, Capacitor config | ✅ |
| 10 | End-to-end browser tests (phone + desktop), fixes from testing | ✅ |
| 10a | Validation for every input; pagination, search and "show more" on long lists | ✅ |
| 10b | Client changes (2026-12-21): no banks, Shree Kuber Finance branding, loan date, Cash/GPay, separate penalty, documents & cheques (details only) | ✅ |
| 11 | Deploy (Vercel) + build Android app — needs your Atlas URI and hosting choice | ⏳ |

## 9. Setup

1. Create a free MongoDB Atlas cluster → Database Access (user) → Network Access (allow your IP, or `0.0.0.0/0` for Vercel) → copy the connection string.
2. Open `.env.local` (already created, with `AUTH_SECRET` generated) and fill in `MONGODB_URI`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`.
   `.env.example` shows the format.
3. `npm install` then `npm run dev` → http://localhost:3000
4. Tests for the EMI maths: `npm test`

## 10. Mobile app (Capacitor)

The app needs a server (database + login), so the Capacitor app loads the **deployed** URL.
1. Deploy to Vercel (set the same env vars there).
2. Put the URL in `CAP_SERVER_URL` and run `npx cap add android` (needs Android Studio), then `npx cap open android`.

## 11. Out of scope (for now)

Multiple users/roles, customer login, SMS/WhatsApp reminders, part-prepayments, document or cheque uploads (client confirmed: details only), automatic penalty calculation (client types it by hand).
