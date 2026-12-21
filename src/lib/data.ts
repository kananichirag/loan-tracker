import "server-only";
import { isValidObjectId } from "mongoose";
import { connectDB } from "./db";
import { Customer } from "@/models/Customer";
import { Loan } from "@/models/Loan";
import { todayISO, type PaymentInfo } from "./emi";
import { viewLoan, type LoanDTO, type LoanView } from "./loanView";

export { viewLoan, type LoanDTO, type LoanView };
import { toISODate } from "./format";
import { CHEQUE_STATUSES } from "./rules";

// Plain, serializable shapes passed to pages and client components.

export type CustomerDTO = {
  id: string;
  name: string;
  phone: string;
  altPhone: string;
  email: string;
  address: string;
  city: string;
  pan: string;
  aadhaarLast4: string;
  occupation: string;
  notes: string;
  customFields: { label: string; value: string }[];
  createdAt: string;
};



/* eslint-disable @typescript-eslint/no-explicit-any */
function toCustomer(c: any): CustomerDTO {
  return {
    id: String(c._id),
    name: c.name ?? "",
    phone: c.phone ?? "",
    altPhone: c.altPhone ?? "",
    email: c.email ?? "",
    address: c.address ?? "",
    city: c.city ?? "",
    pan: c.pan ?? "",
    aadhaarLast4: c.aadhaarLast4 ?? "",
    occupation: c.occupation ?? "",
    notes: c.notes ?? "",
    customFields: (c.customFields ?? []).map((f: any) => ({ label: f.label ?? "", value: f.value ?? "" })),
    createdAt: c.createdAt ? todayISO(new Date(c.createdAt)) : "",
  };
}

function toLoan(l: any): LoanDTO {
  const cust = l.customer && typeof l.customer === "object" && "name" in l.customer ? l.customer : null;
  return {
    id: String(l._id),
    customerId: String(cust ? cust._id : l.customer),
    customerName: cust?.name ?? "Unknown customer",
    customerPhone: cust?.phone ?? "",
    loanType: l.loanType ?? "",
    accountNumber: l.accountNumber ?? "",
    loanDate: l.loanDate ? toISODate(l.loanDate) : "",
    principal: Number(l.principal) || 0,
    annualRate: Number(l.annualRate) || 0,
    tenureMonths: Number(l.tenureMonths) || 0,
    interestType: l.interestType === "flat" ? "flat" : "reducing",
    firstEmiDate: toISODate(l.firstEmiDate),
    processingFee: Number(l.processingFee) || 0,
    status: l.status === "closed" ? "closed" : "active",
    notes: l.notes ?? "",
    payments: (l.payments ?? [])
      .map((p: any) => ({
        installmentNo: Number(p.installmentNo),
        paidOn: toISODate(p.paidOn),
        amount: Number(p.amount) || 0,
        mode: p.mode === "cash" || p.mode === "gpay" ? p.mode : "",
        reference: p.reference ?? "",
        penalty: Number(p.penalty) || 0,
        note: p.note ?? "",
      }))
      .sort((a: PaymentInfo, b: PaymentInfo) => a.installmentNo - b.installmentNo),
    documents: (l.documents ?? []).map((d: any) => ({
      id: String(d._id),
      name: d.name ?? "",
      details: d.details ?? "",
      receivedOn: d.receivedOn ? toISODate(d.receivedOn) : "",
      status: d.status === "returned" ? "returned" : "held",
    })),
    cheques: (l.cheques ?? []).map((c: any) => ({
      id: String(c._id),
      chequeNo: c.chequeNo ?? "",
      bankName: c.bankName ?? "",
      amount: Number(c.amount) || 0,
      chequeDate: c.chequeDate ? toISODate(c.chequeDate) : "",
      status: CHEQUE_STATUSES.includes(c.status) ? c.status : "held",
      note: c.note ?? "",
    })),
    createdAt: l.createdAt ? todayISO(new Date(l.createdAt)) : "",
  };
}
/* eslint-enable @typescript-eslint/no-explicit-any */


const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export async function listCustomers(q = "") {
  await connectDB();
  const query = q.trim();
  const filter = query
    ? {
        $or: ["name", "phone", "email", "city", "pan"].map((f) => ({
          [f]: { $regex: escapeRegex(query), $options: "i" },
        })),
      }
    : {};
  const [customers, counts] = await Promise.all([
    Customer.find(filter).sort({ createdAt: -1 }).lean(),
    Loan.aggregate<{ _id: unknown; total: number; active: number; amount: number }>([
      {
        $group: {
          _id: "$customer",
          total: { $sum: 1 },
          active: { $sum: { $cond: [{ $eq: ["$status", "active"] }, 1, 0] } },
          amount: { $sum: "$principal" },
        },
      },
    ]),
  ]);
  const byId = new Map(counts.map((c) => [String(c._id), c]));
  return customers.map((c) => {
    const k = byId.get(String(c._id));
    return { ...toCustomer(c), loanCount: k?.total ?? 0, activeLoans: k?.active ?? 0, totalBorrowed: k?.amount ?? 0 };
  });
}

/** One page of customers, newest first, with their loan counts. */
export async function listCustomersPage(q = "", page = 1, size = 20) {
  await connectDB();
  const query = q.trim();
  const filter = query
    ? {
        $or: ["name", "phone", "email", "city", "pan"].map((f) => ({
          [f]: { $regex: escapeRegex(query), $options: "i" },
        })),
      }
    : {};
  const total = await Customer.countDocuments(filter);
  const last = Math.max(1, Math.ceil(total / size));
  const safePage = Math.min(Math.max(1, page), last);
  const customers = await Customer.find(filter)
    .sort({ createdAt: -1, _id: -1 })
    .skip((safePage - 1) * size)
    .limit(size)
    .lean();
  const ids = customers.map((c) => c._id);
  const counts = ids.length
    ? await Loan.aggregate<{ _id: unknown; total: number; active: number; amount: number }>([
        { $match: { customer: { $in: ids } } },
        {
          $group: {
            _id: "$customer",
            total: { $sum: 1 },
            active: { $sum: { $cond: [{ $eq: ["$status", "active"] }, 1, 0] } },
            amount: { $sum: "$principal" },
          },
        },
      ])
    : [];
  const byId = new Map(counts.map((c) => [String(c._id), c]));
  const items = customers.map((c) => {
    const k = byId.get(String(c._id));
    return { ...toCustomer(c), loanCount: k?.total ?? 0, activeLoans: k?.active ?? 0, totalBorrowed: k?.amount ?? 0 };
  });
  return { items, total, page: safePage };
}

export async function getCustomer(id: string) {
  if (!isValidObjectId(id)) return null;
  await connectDB();
  const c = await Customer.findById(id).lean();
  return c ? toCustomer(c) : null;
}

export async function getCustomerWithLoans(id: string) {
  if (!isValidObjectId(id)) return null;
  await connectDB();
  const [c, loans] = await Promise.all([
    Customer.findById(id).lean(),
    Loan.find({ customer: id }).populate("customer", "name phone").sort({ createdAt: -1 }).lean(),
  ]);
  if (!c) return null;
  const today = todayISO();
  return { customer: toCustomer(c), loans: loans.map((l) => viewLoan(toLoan(l), today)) };
}

export async function listLoans(filter: { status?: string; q?: string; customerId?: string } = {}) {
  await connectDB();
  const mongoFilter: Record<string, unknown> = {};
  if (filter.status === "active" || filter.status === "closed") mongoFilter.status = filter.status;
  if (filter.customerId && isValidObjectId(filter.customerId)) mongoFilter.customer = filter.customerId;
  const loans = await Loan.find(mongoFilter).populate("customer", "name phone").sort({ createdAt: -1 }).lean();
  const today = todayISO();
  let views = loans.map((l) => viewLoan(toLoan(l), today));
  const q = filter.q?.trim().toLowerCase();
  if (q) {
    views = views.filter((l) =>
      [l.customerName, l.customerPhone, l.loanType, l.accountNumber, ...l.cheques.map((c) => c.chequeNo)].some((v) => v.toLowerCase().includes(q)),
    );
  }
  return views;
}

/** The stored loan without its computed schedule (sent to the browser after a change). */
export async function getLoanDTO(id: string) {
  if (!isValidObjectId(id)) return null;
  await connectDB();
  const l = await Loan.findById(id).populate("customer", "name phone").lean();
  return l ? toLoan(l) : null;
}

export async function getLoan(id: string) {
  if (!isValidObjectId(id)) return null;
  await connectDB();
  const l = await Loan.findById(id).populate("customer", "name phone").lean();
  return l ? viewLoan(toLoan(l)) : null;
}

export async function countCustomers() {
  await connectDB();
  return Customer.countDocuments();
}
