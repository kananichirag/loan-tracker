import type { Metadata } from "next";
import Link from "next/link";
import { Empty, Fit, Icon, LoanStatusBadge, PageHeader, Progress } from "@/components/ui";
import { Pagination, PAGE_SIZE, pageFrom } from "@/components/Pagination";
import { listLoans } from "@/lib/data";
import { todayISO } from "@/lib/emi";
import { date, initials, money, moneyShort } from "@/lib/format";

export const metadata: Metadata = { title: "Loans & EMIs" };

const FILTERS = [
  { key: "active", label: "Active" },
  { key: "overdue", label: "Overdue" },
  { key: "month", label: "Due this month" },
  { key: "closed", label: "Closed" },
  { key: "all", label: "All" },
];

export default async function LoansPage({ searchParams }: { searchParams: Promise<{ status?: string; q?: string; page?: string }> }) {
  const { status = "active", q = "", page: pageParam } = await searchParams;
  const filterKey = FILTERS.some((f) => f.key === status) ? status : "active";
  const onlyActive = filterKey === "overdue" || filterKey === "month";
  let allLoans = await listLoans({ status: onlyActive ? "active" : filterKey, q });
  if (filterKey === "overdue") allLoans = allLoans.filter((l) => l.summary.overdueCount > 0);
  if (filterKey === "month") {
    const thisMonth = todayISO().slice(0, 7);
    allLoans = allLoans.filter((l) => l.schedule.some((r) => r.dueDate.startsWith(thisMonth)));
  }
  const total = allLoans.length;
  const page = pageFrom(pageParam, total);
  const loans = allLoans.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const sumAmount = allLoans.reduce((s, l) => s + l.principal, 0);
  const sumLeft = allLoans.reduce((s, l) => s + l.summary.principalOutstanding, 0);

  const href = (s: string) => `/loans?status=${s}${q ? `&q=${encodeURIComponent(q)}` : ""}`;

  return (
    <>
      <PageHeader eyebrow="Tracking" title="Loans & EMIs" sub={`${total} loan${total === 1 ? "" : "s"}`} />

      <form className="toolbar" role="search">
        <input type="hidden" name="status" value={filterKey} />
        <div className="search-box">
          <Icon name="search" size={18} />
          <input name="q" type="search" defaultValue={q} className="input" placeholder="Search customer, mobile, loan type, file or cheque no." aria-label="Search loans" enterKeyHint="search" />
        </div>
        <button type="submit" className="btn btn-outline">
          Search
        </button>
      </form>
      <div className="chips" style={{ marginBottom: 16 }}>
        {FILTERS.map((f) => (
          <Link prefetch={false} key={f.key} href={href(f.key)} className={`chip${filterKey === f.key ? " active" : ""}`} scroll={false}>
            {f.label}
          </Link>
        ))}
      </div>

      {total > 0 && (
        <div className="card summary-strip">
          <div>
            <div className="k">{FILTERS.find((f) => f.key === filterKey)?.label} loans</div>
            <div className="v"><Fit>{total}</Fit></div>
          </div>
          <div>
            <div className="k">Loan amount</div>
            <div className="v"><Fit>{moneyShort(sumAmount)}</Fit></div>
          </div>
          <div>
            <div className="k">Principal left</div>
            <div className="v"><Fit>{moneyShort(sumLeft)}</Fit></div>
          </div>
        </div>
      )}

      <div className="card">
        {loans.length === 0 ? (
          <Empty icon="loan" title="No loans here" text={q ? "Try a different search." : "Loans are added from a customer's page."} />
        ) : (
          <div className="table-wrap">
            <table className="table stack">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Loan date</th>
                  <th className="right">Loan amount</th>
                  <th className="right">EMI</th>
                  <th>Paid</th>
                  <th className="right">Principal left</th>
                  <th>Next EMI</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {loans.map((l) => (
                  <tr key={l.id} className={l.summary.overdueCount ? "is-overdue" : undefined}>
                    <td className="full">
                      <span className="bank-cell">
                        <span className="avatar">{initials(l.customerName)}</span>
                        <span style={{ minWidth: 0 }}>
                          <Link prefetch={false} href={`/loans/${l.id}`} className="row-link">
                            {l.customerName}
                          </Link>
                          <span className="small muted" style={{ display: "block" }}>
                            {l.loanType}
                          </span>
                        </span>
                      </span>
                    </td>
                    <td data-label="Loan date" className="nowrap">{l.loanDate ? date(l.loanDate) : "—"}</td>
                    <td data-label="Loan amount" className="right">
                      <Fit>{moneyShort(l.principal)}</Fit>
                      <div className="small muted">
                        {l.annualRate}% · {l.tenureMonths}m
                      </div>
                    </td>
                    <td data-label="EMI" className="right">
                      <strong><Fit>{money(l.summary.emi)}</Fit></strong>
                    </td>
                    <td data-label="Paid" style={{ minWidth: 110 }}>
                      <div className="small num">
                        {l.summary.paidCount}/{l.tenureMonths}
                      </div>
                      <Progress value={l.summary.progressPct} />
                    </td>
                    <td data-label="Principal left" className="right">
                      <Fit>{moneyShort(l.summary.principalOutstanding)}</Fit>
                    </td>
                    <td data-label="Next EMI" className="nowrap">
                      {l.summary.overdueCount > 0 ? (
                        <span className="text-red small" style={{ fontWeight: 600 }}>
                          {l.summary.overdueCount} overdue
                        </span>
                      ) : l.summary.nextDue ? (
                        date(l.summary.nextDue.dueDate)
                      ) : (
                        "—"
                      )}
                    </td>
                    <td data-label="Status" className="wide-tile">
                      <LoanStatusBadge status={l.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination page={page} total={total} basePath="/loans" params={{ status: filterKey, q }} noun={total === 1 ? "loan" : "loans"} />
      </div>
    </>
  );
}
