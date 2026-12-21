import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ConfirmAction } from "@/components/ConfirmAction";
import { Empty, Icon, IconTile, LoanStatusBadge, PageHeader, Progress, StatCard } from "@/components/ui";
import { getCustomerWithLoans } from "@/lib/data";
import { date, initials, money, moneyShort } from "@/lib/format";

export const metadata: Metadata = { title: "Customer" };

export default async function CustomerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const data = await getCustomerWithLoans(id);
  if (!data) notFound();
  const { customer: c, loans } = data;

  const active = loans.filter((l) => l.status === "active");
  const totals = loans.reduce(
    (t, l) => ({
      borrowed: t.borrowed + l.principal,
      paid: t.paid + l.summary.amountPaid,
      outstanding: t.outstanding + (l.status === "active" ? l.summary.principalOutstanding : 0),
      overdue: t.overdue + l.summary.overdueCount,
    }),
    { borrowed: 0, paid: 0, outstanding: 0, overdue: 0 },
  );

  const details: [string, string][] = [
    ["Mobile", c.phone],
    ["Alternate", c.altPhone],
    ["Email", c.email],
    ["Occupation", c.occupation],
    ["City", c.city],
    ["PAN", c.pan],
    ["Aadhaar", c.aadhaarLast4 ? `XXXX XXXX ${c.aadhaarLast4}` : ""],
    ["Customer since", date(c.createdAt)],
  ];

  return (
    <>
      <PageHeader
        back={{ href: "/customers", label: "Customers" }}
        eyebrow="Customer"
        title={
          <span className="flex" style={{ gap: 14 }}>
            <span className="avatar lg">{initials(c.name)}</span>
            <span style={{ minWidth: 0, overflowWrap: "anywhere" }}>{c.name}</span>
          </span>
        }
        actions={
          <>
            <Link prefetch={false} href={`/customers/${c.id}/loans/new`} className="btn btn-primary">
              <Icon name="add-dark" size={20} /> Add loan
            </Link>
            <Link prefetch={false} href={`/customers/${c.id}/edit`} className="btn btn-outline">
              <Icon name="edit" size={18} /> Edit
            </Link>
            <a href={`/api/export?customer=${c.id}`} className="btn btn-outline" download>
              <Icon name="export" size={18} /> Excel
            </a>
          </>
        }
      />

      <div className="flex wrap" style={{ gap: 8, marginBottom: 20 }}>
        <a href={`tel:${c.phone.replace(/\s/g, "")}`} className="btn btn-outline btn-sm">
          <Icon name="phone" size={18} /> Call
        </a>
        {c.email && (
          <a href={`mailto:${c.email}`} className="btn btn-outline btn-sm">
            <Icon name="mail" size={18} /> Email
          </a>
        )}
      </div>

      <div className="stats">
        <StatCard icon="loan" label="Loans" value={loans.length} hint={`${active.length} active`} />
        <StatCard icon="bank" label="Total borrowed" value={moneyShort(totals.borrowed)} />
        <StatCard icon="money" label="Paid so far" value={moneyShort(totals.paid)} />
        <StatCard
          icon={totals.overdue ? "alert" : "interest"}
          label={totals.overdue ? "Overdue EMIs" : "Principal left"}
          value={totals.overdue ? totals.overdue : moneyShort(totals.outstanding)}
          hint={totals.overdue ? `${moneyShort(totals.outstanding)} principal left` : undefined}
          alert={totals.overdue > 0}
        />
      </div>

      <div className="grid-main section">
        <div className="card">
          <div className="card-head">
            <div className="title">
              <IconTile name="loan" />
              <h2>Loans</h2>
            </div>
          </div>
          {loans.length === 0 ? (
            <Empty
              icon="loan"
              title="No loans yet"
              text="Add this customer's loan to calculate the EMI and start tracking."
              action={
                <Link prefetch={false} href={`/customers/${c.id}/loans/new`} className="btn btn-primary">
                  Add loan
                </Link>
              }
            />
          ) : (
            loans.map((l) => (
              <Link prefetch={false} key={l.id} href={`/loans/${l.id}`} className="list-item" style={{ alignItems: "flex-start" }}>
                <IconTile name="loan" />
                <div className="grow">
                  <div className="flex-between">
                    <div className="title">{l.loanType}</div>
                    <LoanStatusBadge status={l.status} />
                  </div>
                  <div className="meta">
                    {l.loanDate ? `Given ${date(l.loanDate)} · ` : ""}
                    {moneyShort(l.principal)} · {l.annualRate}% · {l.tenureMonths} months
                  </div>
                  <div className="flex-between small" style={{ margin: "8px 0 6px" }}>
                    <span>
                      EMI <strong className="num">{money(l.summary.emi)}</strong>
                    </span>
                    <span className="muted">
                      {l.summary.paidCount}/{l.tenureMonths} paid
                    </span>
                  </div>
                  <Progress value={l.summary.progressPct} />
                  <div className="small" style={{ marginTop: 6 }}>
                    {l.summary.overdueCount > 0 ? (
                      <span className="text-red">
                        {l.summary.overdueCount} overdue · {money(l.summary.overdueAmount)}
                      </span>
                    ) : l.summary.nextDue ? (
                      <span className="muted">Next EMI {date(l.summary.nextDue.dueDate)}</span>
                    ) : (
                      <span className="text-green">All EMIs paid</span>
                    )}
                  </div>
                </div>
              </Link>
            ))
          )}
        </div>

        <div>
          <div className="card card-pad">
            <h3 style={{ marginBottom: 14 }}>Details</h3>
            <dl className="kv-rows">
              {details
                .filter(([, v]) => v)
                .map(([k, v]) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd style={{ overflowWrap: "anywhere" }}>{v}</dd>
                  </div>
                ))}
            </dl>
            {c.address && (
              <>
                <div className="divider" />
                <div className="small muted" style={{ fontWeight: 600 }}>
                  ADDRESS
                </div>
                <p style={{ whiteSpace: "pre-line" }}>{c.address}</p>
              </>
            )}
          </div>

          {c.customFields.length > 0 && (
            <div className="card card-pad section">
              <h3 style={{ marginBottom: 14 }}>Extra details</h3>
              <dl className="kv-rows">
                {c.customFields.map((f, i) => (
                  <div key={i}>
                    <dt>{f.label}</dt>
                    <dd style={{ overflowWrap: "anywhere" }}>{f.value || "—"}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}

          {c.notes && (
            <div className="card card-pad section">
              <h3 style={{ marginBottom: 10 }}>Notes</h3>
              <p style={{ whiteSpace: "pre-line" }}>{c.notes}</p>
            </div>
          )}

          <div className="section">
            <ConfirmAction
              op="deleteCustomer"
              params={{ id: c.id }}
              confirm={{
                title: `Delete ${c.name}?`,
                message: loans.length
                  ? `This also deletes their ${loans.length} loan${loans.length > 1 ? "s" : ""}, every payment record and the document and cheque notes. This cannot be undone.`
                  : "This cannot be undone.",
                confirmLabel: "Delete customer",
                tone: "danger",
                icon: "delete",
              }}
              className="btn btn-danger btn-block"
            >
              <Icon name="delete" size={18} /> Delete customer
            </ConfirmAction>
          </div>
        </div>
      </div>
    </>
  );
}
