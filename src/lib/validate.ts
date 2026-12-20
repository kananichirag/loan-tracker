import type { LoanDTO } from "./loanView";

export type ActionState = {
  error?: string;
  fieldErrors?: Record<string, string>;
  ok?: boolean;
  message?: string;
  /** Where the browser should go next (navigation is done client-side). */
  redirectTo?: string;
  /** The loan after the change, so the loan page can update without a reload. */
  loan?: LoanDTO | null;
};

export const str = (fd: FormData, key: string) => String(fd.get(key) ?? "").trim();

/** Parses "1,50,000" or "150000.50" → 150000.5 ; returns NaN when empty/invalid. */
export function numberFrom(fd: FormData, key: string) {
  const raw = str(fd, key).replace(/[,\s₹]/g, "");
  if (raw === "") return NaN;
  const n = Number(raw);
  return Number.isFinite(n) ? n : NaN;
}

export const PHONE_RE = /^\+?[0-9][0-9\s-]{6,18}$/;
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const PAN_RE = /^[A-Z]{5}[0-9]{4}[A-Z]$/;

export function isDuplicateKeyError(e: unknown) {
  return typeof e === "object" && e !== null && (e as { code?: number }).code === 11000;
}

export function friendlyError(e: unknown): string {
  const msg = e instanceof Error ? e.message : String(e);
  if (/MONGODB_URI/.test(msg)) return "Database is not configured. Add MONGODB_URI to .env.local.";
  if (/ECONNREFUSED|ENOTFOUND|Server selection timed out|querySrv|ETIMEOUT/i.test(msg))
    return "Could not reach the database. Check your internet connection and the MongoDB Atlas network access list.";
  return "Something went wrong while saving. Please try again.";
}
