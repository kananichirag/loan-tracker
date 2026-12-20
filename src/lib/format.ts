// Formatting is done by hand (not Intl) so the server and every phone browser
// produce exactly the same text — no hydration mismatches, no "Sep" vs "Sept".

/** Indian digit grouping: 1234567 → "12,34,567". */
function groupIndian(intPart: string) {
  if (intPart.length <= 3) return intPart;
  const last3 = intPart.slice(-3);
  const rest = intPart.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ",");
  return `${rest},${last3}`;
}

function formatIndian(n: number, decimals: number) {
  const value = Number.isFinite(n) ? n : 0;
  const neg = value < 0;
  const [intPart, frac] = Math.abs(value).toFixed(decimals).split(".");
  return `${neg ? "-" : ""}${groupIndian(intPart)}${frac ? `.${frac}` : ""}`;
}

/** ₹1,23,456.78 */
export const money = (n: number | null | undefined) => {
  const s = formatIndian(Number(n) || 0, 2);
  return s.startsWith("-") ? `-₹${s.slice(1)}` : `₹${s}`;
};
/** ₹1,23,457 — for headline numbers */
export const moneyShort = (n: number | null | undefined) => {
  const s = formatIndian(Math.round(Number(n) || 0), 0);
  return s.startsWith("-") ? `-₹${s.slice(1)}` : `₹${s}`;
};
export const number = (n: number | null | undefined) => formatIndian(Number(n) || 0, 0);

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTHS_LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** "2026-01-05" → "05 Jan 2026" */
export function date(iso: string | null | undefined) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso ?? "");
  if (!m) return "—";
  const month = MONTHS[Number(m[2]) - 1];
  return month ? `${m[3]} ${month} ${m[1]}` : "—";
}

/** "2026-12-20" → "December 2026" */
export function monthLabel(iso: string) {
  const m = /^(\d{4})-(\d{2})/.exec(iso ?? "");
  const month = m ? MONTHS_LONG[Number(m[2]) - 1] : undefined;
  return m && month ? `${month} ${m[1]}` : "";
}

export const toISODate = (d: Date | string | null | undefined) =>
  d ? new Date(d).toISOString().slice(0, 10) : "";

export const STATUS_LABEL = {
  paid: "Paid",
  overdue: "Overdue",
  due: "Due this month",
  upcoming: "Upcoming",
  closed: "Closed",
} as const;

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}
