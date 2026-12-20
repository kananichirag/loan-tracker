# UI design prompts — Loan Tracker

Prompts for generating screen designs in Google Stitch (or any AI design tool).
Each prompt is self-contained: paste one block per screen. No colours are specified on purpose,
so the tool can propose the palette. Generate the **Dashboard first**, pick the look you like,
then add "Use the same visual style as the Dashboard" when generating the others.

Tips
- Generate the **mobile** version first (the app is used mostly on a phone), then ask for the desktop version.
- Keep the sample data. Realistic numbers make a much better design than "Lorem ipsum".
- If a result looks too flashy, add: "Calmer. Fewer shadows, no gradients, more whitespace."

---

## 0. Shared brief (prepend to any prompt if the tool loses context)

```
App: "Loan Tracker" — a private admin app for an independent loan broker in India.
One user only (the broker). They add customers, record each customer's bank loans,
see the monthly EMI and a month-by-month repayment schedule, mark EMIs as paid,
and export everything to Excel. Currency is Indian rupees (₹, Indian digit grouping
like ₹5,00,000 or ₹1,25,000). Dates look like "05 Dec 2026".

Feel: trustworthy, calm, premium, like a modern private-banking app. Clean and
readable, generous whitespace, no flashy animation, no playful illustrations.
Numbers are the hero: large, clear, tabular figures. Choose a refined colour
palette yourself; it must give clearly different, accessible colours for these
statuses: Paid, Overdue, Due this month, Upcoming, Closed, Active.

Use clean modern sans-serif type (no serif fonts). Use simple duotone icons.

Layout shell:
- Mobile (main use): top app bar with logo + "Loan Tracker" and a sign-out icon
  button on the right; bottom tab bar with 5 tabs: Home, Customers, Loans,
  Calculator, Export (icon above label, active tab highlighted). Touch targets
  at least 44px, inputs at least 16px text.
- Desktop: left sidebar with logo, "Loan Tracker" and a small "ADMIN" label,
  the same 5 items as full labels (Dashboard, Customers, Loans & EMIs,
  EMI Calculator, Export to Excel), and "Sign out" pinned to the bottom.
- Every page starts with a header: small uppercase eyebrow text, large page
  title, one-line subtitle, and an optional primary action button on the right.
```

---

## 1. Dashboard (Home)

```
Design the Dashboard (home) screen of "Loan Tracker", a private admin app for a
loan broker in India who tracks customers' bank loans and monthly EMIs.
Mobile first (390px wide), then a desktop version with a left sidebar.
Feel: trustworthy, calm, premium private-banking style; numbers are the hero.
Pick the colour palette yourself. Sans-serif type only, simple duotone icons.

Shell: top app bar (logo, "Loan Tracker", sign-out icon) and a bottom tab bar
with Home (active), Customers, Loans, Calculator, Export.

Content, top to bottom:
1. Page header: eyebrow showing today's date "20 DEC 2026", title "Dashboard",
   subtitle "Your customers, loans and EMIs at a glance", primary button
   "+ Add customer".
2. Four stat cards (2×2 grid on mobile, one row on desktop), each with an icon tile,
   an uppercase label, a big number and a small hint line:
   - Customers: "24" — "31 active loans"
   - Active loan amount: "₹48,50,000" — "₹39,12,400 principal left"
   - Collected (all time): "₹9,37,600" — "EMIs marked paid"
   - Overdue EMIs: "3" — "₹14,250" (this card is visually flagged as a warning;
     when there are none it shows "0" and "All caught up" in a calm state)
3. Card "EMIs in December 2026" with subtitle "₹62,300 of ₹1,18,450 collected".
   A list (max 6 rows), each row: customer name (bold), a meta line
   "HDFC Bank · EMI #5 · 05 Dec 2026", the EMI amount on the right
   (e.g. "₹4,840.00") and a status pill below it (Paid / Overdue / Due this month).
   Footer link "View all 14 EMIs".
4. Card "Overdue" with subtitle "Loans with unpaid EMIs past their due date".
   Rows: customer name, "ICICI Bank · since 05 Nov 2026", overdue amount on the
   right in the warning style, and "2 EMIs" under it. Footer link
   "View all 5 overdue loans". Empty state: check icon, "No overdue EMIs",
   "Every due EMI has been marked paid."
5. Card "Active loans by bank" with a "View all loans" link. Table with columns
   Bank, Loans, Loan amount, Principal left (e.g. "State Bank of India | 6 |
   ₹18,00,000 | ₹15,20,300"). On mobile each row becomes a small stacked card
   with label/value pairs.

On desktop the two list cards sit side by side; on mobile they stack.
```

## 2. Customers

```
Design the "Customers" list screen of "Loan Tracker", a private admin app for a
loan broker in India. Mobile first (390px), then desktop with left sidebar.
Calm, premium private-banking feel. Choose the palette yourself. Sans-serif type,
simple duotone icons. Shell: top app bar + bottom tab bar with Customers active.

Content:
1. Page header: eyebrow "RECORDS", title "Customers", subtitle "45 total customers",
   primary button "+ Add customer".
2. Search row: a search input with a magnifier icon and placeholder
   "Search name, phone, email, city or PAN", plus a "Search" button. When a
   search is active, show a small "Clear" link and the subtitle reads
   "3 matching customers".
3. A card containing the customer list (20 per page). Each row:
   - round avatar with the customer's initials (e.g. "RP")
   - name in bold ("Ramesh Patel") and a meta line under it:
     "9876543210 · Ahmedabad · ramesh@gmail.com" (city and email only if present)
   - on the right: total amount borrowed in whole rupees ("₹7,50,000") or a dash if
     none, and "2 loans · 1 active" / "0 loans" under it
   - the whole row is tappable and opens the customer's profile.
4. Pagination bar at the bottom of the card: "Showing 1–20 of 45 customers",
   "Prev" and "Next" buttons, page numbers "1 2 3" with the current page
   highlighted, and an ellipsis for long ranges ("1 … 4 5 6 … 12").
5. Empty states: "No customers yet — Add your first customer to start tracking
   loans." with an Add button; and "No customers match your search — Try a
   different name or number."
```

## 3. Loans & EMIs

```
Design the "Loans & EMIs" list screen of "Loan Tracker", a private admin app for a
loan broker in India. Mobile first (390px), then desktop with left sidebar.
Calm, premium private-banking feel; choose the palette yourself. Sans-serif,
tabular numbers, simple duotone icons. Shell: top bar + bottom tab bar, Loans active.

Content:
1. Page header: eyebrow "TRACKING", title "Loans & EMIs", subtitle "31 loans".
2. Search input: "Search customer, bank, loan type or account no." with a Search
   button.
3. Filter chips in one scrollable row (one is active): Active, Overdue,
   Due this month, Closed, All.
4. A card with the loans table (20 per page). Desktop columns:
   Customer (name + loan type under it, e.g. "Sunita Sharma / Home Loan"),
   Bank ("HDFC Bank"), Loan amount ("₹25,00,000"), EMI ("₹21,494.00"),
   Paid (a thin progress bar with "18/240"), Principal left ("₹23,10,450"),
   Next EMI ("05 Jan 2027"), Status pill (Active / Overdue / Closed;
   overdue shows "2 overdue").
   On mobile each loan becomes a stacked card: customer name + status pill on top,
   bank and loan type, then label/value pairs for amount, EMI, principal left,
   next EMI, and the progress bar.
   Each loan opens its detail page.
5. Pagination bar: "Showing 1–20 of 31 loans", Prev / page numbers / Next.
6. Empty state with a loan icon: "No loans here — Loans are added from a
   customer's page."
```

## 4. EMI Calculator

```
Design the "EMI Calculator" screen of "Loan Tracker", a private admin app for a
loan broker in India. It is a quick what-if tool, nothing is saved.
Mobile first (390px), then desktop with left sidebar. Calm, premium feel;
choose the palette yourself. Sans-serif, tabular numbers, duotone icons.
Shell: top bar + bottom tab bar, Calculator active.

Content:
1. Page header: eyebrow "TOOLS", title "EMI Calculator", subtitle
   "Quick quote for a customer — nothing is saved."
2. Card "Loan terms" with inputs (numeric keyboards on mobile):
   - Loan amount: "₹" prefix, value "500000" (allowed ₹1,000 to ₹100 crore)
   - Interest rate: value "10.5" with "% p.a." suffix (0–50%)
   - Tenure: value "5" with a "years" suffix (up to 40 years)
   - Interest method: a two-option segmented control "Reducing balance"
     (selected) / "Flat rate"
   Inline error text appears under a field if the value is out of range.
3. Result hero card (the most prominent element): label "Monthly EMI",
   a very large figure "₹10,746.95", a split bar showing the share of principal
   vs interest with labels "Principal 78%" and "Interest 22%", then a label/value
   list: Loan amount "₹5,00,000.00", Total interest "₹1,44,817.07",
   Total payable "₹6,44,817.07", Number of EMIs "60".
   When an input is invalid the figure shows "₹ —" and the text
   "Fix the highlighted values to see the EMI."
4. Card "Month-by-month breakdown", subtitle "Assuming the first EMI is today".
   Table columns: Month (#1 / "20 Dec 2026"), EMI, Principal, Interest,
   Balance left. Shows the first 24 rows, then a bar:
   "Showing 24 of 60 months" with buttons "Show 24 more" and "Show all".
   On mobile the rows become compact stacked cards.
On desktop the inputs and the result sit side by side above the table.
```

## 5. Export to Excel

```
Design the "Export to Excel" screen of "Loan Tracker", a private admin app for a
loan broker in India. Mobile first (390px), then desktop with left sidebar.
Calm, premium feel; choose the palette yourself. Sans-serif, duotone icons.
Shell: top bar + bottom tab bar, Export active.

Content:
1. Page header: eyebrow "REPORTS", title "Export to Excel", subtitle
   "Download all your data as an .xlsx file".
2. Main card "Complete workbook": a large spreadsheet/export icon on the left,
   the title, the line "One file with three sheets. Opens in Excel, Google Sheets
   and WPS.", then three rows, each with a small icon tile, a bold sheet name and
   a muted count:
   - "Customers" — "24 rows, including extra details"
   - "Loans" — "31 rows with EMI, paid, left and overdue"
   - "EMI Schedule" — "1,486 rows, every month of every loan"
   A primary button "Download Excel" with a download icon (full width on mobile).
3. An info note under the card: "To export one customer only, open the customer
   and tap Excel at the top of their page."
```

---

## Extra screens (inside the 5 tabs)

### 6. Login

```
Design the sign-in screen of "Loan Tracker", a private admin app for a loan broker
in India (single admin user, no sign-up). Mobile first, centred card on desktop.
Calm, premium, trustworthy; choose the palette yourself. Sans-serif only.

Content: app logo (a shield with a ₹ symbol) beside the title "Welcome back" and
subtitle "Sign in to manage your customers". A card with:
- Email field
- Password field with an eye icon button inside on the right to show/hide
- A "Remember me" checkbox (checked) with a small hint
  "Stay signed in on this device for 30 days"
- Full-width primary button "Sign in" (loading state: spinner + "Signing in…")
- Error banner at the top of the card: "Incorrect email or password."
- Inline field errors such as "Enter your email".
No social login, no "create account", no forgot-password link.
```

### 7. Customer profile

```
Design the customer profile screen of "Loan Tracker" (loan broker admin app, India).
Mobile first, then desktop. Same visual style as the Dashboard.

1. Back link "‹ Customers". Header: eyebrow "CUSTOMER", large initials avatar
   beside the name "Ramesh Patel". Buttons: primary "+ Add loan", "Edit",
   "Excel" (downloads this customer only). Under the header, small outlined
   buttons "Call" and "Email".
2. Four stat cards: Loans "2" with hint "1 active", Total borrowed "₹7,50,000",
   Paid so far "₹1,93,600", and Principal left "₹5,62,300". When the customer has
   overdue EMIs the fourth card becomes a warning card "Overdue EMIs 2" with
   hint "₹5,62,300 principal left".
3. Card "Loans": one row per loan with bank icon, bank name, status pill,
   "Personal Loan · ₹2,50,000 · 11% · 36 months", "EMI ₹8,184.75",
   "14/36 paid" with a progress bar, and "Next EMI 05 Jan 2027"
   (or "All EMIs paid"). Empty state: "No loans yet — Add this customer's loan
   to calculate the EMI and start tracking."
4. Card "Details": label/value list — Mobile, Alternate number, Email,
   Occupation, City, PAN, Aadhaar (last 4 digits shown as "XXXX XXXX 1234"),
   Address, Customer since.
5. Card "Extra details": broker-defined custom fields such as
   "Date of birth: 12 Mar 1985", "Monthly income: ₹85,000", "CIBIL score: 762".
6. Card "Notes" with free text.
7. Red outlined full-width button "Delete customer" at the bottom.
```

### 8. Loan detail with EMI schedule

```
Design the loan detail screen of "Loan Tracker" (loan broker admin app, India).
Mobile first, then desktop. Same visual style as the Dashboard.

1. Back link "‹ Ramesh Patel". Header: eyebrow "PERSONAL LOAN · HDFC BANK",
   title "Ramesh Patel" with an "Active" status pill, subtitle
   "Account 50100234567". Buttons: "Edit" and "Close loan" (or "Reopen loan").
2. Hero card (most prominent): left "Monthly EMI" with "₹8,184.75" very large;
   right "Next EMI" with "#15 · 05 Jan 2027" (or "All EMIs paid" / "Closed").
   A progress bar with "14 of 36 EMIs paid (39%)", then facts: Loan amount
   ₹2,50,000 · Interest 11% p.a. reducing · Tenure 36 months ·
   EMI period 05 Aug 2026 – 05 Jul 2029.
3. Three stat cards: Amount paid "₹1,14,586" (hint "14 EMIs"), Principal left
   "₹1,58,210" (hint "of ₹2,50,000"), Interest paid "₹22,796" (hint "₹27,800 still to come").
4. Card "EMI schedule" with subtitle "14 of 36 paid" and filter chips
   All / Unpaid / Paid. A compact inline tool: "Mark all EMIs paid up to #"
   [number input] [Apply]. A success banner "EMI #15 marked as paid."
   Table columns: #, Due date, EMI, Principal, Interest, Balance left, Status,
   Action. Paid rows show "₹8,184.75 on 05 Dec 2026" under the status pill and an
   "Undo" text button; unpaid rows show a "Mark paid" button (filled for overdue,
   outlined for upcoming). Shows 24 rows then "Show 24 more" / "Show all".
   On mobile each instalment is a compact card.
5. "Mark paid" opens a bottom sheet: title "EMI #15 · due 05 Jan 2027",
   fields Paid on (date), Amount paid (₹, prefilled), Note (optional,
   placeholder "e.g. Paid via UPI"), buttons Cancel / "Confirm payment".
6. Card with other facts: Customer, Phone, Total interest, Total payable,
   Processing fee, Added on, Notes. Red outlined "Delete loan" button at the end.
```

### 9. Add / edit customer form

```
Design the "Add customer" form of "Loan Tracker" (loan broker admin app, India).
Mobile first, single column on mobile, two columns on desktop. Same style as the
Dashboard. Inputs at least 16px, clear labels above fields, inline error text
below fields, required fields marked with an asterisk.

Header: back link "‹ Customers", eyebrow "NEW RECORD", title "Add customer".
Card "Personal details": Full name*, Mobile number* (10 digits, phone keypad),
Alternate number, Email, Occupation ("e.g. Salaried, Business"), City,
PAN (hint "5 letters, 4 digits, 1 letter"), Aadhaar (last 4 digits, hint
"Only the last 4 digits are stored"), Address (textarea with "0/300" counter),
Notes (textarea with "0/1000" counter).
Show one field in its error state: Mobile "Mobile number must start with 6, 7, 8 or 9".
Card "Extra details": text "Add any field you need — it is saved with this
customer.", an "+ Add field" button, rows of [Field name] [Value] [remove icon],
and quick-add suggestion chips: "+ Date of birth", "+ Monthly income",
"+ Employer", "+ CIBIL score", "+ Reference name", "+ Bank branch".
Bottom: full-width primary "Add customer" and secondary "Cancel" (sticky on mobile).
```

### 10. Add / edit loan form

```
Design the "Add loan" form of "Loan Tracker" (loan broker admin app, India).
Mobile first, then desktop with the form on the left and a live preview on the
right. Same style as the Dashboard.

Header: back link "‹ Ramesh Patel", eyebrow "NEW LOAN", title "Add loan".
Card "Loan details": Bank / lender* (text with suggestions, "e.g. HDFC Bank"),
Loan type* (select: Home Loan, Personal Loan, Business Loan, Car Loan, …),
Loan amount* ("₹" prefix, helper shows the formatted value "₹5,00,000"),
Interest rate* ("% p.a." suffix), Tenure* (number + Months/Years selector,
helper "= 60 months"), First EMI date* (date picker, hint "Every next EMI falls
on the same day of the month."), Interest method (segmented: Reducing balance /
Flat rate), Loan account number (optional), Processing fee (₹, optional),
EMIs already paid (hint "For an existing loan: the first this-many EMIs will be
marked paid on their due dates."), Notes.
Live preview card: "Monthly EMI ₹10,747" large, with Total interest and Total
payable; before inputs are complete it says "Enter amount, interest, tenure and
first EMI date to see the EMI."
Bottom: primary "Save loan" and "Cancel".
```

### 11. Confirmation dialog (used everywhere)

```
Design a confirmation dialog component for "Loan Tracker" (same style as the
Dashboard). Desktop: centred card over a dimmed page. Mobile: bottom sheet with
rounded top corners.
Layout: round icon at the top, bold title, one or two lines of muted explanation,
two equal buttons side by side: "Cancel" (outlined) and the action.
Show three variants:
1. Neutral — icon: sign-out. "Sign out?" / "You will need your email and password
   to sign in again." / [Cancel] [Sign out]
2. Destructive — icon: trash, action button in a danger style. "Delete Ramesh
   Patel?" / "This also deletes their 2 loans and every payment record. This
   cannot be undone." / [Cancel] [Delete customer]
3. Positive — icon: check. "Mark 8 EMIs as paid?" / "EMIs #3 to #10 will be
   recorded as paid on their due dates, ₹65,478 in total." / [Cancel] [Mark as paid]
```
