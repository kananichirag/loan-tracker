"use client";

import Link from "next/link";
import { useCallback, useMemo, useState } from "react";
import { date, money, moneyShort } from "@/lib/format";
import { viewLoan, type LoanDTO } from "@/lib/loanView";
import type { ActionState } from "@/lib/validate";
import { ConfirmAction } from "./ConfirmAction";
import { Schedule } from "./Schedule";
import { LoanPapers } from "./LoanPapers";
import { Fit, Icon, IconTile, LoanStatusBadge, PageHeader, Progress, StatCard } from "./ui";

/**
 * The loan page. Keeps the loan in local state: after a payment change the API returns the
 * updated loan and the schedule + totals are recomputed here instantly (same EMI engine as the server).
 */
export function LoanDetail({ initial, today }: { initial: LoanDTO; today: string }) {
  const [loanData, setLoanData] = useState(initial);
  const loan = useMemo(() => viewLoan(loanData, today), [loanData, today]);
  const s = loan.summary;
  const closed = loan.status === "closed";

  const onLoan = useCallback((res: ActionState) => {
    if (res.loan) setLoanData(res.loan);
  }, []);

  // EMI money by how it was paid. Penalties are counted on their own.
  const byMode = loan.payments.reduce(
    (t, p) => {
      t[p.mode === "cash" ? "cash" : p.mode === "gpay" ? "gpay" : "other"] += p.amount;
      return t;
    },
    { cash: 0, gpay: 0, other: 0 },
  );

  return (
    <>
      <PageHeader
        back={{ href: `/customers/${loan.customerId}`, label: loan.customerName }}
        eyebrow={loan.loanType}
        title={
          <span className="flex wrap" style={{ gap: 12 }}>
            {loan.customerName} <LoanStatusBadge status={loan.status} />
          </span>
        }
        sub={loan.accountNumber ? `File no. ${loan.accountNumber}` : undefined}
        actions={
          <>
            <Link prefetch={false} href={`/loans/${loan.id}/edit`} className="btn btn-outline">
              <Icon name="edit" size={18} /> Edit
            </Link>
            <ConfirmAction
              op="setLoanStatus"
              params={{ id: loan.id, status: closed ? "active" : "closed" }}
              confirm={
                closed
                  ? { title: "Reopen this loan?", message: "Its unpaid EMIs will count as due and overdue again.", confirmLabel: "Reopen loan" }
                  : { title: "Close this loan?", message: "Unpaid EMIs will no longer show as due or overdue. You can reopen it later.", confirmLabel: "Close loan" }
              }
              className="btn btn-outline"
              onDone={onLoan}
            >
              {closed ? "Reopen loan" : "Close loan"}
            </ConfirmAction>
          </>
        }
      />

      <div className="hero">
        <div className="flex" style={{ marginBottom: 14 }}>
          <IconTile name="loan" />
          <div style={{ minWidth: 0 }}>
            <div style={{ fontWeight: 700 }}>{loan.loanType}</div>
            <div className="small" style={{ color: "var(--hero-muted)" }}>
              {loan.loanDate ? `Given on ${date(loan.loanDate)}` : "Loan date not entered"}
              {loan.accountNumber ? ` · ${loan.accountNumber}` : ""}
            </div>
          </div>
        </div>
        <div className="flex-between wrap" style={{ alignItems: "flex-end" }}>
          <div>
            <div className="label">Monthly EMI</div>
            <div className="big">
              <Fit>{money(s.emi)}</Fit>
            </div>
          </div>
          <div className="hero-next">
            <div className="label">{s.nextDue ? "Next EMI" : closed ? "Status" : "Completed"}</div>
            <div style={{ color: "var(--hero-text)", fontWeight: 600 }}>
              {s.nextDue ? `#${s.nextDue.no} · ${date(s.nextDue.dueDate)}` : closed ? "Closed" : "All EMIs paid"}
            </div>
          </div>
        </div>
        <Progress value={s.progressPct} />
        <div className="small" style={{ color: "var(--hero-muted)", marginTop: 6 }}>
          {s.paidCount} of {loan.tenureMonths} EMIs paid ({s.progressPct}%)
        </div>
        <div className="hero-grid">
          <div>
            <div className="k">Loan amount</div>
            <div className="v">
              <Fit>{money(loan.principal)}</Fit>
            </div>
          </div>
          <div>
            <div className="k">Interest</div>
            <div className="v">
              {loan.annualRate}% {loan.interestType === "flat" ? "flat" : "reducing"}
            </div>
          </div>
          <div>
            <div className="k">Tenure</div>
            <div className="v">
              {loan.tenureMonths} months{loan.tenureMonths % 12 === 0 ? ` (${loan.tenureMonths / 12} yr)` : ""}
            </div>
          </div>
          <div>
            <div className="k">EMI period</div>
            <div className="v">
              {date(loan.firstEmiDate)} – {date(s.endDate)}
            </div>
          </div>
        </div>
      </div>

      <div className="stats section">
        <StatCard icon="money" label="EMI collected" value={moneyShort(s.amountPaid)} hint={`${s.paidCount} EMIs${s.penaltyPaid ? ` · +${moneyShort(s.penaltyPaid)} penalty` : ""}`} />
        <StatCard icon="bank" label="Principal left" value={moneyShort(s.principalOutstanding)} hint={`of ${moneyShort(loan.principal)}`} />
        <StatCard icon="interest" label="Interest paid" value={moneyShort(s.interestPaid)} hint={`${moneyShort(s.interestRemaining)} still to pay`} />
        <StatCard
          icon={s.overdueCount ? "alert" : "calendar"}
          label={s.overdueCount ? "Overdue" : "Remaining to pay"}
          value={s.overdueCount ? money(s.overdueAmount) : moneyShort(s.balancePayable)}
          hint={s.overdueCount ? `${s.overdueCount} EMI${s.overdueCount > 1 ? "s" : ""} unpaid` : `${s.remainingCount} EMIs left`}
          alert={s.overdueCount > 0}
        />
      </div>

      <div className="card card-pad section">
        <dl className="kv">
          <div>
            <dt>Customer</dt>
            <dd>
              <Link prefetch={false} href={`/customers/${loan.customerId}`} className="row-link">
                {loan.customerName}
              </Link>
            </dd>
          </div>
          <div>
            <dt>Phone</dt>
            <dd>{loan.customerPhone || "—"}</dd>
          </div>
          <div>
            <dt>Total interest</dt>
            <dd className="num">
              <Fit>{money(s.totalInterest)}</Fit>
            </dd>
          </div>
          <div>
            <dt>Total payable</dt>
            <dd className="num">
              <Fit>{money(s.totalPayable)}</Fit>
            </dd>
          </div>
          <div>
            <dt>Loan given on</dt>
            <dd>{loan.loanDate ? date(loan.loanDate) : "—"}</dd>
          </div>
          <div>
            <dt>Late penalty collected</dt>
            <dd className="num">{s.penaltyPaid ? <Fit>{money(s.penaltyPaid)}</Fit> : "—"}</dd>
          </div>
          <div>
            <dt>Paid in cash</dt>
            <dd className="num">{byMode.cash ? <Fit>{money(byMode.cash)}</Fit> : "—"}</dd>
          </div>
          <div>
            <dt>Paid by GPay</dt>
            <dd className="num">{byMode.gpay ? <Fit>{money(byMode.gpay)}</Fit> : "—"}</dd>
          </div>
          <div>
            <dt>Processing fee</dt>
            <dd className="num">{loan.processingFee ? <Fit>{money(loan.processingFee)}</Fit> : "—"}</dd>
          </div>
          <div>
            <dt>Added on</dt>
            <dd>{date(loan.createdAt)}</dd>
          </div>
        </dl>
        {loan.notes && (
          <>
            <div className="divider" />
            <p style={{ whiteSpace: "pre-line" }}>{loan.notes}</p>
          </>
        )}
      </div>

      <Schedule loanId={loan.id} rows={loan.schedule} closed={closed} today={today} onLoan={onLoan} />

      <LoanPapers loanId={loan.id} documents={loan.documents} cheques={loan.cheques} onLoan={onLoan} />

      <div className="section flex" style={{ justifyContent: "flex-end" }}>
        <ConfirmAction op="deleteLoan" params={{ id: loan.id }} confirm={{ title: "Delete this loan?", message: "The loan, its payment records and its document and cheque notes are deleted. This cannot be undone.", confirmLabel: "Delete loan", tone: "danger", icon: "delete" }}>
          <Icon name="delete" size={18} /> Delete loan
        </ConfirmAction>
      </div>
    </>
  );
}
