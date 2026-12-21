import { NextResponse, type NextRequest } from "next/server";
import { getAdmin } from "@/lib/auth";
import type { ActionState } from "@/lib/validate";
import { login, logout } from "@/server/auth";
import { deleteCustomer, saveCustomer } from "@/server/customers";
import { deleteLoan, markPaid, markPaidUpTo, saveLoan, setLoanStatus, undoPayment } from "@/server/loans";
import { deleteCheque, deleteDocument, saveCheque, saveDocument } from "@/server/papers";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type Handler = (q: URLSearchParams, fd: FormData) => Promise<ActionState>;

// Every write in the app goes through one of these. Validation and DB code live in src/server.
const OPS: Record<string, Handler> = {
  login: (_q, fd) => login({}, fd),
  logout: async () => {
    await logout();
    return { ok: true };
  },
  saveCustomer: (q, fd) => saveCustomer(q.get("id") || null, {}, fd),
  deleteCustomer: (q) => deleteCustomer(q.get("id") ?? ""),
  saveLoan: (q, fd) => saveLoan(q.get("id") || null, q.get("customerId") ?? "", {}, fd),
  deleteLoan: (q) => deleteLoan(q.get("id") ?? ""),
  markPaid: (q, fd) => markPaid(q.get("loanId") ?? "", Number(q.get("no")), {}, fd),
  undoPayment: (q) => undoPayment(q.get("loanId") ?? "", Number(q.get("no"))),
  markPaidUpTo: (q, fd) => markPaidUpTo(q.get("loanId") ?? "", {}, fd),
  saveDocument: (q, fd) => saveDocument(q.get("loanId") ?? "", q.get("itemId") || null, fd),
  deleteDocument: (q) => deleteDocument(q.get("loanId") ?? "", q.get("itemId") ?? ""),
  saveCheque: (q, fd) => saveCheque(q.get("loanId") ?? "", q.get("itemId") || null, fd),
  deleteCheque: (q) => deleteCheque(q.get("loanId") ?? "", q.get("itemId") ?? ""),
  setLoanStatus: (q) => setLoanStatus(q.get("id") ?? "", q.get("status") === "closed" ? "closed" : "active"),
};

export async function POST(req: NextRequest, { params }: { params: Promise<{ op: string }> }) {
  const { op } = await params;
  const handler = OPS[op];
  if (!handler) return NextResponse.json({ error: "Unknown operation" }, { status: 404 });

  // Block cross-site requests (the session cookie is SameSite=Lax as a second guard).
  const origin = req.headers.get("origin");
  if (origin && new URL(origin).host !== req.headers.get("host")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  if (op !== "login" && !(await getAdmin())) {
    return NextResponse.json({ error: "Your session has expired. Please sign in again." }, { status: 401 });
  }

  try {
    const fd = req.headers.get("content-type")?.includes("form") ? await req.formData() : new FormData();
    const result = await handler(req.nextUrl.searchParams, fd);
    return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    console.error(`api/do/${op}`, e);
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
