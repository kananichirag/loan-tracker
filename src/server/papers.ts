import "server-only";

// Documents and cheques taken from a customer for a loan. Details only: no files or images are uploaded.

import { isValidObjectId } from "mongoose";
import { requireAdmin } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { getLoanDTO } from "@/lib/data";
import { round2 } from "@/lib/emi";
import { CHEQUE_RULES, DOCUMENT_RULES, cleanValue, validateAll, type Rule } from "@/lib/rules";
import { friendlyError, str, type ActionState } from "@/lib/validate";
import { Loan } from "@/models/Loan";

const utcDate = (iso: string) => (iso ? new Date(`${iso}T00:00:00Z`) : null);

const MAX_ITEMS = 50;

function read(rules: Record<string, Rule>, fd: FormData) {
  const raw: Record<string, string> = {};
  for (const key of Object.keys(rules)) raw[key] = str(fd, key);
  const fieldErrors = validateAll(rules, raw);
  const val = (k: string) => cleanValue(rules[k], raw[k]);
  return { fieldErrors, val };
}

/** Adds (no itemId) or updates (itemId) one entry in loan.documents / loan.cheques. */
async function saveItem(
  list: "documents" | "cheques",
  loanId: string,
  itemId: string | null,
  data: Record<string, unknown>,
  what: string,
): Promise<ActionState> {
  if (!isValidObjectId(loanId)) return { error: "Loan not found." };
  if (itemId && !isValidObjectId(itemId)) return { error: `This ${what} no longer exists.` };
  try {
    await connectDB();
    if (itemId) {
      const set = Object.fromEntries(Object.entries(data).map(([k, v]) => [`${list}.$.${k}`, v]));
      const res = await Loan.updateOne({ _id: loanId, [`${list}._id`]: itemId }, { $set: set }, { runValidators: true });
      if (res.matchedCount === 0) return { error: `This ${what} no longer exists.` };
    } else {
      const res = await Loan.updateOne(
        { _id: loanId, [`${list}.${MAX_ITEMS - 1}`]: { $exists: false } },
        { $push: { [list]: data } },
        { runValidators: true },
      );
      if (res.matchedCount === 0) {
        return (await Loan.exists({ _id: loanId })) ? { error: `Up to ${MAX_ITEMS} ${what}s per loan.` } : { error: "Loan not found." };
      }
    }
  } catch (e) {
    console.error(`save ${list}`, e);
    return { error: friendlyError(e) };
  }
  return { ok: true, message: itemId ? `${capital(what)} updated.` : `${capital(what)} added.`, loan: await getLoanDTO(loanId) };
}

async function deleteItem(list: "documents" | "cheques", loanId: string, itemId: string, what: string): Promise<ActionState> {
  if (!isValidObjectId(loanId) || !isValidObjectId(itemId)) return { error: "Not found." };
  try {
    await connectDB();
    await Loan.updateOne({ _id: loanId }, { $pull: { [list]: { _id: itemId } } });
  } catch (e) {
    console.error(`delete ${list}`, e);
    return { error: friendlyError(e) };
  }
  return { ok: true, message: `${capital(what)} removed.`, loan: await getLoanDTO(loanId) };
}

const capital = (s: string) => s[0].toUpperCase() + s.slice(1);

export async function saveDocument(loanId: string, itemId: string | null, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const { fieldErrors, val } = read(DOCUMENT_RULES, fd);
  if (Object.keys(fieldErrors).length) return { error: "Please fix the highlighted fields.", fieldErrors };
  return saveItem(
    "documents",
    loanId,
    itemId,
    {
      name: val("name").replace(/\s+/g, " "),
      details: val("details"),
      receivedOn: utcDate(val("receivedOn")),
      status: val("status"),
    },
    "document",
  );
}

export async function deleteDocument(loanId: string, itemId: string): Promise<ActionState> {
  await requireAdmin();
  return deleteItem("documents", loanId, itemId, "document");
}

export async function saveCheque(loanId: string, itemId: string | null, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const { fieldErrors, val } = read(CHEQUE_RULES, fd);
  if (Object.keys(fieldErrors).length) return { error: "Please fix the highlighted fields.", fieldErrors };
  return saveItem(
    "cheques",
    loanId,
    itemId,
    {
      chequeNo: val("chequeNo"),
      bankName: val("bankName").replace(/\s+/g, " "),
      amount: val("amount") ? round2(Number(val("amount"))) : 0,
      chequeDate: utcDate(val("chequeDate")),
      status: val("status"),
      note: val("note"),
    },
    "cheque",
  );
}

export async function deleteCheque(loanId: string, itemId: string): Promise<ActionState> {
  await requireAdmin();
  return deleteItem("cheques", loanId, itemId, "cheque");
}
