import Link from "next/link";
import { Empty, Fit, Icon, IconTile, PageHeader, StatCard, StatusBadge } from "@/components/ui";
import { countCustomers, listLoans } from "@/lib/data";
import { todayISO } from "@/lib/emi";
import { date, initials, money, moneyShort, monthLabel } from "@/lib/format";

const LIST_CAP = 6; // dashboard lists show the top few; the rest is a tap away

export default async function Dashboard() {
  const [customerCount, loans] = await Promise.all([countCustomers(), listLoans()]);
  const today = todayISO();
  const thisMonth = today.slice(0, 7);
  const active = loans.filter((l) => l.status === "active");

  const totalLent = active.reduce((s, l) => s + l.principal, 0);
  const collected = loans.reduce((s, l) => s + l.summary.amountPaid, 0);
  const outstanding = active.reduce((s, l) => s + l.summary.principalOutstanding, 0);

  // EMIs falling in this calendar month across active loans.
  const monthRows = active
    .flatMap((l) => l.schedule.filter((r) => r.dueDate.startsWith(thisMonth)).map((r) => ({ loan: l, row: r })))
    .sort((a, b) => a.row.dueDate.localeCompare(b.row.dueDate));
  const monthExpected = monthRows.reduce((s, x) => s + x.row.emi, 0);
  const monthCollected = monthRows.filter((x) => x.row.status === "paid").reduce((s, x) => s + (x.row.payment?.amount ?? x.row.emi), 0);

  const overdue = active
    .filter((l) => l.summary.overdueCount > 0)
    .map((l) => ({ loan: l, oldest: l.schedule.find((r) => r.status === "overdue")!.dueDate }))
    .sort((a, b) => a.oldest.localeCompare(b.oldest));
  const overdueAmount = overdue.reduce((s, o) => s + o.loan.summary.overdueAmount, 0);
  const overdueCount = overdue.reduce((s, o) => s + o.loan.summary.overdueCount, 0);

  // Money received, split by how it was paid. Penalties are kept apart from EMIs.
  type Bucket = { cash: number; gpay: number; other: number; penalty: number; count: number };
  const empty = (): Bucket => ({ cash: 0, gpay: 0, other: 0, penalty: 0, count: 0 });
  const allTime = empty();
  const month = empty();
  for (const l of loans) {
    for (const p of l.payments) {
      for (const b of p.paidOn.startsWith(thisMonth) ? [allTime, month] : [allTime]) {
        b[p.mode === "cash" ? "cash" : p.mode === "gpay" ? "gpay" : "other"] += p.amount;
        b.penalty += p.penalty ?? 0;
        b.count++;
      }
    }
  }
  const collectionRows: { label: string; key: keyof Omit<Bucket, "count">; hint: string }[] = [
    { label: "Cash", key: "cash", hint: "EMIs paid in cash" },
    { label: "GPay / UPI", key: "gpay", hint: "EMIs paid by GPay" },
    { label: "Not specified", key: "other", hint: "Older or bulk-marked EMIs" },
    { label: "Late penalty", key: "penalty", hint: "Kept separate from EMIs" },
  ];

  return (
    <>
      <PageHeader
        eyebrow={`Dashboard · ${date(today)}`}
        title="Shree Kuber Finance"
        sub="Customers, loans and EMIs at a glance"
        art="bank-3d"
        actions={
          <Link prefetch={false} href="/customers/new" className="btn btn-primary">
            <Icon name="add-dark" size={20} /> Add customer
          </Link>
        }
      />

      <div className="stats">
        <StatCard icon="customers" label="Customers" value={customerCount} hint={`${active.length} active loan${active.length === 1 ? "" : "s"}`} />
        <StatCard icon="bank" label="Active loan amount" value={moneyShort(totalLent)} hint={`${moneyShort(outstanding)} principal left`} />
        <StatCard
          icon="money"
          label="Collected (all time)"
          value={moneyShort(collected)}
          hint={allTime.penalty ? `+ ${moneyShort(allTime.penalty)} penalty` : "EMIs marked paid"}
        />
        <StatCard
          icon={overdueCount ? "alert" : "check"}
          label="Overdue EMIs"
          value={overdueCount}
          hint={overdueCount ? moneyShort(overdueAmount) : "All caught up"}
          alert={overdueCount > 0}
        />
      </div>

      <div className="grid-2 section">
        <div className="card">
          <div className="card-head">
            <div className="title">
              <IconTile name="calendar" />
              <div>
                <h2>EMIs in {monthLabel(today)}</h2>
                <p className="small muted">
                  {moneyShort(monthCollected)} of {moneyShort(monthExpected)} collected
                </p>
              </div>
            </div>
          </div>
          {monthRows.length === 0 ? (
            <Empty icon="calendar" title="No EMIs this month" />
          ) : (
            <div>
              {monthRows.slice(0, LIST_CAP).map(({ loan, row }) => (
                <Link prefetch={false} key={`${loan.id}-${row.no}`} href={`/loans/${loan.id}#schedule`} className="list-item">
                  <span className="avatar">{initials(loan.customerName)}</span>
                  <div className="grow">
                    <div className="title">{loan.customerName}</div>
                    <div className="meta">
                      {loan.loanType} · EMI #{row.no} · {date(row.dueDate)}
                    </div>
                  </div>
                  <div className="end">
                    <div className="num" style={{ fontWeight: 600 }}>
                      <Fit>{money(row.emi)}</Fit>
                    </div>
                    <StatusBadge status={row.status} />
                  </div>
                </Link>
              ))}
              {monthRows.length > LIST_CAP && (
                <div className="list-foot">
                  <Link prefetch={false} href="/loans?status=month" className="btn btn-ghost btn-sm">
                    View all {monthRows.length} EMIs
                  </Link>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-head">
            <div className="title">
              <IconTile name="alert" />
              <div>
                <h2>Overdue</h2>
                <p className="small muted">Loans with unpaid EMIs past their due date</p>
              </div>
            </div>
          </div>
          {overdue.length === 0 ? (
            <Empty icon="check" title="No overdue EMIs" text="Every due EMI has been marked paid." />
          ) : (
            <div>
              {overdue.slice(0, LIST_CAP).map(({ loan, oldest }) => (
                <Link prefetch={false} key={loan.id} href={`/loans/${loan.id}#schedule`} className="list-item">
                  <span className="avatar">{initials(loan.customerName)}</span>
                  <div className="grow">
                    <div className="title">{loan.customerName}</div>
                    <div className="meta">
                      {loan.loanType} · since {date(oldest)}
                    </div>
                  </div>
                  <div className="end">
                    <div className="num text-red" style={{ fontWeight: 600 }}>
                      <Fit>{money(loan.summary.overdueAmount)}</Fit>
                    </div>
                    <div className="small muted">
                      {loan.summary.overdueCount} EMI{loan.summary.overdueCount > 1 ? "s" : ""}
                    </div>
                  </div>
                </Link>
              ))}
              {overdue.length > LIST_CAP && (
                <div className="list-foot">
                  <Link prefetch={false} href="/loans?status=overdue" className="btn btn-ghost btn-sm">
                    View all {overdue.length} overdue loans
                  </Link>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="card section">
        <div className="card-head">
          <div className="title">
            <IconTile name="money" />
            <div>
              <h2>Collections</h2>
              <p className="small muted">EMIs received by cash and GPay, with late penalty shown separately</p>
            </div>
          </div>
          <Link prefetch={false} href="/loans" className="btn btn-ghost btn-sm">
            View all loans
          </Link>
        </div>
        {allTime.count === 0 ? (
          <Empty
            icon="money"
            title="No payments yet"
            text="Open a loan and tap Mark paid when a customer pays their EMI."
            action={
              <Link prefetch={false} href="/loans" className="btn btn-primary">
                Go to loans
              </Link>
            }
          />
        ) : (
          <div className="table-wrap">
            <table className="table stack">
              <thead>
                <tr>
                  <th>Paid by</th>
                  <th className="right">{monthLabel(today)}</th>
                  <th className="right">All time</th>
                </tr>
              </thead>
              <tbody>
                {collectionRows
                  .filter((r) => r.key !== "other" || allTime.other > 0)
                  .map((r) => (
                    <tr key={r.key}>
                      <td className="full">
                        <strong className={r.key === "penalty" ? "penalty-text" : undefined}>{r.label}</strong>
                        <span className="small muted" style={{ display: "block" }}>
                          {r.hint}
                        </span>
                      </td>
                      <td data-label="This month" className="right">
                        <Fit>{moneyShort(month[r.key])}</Fit>
                      </td>
                      <td data-label="All time" className="right">
                        <Fit>{moneyShort(allTime[r.key])}</Fit>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
