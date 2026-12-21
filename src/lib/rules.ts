// Validation rules shared by the browser (while typing / on blur / before submit)
// and the server (before saving). One place to change a limit or a message.

import { addMonthsISO, isValidISODate, todayISO } from "./emi";
import { date, moneyShort } from "./format";

export type Values = Record<string, string>;

export type Rule = {
  label: string;
  required?: boolean;
  requiredMsg?: string;
  /** Maximum characters (enforced while typing and on the server). */
  max: number;
  /** Tidies a value without dropping meaning (used on server and client), e.g. "+91 98765-43210" → "9876543210". */
  normalize?: (v: string) => string;
  /** Removes characters that are never allowed, while typing. */
  allow?: (v: string) => string;
  /** Returns an error message, or undefined when the (non-empty, normalized) value is fine. */
  check?: (v: string, all: Values) => string | undefined;
};

/* ───────── character filters ───────── */

const onlyDigits = (v: string) => v.replace(/\D/g, "");
/** Letters in any language (Hindi, Gujarati, …), spaces and . ' - */
const personChars = (v: string) => v.replace(/[^\p{L}\p{M} .'-]/gu, "").replace(/\s{2,}/g, " ").replace(/^\s+/, "");
/** Letters, digits, spaces and common punctuation for names of places / jobs / banks. */
const placeChars = (v: string) => v.replace(/[^\p{L}\p{M}\p{N} .,&()'/-]/gu, "").replace(/\s{2,}/g, " ").replace(/^\s+/, "");

/** Keeps a decimal number: digits and one ".", at most `intDigits` before and `decimals` after it. */
export function decimalChars(v: string, intDigits: number, decimals = 2) {
  const s = v.replace(/[^\d.]/g, "");
  const dot = s.indexOf(".");
  const int = (dot === -1 ? s : s.slice(0, dot)).replace(/^0+(?=\d)/, "").slice(0, intDigits);
  if (dot === -1 || decimals === 0) return int;
  return `${int || "0"}.${s.slice(dot + 1).replace(/\./g, "").slice(0, decimals)}`;
}

const toNumber = (v: string) => Number(v.replace(/[,\s₹]/g, ""));

/* ───────── shared checks ───────── */

/** Indian mobile: 10 digits starting 6–9. Accepts +91 / 0 prefixes when pasted. */
export function normalizePhone(v: string) {
  let d = onlyDigits(v);
  if (d.length === 12 && d.startsWith("91")) d = d.slice(2);
  else if (d.length === 11 && d.startsWith("0")) d = d.slice(1);
  return d;
}
const checkPhone = (v: string) =>
  v.length !== 10 ? "Mobile number must be exactly 10 digits" : /^[6-9]/.test(v) ? undefined : "Mobile number must start with 6, 7, 8 or 9";

const EMAIL_RE = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/;
export const PAN_RE = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
const hasLetters = (v: string, n = 2) => (v.match(/\p{L}/gu)?.length ?? 0) >= n;

/* ───────── run rules ───────── */

export function validateField(rule: Rule, raw: string, all: Values = {}): string | undefined {
  const v = (rule.normalize ? rule.normalize(raw) : raw).trim();
  if (!v) return rule.required ? (rule.requiredMsg ?? `${rule.label} is required`) : undefined;
  if (v.length > rule.max) return `${rule.label} can be at most ${rule.max} characters`;
  return rule.check?.(v, all);
}

export function validateAll(rules: Record<string, Rule>, values: Values) {
  const errors: Record<string, string> = {};
  for (const [name, rule] of Object.entries(rules)) {
    const msg = validateField(rule, values[name] ?? "", values);
    if (msg) errors[name] = msg;
  }
  return errors;
}

/** Value as it should be stored: normalized and trimmed. */
export function cleanValue(rule: Rule | undefined, raw: string) {
  return (rule?.normalize ? rule.normalize(raw) : raw).trim();
}

/** Applied on every keystroke: drop disallowed characters and stop at the max length. */
export function typingValue(rule: Rule, raw: string) {
  let v = rule.allow ? rule.allow(raw) : raw;
  if (rule.normalize && rule.normalize === normalizePhone) v = normalizePhone(v);
  return v.slice(0, rule.max);
}

/* ───────── customers ───────── */

export const CUSTOM_FIELD_LIMITS = { count: 30, label: 40, value: 200 };

export const CUSTOMER_RULES: Record<string, Rule> = {
  name: {
    label: "Full name",
    required: true,
    max: 80,
    allow: personChars,
    check: (v) => (hasLetters(v) ? undefined : "Enter the full name (letters only, at least 2)"),
  },
  phone: { label: "Mobile number", required: true, max: 10, normalize: normalizePhone, allow: onlyDigits, check: checkPhone },
  altPhone: {
    label: "Alternate number",
    max: 10,
    normalize: normalizePhone,
    allow: onlyDigits,
    check: (v, all) => checkPhone(v) ?? (v === normalizePhone(all.phone ?? "") ? "Alternate number must be different from the mobile number" : undefined),
  },
  email: {
    label: "Email",
    max: 100,
    normalize: (v) => v.replace(/\s/g, "").toLowerCase(),
    allow: (v) => v.replace(/\s/g, ""),
    check: (v) => (EMAIL_RE.test(v) && !v.includes("..") ? undefined : "Enter a valid email, e.g. name@gmail.com"),
  },
  occupation: { label: "Occupation", max: 60, allow: placeChars, check: (v) => (hasLetters(v) ? undefined : "Enter a valid occupation") },
  city: { label: "City", max: 50, allow: placeChars, check: (v) => (hasLetters(v) ? undefined : "Enter a valid city name") },
  pan: {
    label: "PAN",
    max: 10,
    normalize: (v) => v.replace(/\s/g, "").toUpperCase(),
    allow: (v) => v.toUpperCase().replace(/[^A-Z0-9]/g, ""),
    check: (v) => (PAN_RE.test(v) ? undefined : "PAN must be 5 letters, 4 digits, 1 letter (e.g. ABCDE1234F)"),
  },
  aadhaarLast4: { label: "Aadhaar (last 4 digits)", max: 4, allow: onlyDigits, check: (v) => (/^\d{4}$/.test(v) ? undefined : "Enter exactly 4 digits") },
  address: { label: "Address", max: 300 },
  notes: { label: "Notes", max: 1000 },
};

/* ───────── loans ───────── */

export const LOAN_TYPES = [
  "Home Loan",
  "Personal Loan",
  "Business Loan",
  "Car Loan",
  "Two-Wheeler Loan",
  "Loan Against Property",
  "Education Loan",
  "Gold Loan",
  "Other",
];

export const LOAN_LIMITS = {
  minPrincipal: 1000,
  maxPrincipal: 1_000_000_000, // ₹100 crore
  maxRate: 50,
  maxMonths: 480, // 40 years
  earliestDate: "2000-01-01",
  futureMonths: 24, // first EMI at most 2 years ahead
};

const latestFirstEmi = () => addMonthsISO(todayISO(), LOAN_LIMITS.futureMonths);

export const LOAN_RULES: Record<string, Rule> = {
  loanType: { label: "Loan type", required: true, max: 40, check: (v) => (LOAN_TYPES.includes(v) ? undefined : "Pick a loan type from the list") },
  accountNumber: {
    label: "Loan account number",
    max: 30,
    normalize: (v) => v.replace(/\s/g, "").toUpperCase(),
    allow: (v) => v.toUpperCase().replace(/[^A-Z0-9/-]/g, ""),
    check: (v) => (v.length < 4 ? "Account number looks too short" : undefined),
  },
  principal: {
    label: "Loan amount",
    required: true,
    requiredMsg: "Enter the loan amount",
    max: 13,
    normalize: (v) => v.replace(/[,\s₹]/g, ""),
    allow: (v) => decimalChars(v, 10),
    check: (v) => {
      const n = toNumber(v);
      if (!Number.isFinite(n)) return "Enter a valid amount";
      if (n < LOAN_LIMITS.minPrincipal) return `Loan amount must be at least ${moneyShort(LOAN_LIMITS.minPrincipal)}`;
      if (n > LOAN_LIMITS.maxPrincipal) return `Loan amount can be at most ${moneyShort(LOAN_LIMITS.maxPrincipal)} (₹100 crore)`;
    },
  },
  annualRate: {
    label: "Interest rate",
    required: true,
    requiredMsg: "Enter the interest rate (0 for interest-free)",
    max: 5,
    allow: (v) => decimalChars(v, 2),
    check: (v) => {
      const n = toNumber(v);
      if (!Number.isFinite(n) || n < 0 || n > LOAN_LIMITS.maxRate) return `Interest must be between 0% and ${LOAN_LIMITS.maxRate}% per year`;
    },
  },
  tenureMonths: {
    label: "Tenure",
    required: true,
    requiredMsg: "Enter the tenure",
    max: 3,
    check: (v) => {
      const n = Number(v);
      if (!Number.isInteger(n) || n < 1 || n > LOAN_LIMITS.maxMonths) return `Tenure must be between 1 month and 40 years (${LOAN_LIMITS.maxMonths} months)`;
    },
  },
  loanDate: {
    label: "Loan given on",
    required: true,
    requiredMsg: "Pick the date the loan was given",
    max: 10,
    check: (v) => {
      if (!isValidISODate(v)) return "Pick a valid date";
      if (v < LOAN_LIMITS.earliestDate) return `Date can't be before ${date(LOAN_LIMITS.earliestDate)}`;
      if (v > todayISO()) return "Loan date can't be in the future";
    },
  },
  firstEmiDate: {
    label: "First EMI date",
    required: true,
    requiredMsg: "Pick the first EMI date",
    max: 10,
    check: (v, all) => {
      if (!isValidISODate(v)) return "Pick a valid date";
      if (v < LOAN_LIMITS.earliestDate) return `Date can't be before ${date(LOAN_LIMITS.earliestDate)}`;
      if (v > latestFirstEmi()) return `First EMI can be at most 2 years ahead (${date(latestFirstEmi())})`;
      const given = (all.loanDate ?? "").trim();
      if (isValidISODate(given) && v < given) return `First EMI can't be before the loan date (${date(given)})`;
    },
  },
  processingFee: {
    label: "Processing fee",
    max: 12,
    normalize: (v) => v.replace(/[,\s₹]/g, ""),
    allow: (v) => decimalChars(v, 9),
    check: (v, all) => {
      const n = toNumber(v);
      const p = toNumber(all.principal ?? "");
      if (!Number.isFinite(n) || n < 0) return "Enter a valid amount";
      if (Number.isFinite(p) && p > 0 && n > p) return "Processing fee can't be more than the loan amount";
    },
  },
  alreadyPaid: {
    label: "EMIs already paid",
    max: 3,
    allow: onlyDigits,
    check: (v, all) => {
      const n = Number(v);
      const tenure = Number(all.tenureMonths);
      if (!Number.isInteger(n) || n < 0) return "Enter a whole number";
      if (Number.isInteger(tenure) && tenure > 0 && n > tenure) return `Can't be more than the number of EMIs (${tenure})`;
    },
  },
  notes: { label: "Notes", max: 1000 },
};

/* ───────── payments ───────── */

const money = (label: string, opts: { required?: boolean; positive?: boolean } = {}): Rule => ({
  label,
  required: opts.required,
  requiredMsg: `Enter the ${label.toLowerCase()}`,
  max: 13,
  normalize: (v) => v.replace(/[,\s₹]/g, ""),
  allow: (v) => decimalChars(v, 10),
  check: (v) => {
    const n = toNumber(v);
    if (!Number.isFinite(n) || n < 0 || (opts.positive && n === 0)) return opts.positive ? `${label} must be more than ₹0` : "Enter a valid amount";
    if (n > LOAN_LIMITS.maxPrincipal) return "Amount is too large";
  },
});

export const PAYMENT_MODES = [
  { value: "cash", label: "Cash" },
  { value: "gpay", label: "GPay / UPI" },
] as const;

export const PAYMENT_RULES: Record<string, Rule> = {
  mode: {
    label: "Paid by",
    required: true,
    requiredMsg: "Choose Cash or GPay",
    max: 10,
    check: (v) => (v === "cash" || v === "gpay" ? undefined : "Choose Cash or GPay"),
  },
  reference: {
    label: "UPI reference",
    max: 40,
    allow: (v) => v.replace(/[^A-Za-z0-9/-]/g, ""),
  },
  penalty: money("Late penalty"),
  paidOn: {
    label: "Payment date",
    required: true,
    requiredMsg: "Pick the payment date",
    max: 10,
    check: (v) => {
      if (!isValidISODate(v)) return "Pick a valid date";
      if (v < LOAN_LIMITS.earliestDate) return `Date can't be before ${date(LOAN_LIMITS.earliestDate)}`;
      if (v > todayISO()) return "Payment date can't be in the future";
    },
  },
  amount: {
    label: "Amount paid",
    required: true,
    requiredMsg: "Enter the amount paid",
    max: 13,
    normalize: (v) => v.replace(/[,\s₹]/g, ""),
    allow: (v) => decimalChars(v, 10),
    check: (v) => {
      const n = toNumber(v);
      if (!Number.isFinite(n) || n <= 0) return "Amount must be more than ₹0";
      if (n > LOAN_LIMITS.maxPrincipal) return "Amount is too large";
    },
  },
  note: { label: "Note", max: 200 },
};

/* ───────── documents and cheques (details only, no uploads) ───────── */

export const DOCUMENT_NAMES = [
  "Aadhaar card",
  "PAN card",
  "Photo",
  "Electricity bill",
  "Bank passbook / statement",
  "Rent agreement",
  "Property papers",
  "Vehicle RC book",
  "Loan agreement (stamp paper)",
  "Promissory note",
];

export const DOCUMENT_STATUSES = [
  { value: "held", label: "With us" },
  { value: "returned", label: "Returned to customer" },
] as const;

export const CHEQUE_STATUSES = ["held", "deposited", "cleared", "bounced", "returned"] as const;
export const CHEQUE_STATUS_LABEL: Record<(typeof CHEQUE_STATUSES)[number], string> = {
  held: "With us",
  deposited: "Deposited",
  cleared: "Cleared",
  bounced: "Bounced",
  returned: "Returned to customer",
};

const pastOrToday = (label: string): Rule => ({
  label,
  max: 10,
  check: (v) => {
    if (!isValidISODate(v)) return "Pick a valid date";
    if (v < LOAN_LIMITS.earliestDate) return `Date can't be before ${date(LOAN_LIMITS.earliestDate)}`;
    if (v > todayISO()) return "Date can't be in the future";
  },
});

export const DOCUMENT_RULES: Record<string, Rule> = {
  name: {
    label: "Document",
    required: true,
    requiredMsg: "Enter which document was taken",
    max: 60,
    check: (v) => (hasLetters(v) ? undefined : "Enter the document name"),
  },
  details: { label: "Details", max: 200 },
  receivedOn: pastOrToday("Taken on"),
  status: { label: "Status", required: true, max: 10, check: (v) => (v === "held" || v === "returned" ? undefined : "Pick a status") },
};

export const CHEQUE_RULES: Record<string, Rule> = {
  chequeNo: {
    label: "Cheque number",
    required: true,
    requiredMsg: "Enter the cheque number",
    max: 6,
    allow: onlyDigits,
    check: (v) => (/^\d{6}$/.test(v) ? undefined : "Cheque number must be 6 digits"),
  },
  bankName: {
    label: "Bank",
    required: true,
    requiredMsg: "Enter the customer's bank name",
    max: 60,
    allow: placeChars,
    check: (v) => (hasLetters(v) ? undefined : "Enter the bank name"),
  },
  amount: money("Amount"),
  chequeDate: {
    label: "Cheque date",
    max: 10,
    check: (v) => {
      if (!isValidISODate(v)) return "Pick a valid date";
      if (v < LOAN_LIMITS.earliestDate) return `Date can't be before ${date(LOAN_LIMITS.earliestDate)}`;
    },
  },
  status: {
    label: "Status",
    required: true,
    max: 10,
    check: (v) => ((CHEQUE_STATUSES as readonly string[]).includes(v) ? undefined : "Pick a status"),
  },
  note: { label: "Note", max: 200 },
};

export const BULK_RULES = (tenure: number): Record<string, Rule> => ({
  upTo: {
    label: "EMI number",
    required: true,
    requiredMsg: "Enter an EMI number",
    max: 3,
    allow: onlyDigits,
    check: (v) => {
      const n = Number(v);
      if (!Number.isInteger(n) || n < 1 || n > tenure) return `Enter a number from 1 to ${tenure}`;
    },
  },
});

/* ───────── login ───────── */

export const LOGIN_RULES: Record<string, Rule> = {
  email: { ...CUSTOMER_RULES.email, required: true, requiredMsg: "Enter your email" },
  password: { label: "Password", required: true, requiredMsg: "Enter your password", max: 200 },
};

/* ───────── calculator ───────── */

export const CALC_LIMITS = { maxYears: 40 };
