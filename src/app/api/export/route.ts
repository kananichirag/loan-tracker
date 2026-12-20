import ExcelJS from "exceljs";
import { NextResponse, type NextRequest } from "next/server";
import { getAdmin } from "@/lib/auth";
import { getCustomerWithLoans, listCustomers, listLoans, type CustomerDTO, type LoanView } from "@/lib/data";
import { STATUS_LABEL } from "@/lib/format";
import { todayISO } from "@/lib/emi";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const INR = '"₹"#,##,##0.00';
const HEADER_FILL: ExcelJS.Fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1F1D55" } };

const xlDate = (iso: string) => (iso ? new Date(`${iso}T00:00:00Z`) : null);

function styleSheet(ws: ExcelJS.Worksheet) {
  const header = ws.getRow(1);
  header.font = { bold: true, color: { argb: "FFFFFFFF" } };
  header.fill = HEADER_FILL;
  header.alignment = { vertical: "middle" };
  header.height = 22;
  ws.views = [{ state: "frozen", ySplit: 1 }];
  ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: ws.columnCount } };
}

function build(customers: CustomerDTO[], loans: LoanView[]) {
  const wb = new ExcelJS.Workbook();
  wb.creator = "Loan Tracker";
  wb.created = new Date();

  // Customers
  const cs = wb.addWorksheet("Customers");
  cs.columns = [
    { header: "Name", key: "name", width: 26 },
    { header: "Mobile", key: "phone", width: 16 },
    { header: "Alternate", key: "altPhone", width: 16 },
    { header: "Email", key: "email", width: 28 },
    { header: "Occupation", key: "occupation", width: 20 },
    { header: "City", key: "city", width: 16 },
    { header: "Address", key: "address", width: 36 },
    { header: "PAN", key: "pan", width: 13 },
    { header: "Aadhaar (last 4)", key: "aadhaarLast4", width: 15 },
    { header: "Extra details", key: "custom", width: 44 },
    { header: "Notes", key: "notes", width: 36 },
    { header: "Loans", key: "loans", width: 8 },
    { header: "Added on", key: "createdAt", width: 13, style: { numFmt: "dd-mmm-yyyy" } },
  ];
  for (const c of customers) {
    cs.addRow({
      ...c,
      custom: c.customFields.map((f) => `${f.label}: ${f.value}`).join("\n"),
      loans: loans.filter((l) => l.customerId === c.id).length,
      createdAt: xlDate(c.createdAt),
    });
  }
  cs.getColumn("custom").alignment = { wrapText: true, vertical: "top" };
  styleSheet(cs);

  // Loans
  const ls = wb.addWorksheet("Loans");
  ls.columns = [
    { header: "Customer", key: "customerName", width: 24 },
    { header: "Mobile", key: "customerPhone", width: 15 },
    { header: "Bank", key: "bankName", width: 22 },
    { header: "Loan type", key: "loanType", width: 18 },
    { header: "Account no.", key: "accountNumber", width: 18 },
    { header: "Loan amount", key: "principal", width: 15, style: { numFmt: INR } },
    { header: "Interest % p.a.", key: "annualRate", width: 14 },
    { header: "Method", key: "interestType", width: 11 },
    { header: "Tenure (months)", key: "tenureMonths", width: 15 },
    { header: "EMI", key: "emi", width: 13, style: { numFmt: INR } },
    { header: "First EMI", key: "firstEmiDate", width: 13, style: { numFmt: "dd-mmm-yyyy" } },
    { header: "Last EMI", key: "endDate", width: 13, style: { numFmt: "dd-mmm-yyyy" } },
    { header: "Total interest", key: "totalInterest", width: 15, style: { numFmt: INR } },
    { header: "Total payable", key: "totalPayable", width: 15, style: { numFmt: INR } },
    { header: "EMIs paid", key: "paidCount", width: 10 },
    { header: "EMIs left", key: "remainingCount", width: 10 },
    { header: "Amount paid", key: "amountPaid", width: 15, style: { numFmt: INR } },
    { header: "Principal left", key: "principalOutstanding", width: 15, style: { numFmt: INR } },
    { header: "Interest paid", key: "interestPaid", width: 14, style: { numFmt: INR } },
    { header: "Overdue EMIs", key: "overdueCount", width: 13 },
    { header: "Overdue amount", key: "overdueAmount", width: 15, style: { numFmt: INR } },
    { header: "Next EMI date", key: "nextDue", width: 14, style: { numFmt: "dd-mmm-yyyy" } },
    { header: "Processing fee", key: "processingFee", width: 14, style: { numFmt: INR } },
    { header: "Status", key: "status", width: 10 },
    { header: "Notes", key: "notes", width: 30 },
  ];
  for (const l of loans) {
    const s = l.summary;
    ls.addRow({
      ...l,
      interestType: l.interestType === "flat" ? "Flat" : "Reducing",
      emi: s.emi,
      firstEmiDate: xlDate(l.firstEmiDate),
      endDate: xlDate(s.endDate),
      totalInterest: s.totalInterest,
      totalPayable: s.totalPayable,
      paidCount: s.paidCount,
      remainingCount: s.remainingCount,
      amountPaid: s.amountPaid,
      principalOutstanding: s.principalOutstanding,
      interestPaid: s.interestPaid,
      overdueCount: s.overdueCount,
      overdueAmount: s.overdueAmount,
      nextDue: s.nextDue ? xlDate(s.nextDue.dueDate) : null,
      status: l.status === "closed" ? "Closed" : "Active",
    });
  }
  styleSheet(ls);

  // EMI schedule
  const ss = wb.addWorksheet("EMI Schedule");
  ss.columns = [
    { header: "Customer", key: "customer", width: 24 },
    { header: "Bank", key: "bank", width: 22 },
    { header: "Account no.", key: "account", width: 18 },
    { header: "EMI #", key: "no", width: 8 },
    { header: "Due date", key: "dueDate", width: 13, style: { numFmt: "dd-mmm-yyyy" } },
    { header: "EMI", key: "emi", width: 13, style: { numFmt: INR } },
    { header: "Principal", key: "principal", width: 13, style: { numFmt: INR } },
    { header: "Interest", key: "interest", width: 13, style: { numFmt: INR } },
    { header: "Balance left", key: "balance", width: 15, style: { numFmt: INR } },
    { header: "Status", key: "status", width: 15 },
    { header: "Paid on", key: "paidOn", width: 13, style: { numFmt: "dd-mmm-yyyy" } },
    { header: "Amount paid", key: "paidAmount", width: 14, style: { numFmt: INR } },
    { header: "Payment note", key: "note", width: 26 },
  ];
  for (const l of loans) {
    for (const r of l.schedule) {
      const row = ss.addRow({
        customer: l.customerName,
        bank: l.bankName,
        account: l.accountNumber,
        no: r.no,
        dueDate: xlDate(r.dueDate),
        emi: r.emi,
        principal: r.principal,
        interest: r.interest,
        balance: r.balance,
        status: STATUS_LABEL[r.status],
        paidOn: r.payment ? xlDate(r.payment.paidOn) : null,
        paidAmount: r.payment?.amount ?? null,
        note: r.payment?.note ?? "",
      });
      if (r.status === "overdue") row.getCell("status").font = { color: { argb: "FFB3261E" }, bold: true };
      if (r.status === "paid") row.getCell("status").font = { color: { argb: "FF2F7D5B" } };
    }
  }
  styleSheet(ss);
  return wb;
}

export async function GET(req: NextRequest) {
  if (!(await getAdmin())) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  try {
    const customerId = req.nextUrl.searchParams.get("customer");
    let customers: CustomerDTO[];
    let loans: LoanView[];
    let name = `loan-tracker-${todayISO()}`;

    if (customerId) {
      const data = await getCustomerWithLoans(customerId);
      if (!data) return NextResponse.json({ error: "Customer not found" }, { status: 404 });
      customers = [data.customer];
      loans = data.loans;
      name = `${data.customer.name.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "") || "customer"}-${todayISO()}`;
    } else {
      [customers, loans] = await Promise.all([listCustomers(), listLoans()]);
    }

    const buffer = await build(customers, loans).xlsx.writeBuffer();
    return new NextResponse(new Uint8Array(buffer as ArrayBuffer), {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${name}.xlsx"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (e) {
    console.error("export", e);
    return NextResponse.json({ error: "Export failed. Please try again." }, { status: 500 });
  }
}
