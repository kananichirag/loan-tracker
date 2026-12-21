// EMI engine. Pure functions, safe to run on the server and in the browser.
// All dates are "YYYY-MM-DD" strings so nothing shifts with time zones.

export type InterestType = "reducing" | "flat";

export type LoanTerms = {
  principal: number;
  annualRate: number; // percent per year, e.g. 10.5
  tenureMonths: number;
  interestType: InterestType;
  firstEmiDate: string; // YYYY-MM-DD
};

export type PaymentMode = "cash" | "gpay" | "";

export type PaymentInfo = {
  installmentNo: number;
  paidOn: string; // YYYY-MM-DD
  amount: number;
  /** How the customer paid. "" for old or bulk-marked payments. */
  mode?: PaymentMode;
  /** UPI / GPay transaction id. */
  reference?: string;
  /** Late-payment penalty taken with this EMI. Kept apart from the EMI amount. */
  penalty?: number;
  note?: string;
};

export type EmiStatus = "paid" | "overdue" | "due" | "upcoming" | "closed";

export type ScheduleRow = {
  no: number;
  dueDate: string;
  emi: number;
  principal: number;
  interest: number;
  balance: number; // principal left after this EMI
  status: EmiStatus;
  payment?: PaymentInfo;
};

export type LoanSummary = {
  emi: number;
  totalPayable: number;
  totalInterest: number;
  paidCount: number;
  remainingCount: number;
  amountPaid: number;
  /** Late penalties collected. Not part of amountPaid or any balance. */
  penaltyPaid: number;
  principalPaid: number;
  principalOutstanding: number;
  interestPaid: number;
  interestRemaining: number;
  balancePayable: number; // all unpaid EMIs added up
  overdueCount: number;
  overdueAmount: number;
  nextDue: ScheduleRow | null;
  endDate: string;
  progressPct: number;
};

export const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

/** Today's date in India as YYYY-MM-DD. */
export function todayISO(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export function isValidISODate(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

/** Add months, keeping the day but clamping to month end (31 Jan + 1 → 28/29 Feb). */
export function addMonthsISO(iso: string, months: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  const total = y * 12 + (m - 1) + months;
  const ny = Math.floor(total / 12);
  const nm = total % 12;
  const lastDay = new Date(Date.UTC(ny, nm + 1, 0)).getUTCDate();
  const day = Math.min(d, lastDay);
  return `${String(ny).padStart(4, "0")}-${String(nm + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

/** Monthly EMI for the given terms. */
export function calcEmi(t: Pick<LoanTerms, "principal" | "annualRate" | "tenureMonths" | "interestType">): number {
  const P = Number(t.principal);
  const n = Math.round(Number(t.tenureMonths));
  const rate = Number(t.annualRate);
  if (!(P > 0) || !(n > 0) || !(rate >= 0)) return 0;
  if (t.interestType === "flat") {
    const totalInterest = (P * rate * n) / 1200;
    return round2((P + totalInterest) / n);
  }
  const r = rate / 1200;
  if (r === 0) return round2(P / n);
  const f = Math.pow(1 + r, n);
  return round2((P * r * f) / (f - 1));
}

export function termsAreValid(t: Partial<LoanTerms>): t is LoanTerms {
  return (
    Number(t.principal) > 0 &&
    Number(t.annualRate) >= 0 &&
    Number(t.annualRate) <= 100 &&
    Number.isInteger(Number(t.tenureMonths)) &&
    Number(t.tenureMonths) >= 1 &&
    Number(t.tenureMonths) <= 600 &&
    typeof t.firstEmiDate === "string" &&
    isValidISODate(t.firstEmiDate)
  );
}

/** Full month-by-month schedule with the status of each EMI. */
export function buildSchedule(
  t: LoanTerms,
  payments: PaymentInfo[] = [],
  options: { today?: string; loanClosed?: boolean } = {},
): ScheduleRow[] {
  if (!termsAreValid(t)) return [];
  const today = options.today ?? todayISO();
  const thisMonth = today.slice(0, 7);
  const n = Math.round(t.tenureMonths);
  const P = t.principal;
  const emi = calcEmi(t);
  const r = t.annualRate / 1200;
  const paidMap = new Map(payments.map((p) => [p.installmentNo, p]));

  const flatInterest = t.interestType === "flat" ? round2((P * t.annualRate * n) / 1200 / n) : 0;
  const flatPrincipal = round2(P / n);

  const rows: ScheduleRow[] = [];
  let balance = P;
  for (let i = 1; i <= n; i++) {
    let interest: number;
    let principal: number;
    if (t.interestType === "flat") {
      interest = flatInterest;
      principal = i === n ? round2(balance) : flatPrincipal;
    } else {
      interest = round2(balance * r);
      principal = i === n ? round2(balance) : round2(emi - interest);
    }
    balance = round2(balance - principal);
    if (balance < 0.005) balance = 0;
    const rowEmi = i === n ? round2(principal + interest) : emi;
    const dueDate = addMonthsISO(t.firstEmiDate, i - 1);
    const payment = paidMap.get(i);

    let status: EmiStatus;
    if (payment) status = "paid";
    else if (options.loanClosed) status = "closed";
    else if (dueDate < today) status = "overdue";
    else if (dueDate.slice(0, 7) === thisMonth) status = "due";
    else status = "upcoming";

    rows.push({ no: i, dueDate, emi: rowEmi, principal, interest, balance, status, payment });
  }
  return rows;
}

export function summarize(t: LoanTerms, rows: ScheduleRow[]): LoanSummary {
  const emi = calcEmi(t);
  let totalPayable = 0;
  let totalInterest = 0;
  let paidCount = 0;
  let amountPaid = 0;
  let penaltyPaid = 0;
  let principalPaid = 0;
  let interestPaid = 0;
  let overdueCount = 0;
  let overdueAmount = 0;
  let nextDue: ScheduleRow | null = null;

  for (const row of rows) {
    totalPayable += row.emi;
    totalInterest += row.interest;
    if (row.status === "paid") {
      paidCount++;
      amountPaid += row.payment?.amount ?? row.emi;
      penaltyPaid += row.payment?.penalty ?? 0;
      principalPaid += row.principal;
      interestPaid += row.interest;
    } else {
      if (row.status === "overdue") {
        overdueCount++;
        overdueAmount += row.emi;
      }
      if (!nextDue && row.status !== "closed") nextDue = row;
    }
  }

  const remainingCount = rows.length - paidCount;
  return {
    emi,
    totalPayable: round2(totalPayable),
    totalInterest: round2(totalInterest),
    paidCount,
    remainingCount,
    amountPaid: round2(amountPaid),
    penaltyPaid: round2(penaltyPaid),
    principalPaid: round2(principalPaid),
    principalOutstanding: round2(Math.max(0, t.principal - principalPaid)),
    interestPaid: round2(interestPaid),
    interestRemaining: round2(Math.max(0, totalInterest - interestPaid)),
    balancePayable: round2(Math.max(0, totalPayable - rows.filter((r) => r.status === "paid").reduce((s, r) => s + r.emi, 0))),
    overdueCount,
    overdueAmount: round2(overdueAmount),
    nextDue,
    endDate: rows.length ? rows[rows.length - 1].dueDate : "",
    progressPct: rows.length ? Math.round((paidCount / rows.length) * 100) : 0,
  };
}
