import "server-only";

import { isValidObjectId } from "mongoose";
import { requireAdmin } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { getLoanDTO } from "@/lib/data";
import { buildSchedule, round2, type LoanTerms } from "@/lib/emi";
import { money, toISODate } from "@/lib/format";
import { BULK_RULES, LOAN_RULES, PAYMENT_RULES, cleanValue, validateAll } from "@/lib/rules";
import { friendlyError, str, type ActionState } from "@/lib/validate";
import { Customer } from "@/models/Customer";
import { Loan } from "@/models/Loan";

const utcDate = (iso: string) => new Date(`${iso}T00:00:00Z`);

function termsOf(l: { principal: number; annualRate: number; tenureMonths: number; interestType?: string | null; firstEmiDate: Date }): LoanTerms {
  return {
    principal: l.principal,
    annualRate: l.annualRate,
    tenureMonths: l.tenureMonths,
    interestType: l.interestType === "flat" ? "flat" : "reducing",
    firstEmiDate: toISODate(l.firstEmiDate),
  };
}

export async function saveLoan(
  loanId: string | null,
  customerId: string,
  _prev: ActionState,
  fd: FormData,
): Promise<ActionState> {
  await requireAdmin();

  // Same rules as the form (src/lib/rules.ts).
  const raw: Record<string, string> = {};
  for (const key of Object.keys(LOAN_RULES)) raw[key] = str(fd, key);
  if (loanId) raw.alreadyPaid = ""; // only used when adding a loan
  const fieldErrors = validateAll(LOAN_RULES, raw);
  if (Object.keys(fieldErrors).length) return { error: "Please fix the highlighted fields.", fieldErrors };
  const val = (k: string) => cleanValue(LOAN_RULES[k], raw[k]);

  const data = {
    loanType: val("loanType"),
    accountNumber: val("accountNumber"),
    principal: round2(Number(val("principal"))),
    annualRate: Number(val("annualRate")),
    tenureMonths: Number(val("tenureMonths")),
    interestType: str(fd, "interestType") === "flat" ? "flat" : "reducing",
    loanDate: val("loanDate"),
    firstEmiDate: val("firstEmiDate"),
    processingFee: val("processingFee") ? round2(Number(val("processingFee"))) : NaN,
    notes: val("notes"),
  };
  const alreadyPaid = val("alreadyPaid") ? Number(val("alreadyPaid")) : 0;

  const doc = {
    ...data,
    annualRate: round2(data.annualRate),
    processingFee: Number.isNaN(data.processingFee) ? 0 : data.processingFee,
    loanDate: utcDate(data.loanDate),
    firstEmiDate: utcDate(data.firstEmiDate),
  };

  let savedId: string;
  try {
    await connectDB();
    if (loanId) {
      if (!isValidObjectId(loanId)) return { error: "Loan not found." };
      const loan = await Loan.findById(loanId);
      if (!loan) return { error: "This loan no longer exists." };
      loan.set(doc);
      // Drop payments for EMIs that no longer exist after shortening the tenure.
      loan.set("payments", loan.payments.filter((p) => p.installmentNo <= doc.tenureMonths));
      await loan.save();
      savedId = loanId;
    } else {
      if (!isValidObjectId(customerId) || !(await Customer.exists({ _id: customerId })))
        return { error: "Customer not found." };
      let payments: { installmentNo: number; paidOn: Date; amount: number; mode: string; note: string }[] = [];
      if (alreadyPaid > 0) {
        const rows = buildSchedule(termsOf({ ...doc }), []);
        payments = rows.slice(0, alreadyPaid).map((r) => ({
          installmentNo: r.no,
          paidOn: utcDate(r.dueDate),
          amount: r.emi,
          mode: "",
          note: "Marked paid when loan was added",
        }));
      }
      const created = await Loan.create({ ...doc, customer: customerId, payments });
      savedId = String(created._id);
    }
  } catch (e) {
    console.error("saveLoan", e);
    return { error: friendlyError(e) };
  }

  return { ok: true, redirectTo: `/loans/${savedId}` };
}

export async function deleteLoan(loanId: string): Promise<ActionState> {
  await requireAdmin();
  if (!isValidObjectId(loanId)) return { error: "Loan not found." };
  let customerId = "";
  try {
    await connectDB();
    const loan = await Loan.findByIdAndDelete(loanId);
    customerId = loan ? String(loan.customer) : "";
  } catch (e) {
    console.error("deleteLoan", e);
    return { error: friendlyError(e) };
  }
  return { ok: true, redirectTo: customerId ? `/customers/${customerId}` : "/loans" };
}

export async function markPaid(loanId: string, installmentNo: number, _prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const raw: Record<string, string> = {};
  for (const key of Object.keys(PAYMENT_RULES)) raw[key] = str(fd, key);
  const fieldErrors = validateAll(PAYMENT_RULES, raw);
  if (Object.keys(fieldErrors).length) return { error: "Please fix the highlighted fields.", fieldErrors };
  const val = (k: string) => cleanValue(PAYMENT_RULES[k], raw[k]);
  const paidOn = val("paidOn");
  const amount = Number(val("amount"));
  const mode = val("mode") as "cash" | "gpay";
  const reference = mode === "gpay" ? val("reference") : "";
  const penalty = val("penalty") ? round2(Number(val("penalty"))) : 0;
  const note = val("note");
  if (!isValidObjectId(loanId)) return { error: "Loan not found." };

  try {
    await connectDB();
    const loan = await Loan.findById(loanId).select("tenureMonths").lean();
    if (!loan) return { error: "Loan not found." };
    if (!Number.isInteger(installmentNo) || installmentNo < 1 || installmentNo > loan.tenureMonths)
      return { error: "Invalid EMI number." };
    // Only adds the payment if this EMI isn't already marked paid (safe against double taps).
    await Loan.updateOne(
      { _id: loanId, "payments.installmentNo": { $ne: installmentNo } },
      { $push: { payments: { installmentNo, paidOn: utcDate(paidOn), amount: round2(amount), mode, reference, penalty, note } } },
    );
  } catch (e) {
    console.error("markPaid", e);
    return { error: friendlyError(e) };
  }
  const extra = penalty > 0 ? ` with ${money(penalty)} penalty` : "";
  return { ok: true, message: `EMI #${installmentNo} marked as paid${extra}.`, loan: await getLoanDTO(loanId) };
}

export async function undoPayment(loanId: string, installmentNo: number): Promise<ActionState> {
  await requireAdmin();
  if (!isValidObjectId(loanId)) return { error: "Loan not found." };
  try {
    await connectDB();
    await Loan.updateOne({ _id: loanId }, { $pull: { payments: { installmentNo } } });
  } catch (e) {
    console.error("undoPayment", e);
    return { error: friendlyError(e) };
  }
  return { ok: true, message: `EMI #${installmentNo} set back to unpaid.`, loan: await getLoanDTO(loanId) };
}

/** Marks every unpaid EMI from #1 up to #upTo as paid on its due date. */
export async function markPaidUpTo(loanId: string, _prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const upToRaw = str(fd, "upTo");
  const upTo = Number(upToRaw);
  if (!isValidObjectId(loanId)) return { error: "Loan not found." };
  try {
    await connectDB();
    const loan = await Loan.findById(loanId);
    if (!loan) return { error: "Loan not found." };
    const bulkErrors = validateAll(BULK_RULES(loan.tenureMonths), { upTo: upToRaw });
    if (bulkErrors.upTo) return { error: bulkErrors.upTo, fieldErrors: bulkErrors };
    const paid = new Set(loan.payments.map((p) => p.installmentNo));
    const rows = buildSchedule(termsOf(loan), []);
    const toAdd = rows
      .slice(0, upTo)
      .filter((r) => !paid.has(r.no))
      .map((r) => ({ installmentNo: r.no, paidOn: utcDate(r.dueDate), amount: r.emi, mode: "", note: "Bulk marked paid" }));
    if (toAdd.length === 0) return { ok: true, message: `EMIs up to #${upTo} were already paid.`, loan: await getLoanDTO(loanId) };
    await Loan.updateOne({ _id: loanId }, { $push: { payments: { $each: toAdd } } });
    return { ok: true, message: `${toAdd.length} EMI${toAdd.length > 1 ? "s" : ""} marked as paid.`, loan: await getLoanDTO(loanId) };
  } catch (e) {
    console.error("markPaidUpTo", e);
    return { error: friendlyError(e) };
  }
}

export async function setLoanStatus(loanId: string, status: "active" | "closed"): Promise<ActionState> {
  await requireAdmin();
  if (!isValidObjectId(loanId) || (status !== "active" && status !== "closed")) return { error: "Invalid request." };
  try {
    await connectDB();
    await Loan.updateOne({ _id: loanId }, { $set: { status } });
  } catch (e) {
    console.error("setLoanStatus", e);
    return { error: friendlyError(e) };
  }
  return { ok: true, message: status === "closed" ? "Loan marked as closed." : "Loan reopened.", loan: await getLoanDTO(loanId) };
}
