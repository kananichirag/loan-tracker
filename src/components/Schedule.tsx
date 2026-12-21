"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { callOp } from "@/lib/api";
import type { ScheduleRow } from "@/lib/emi";
import { date, money } from "@/lib/format";
import type { ActionState } from "@/lib/validate";
import { SubmitButton, useFormAction, useHydrated } from "./buttons";
import { Fit, Icon, StatusBadge } from "./ui";
import { useConfirm } from "./ConfirmDialog";
import { FieldError, useValidation } from "./useValidation";
import { BULK_RULES, LOAN_LIMITS, PAYMENT_MODES, PAYMENT_RULES } from "@/lib/rules";

type Filter = "all" | "unpaid" | "paid";

const MODE_LABEL = { cash: "Cash", gpay: "GPay" } as const;

const STEP = 24; // rows shown at a time

export function Schedule({
  loanId,
  rows,
  closed,
  today,
  onLoan,
}: {
  loanId: string;
  rows: ScheduleRow[];
  closed: boolean;
  today: string;
  onLoan: (res: ActionState) => void;
}) {
  // Long history: open on the unpaid EMIs so the next due ones are on top.
  const [filter, setFilterState] = useState<Filter>(() => {
    const paid = rows.filter((r) => r.status === "paid").length;
    return paid >= 12 && paid < rows.length ? "unpaid" : "all";
  });
  const [limit, setLimit] = useState(STEP);
  const setFilter = (f: Filter) => {
    setFilterState(f);
    setLimit(STEP);
  };
  const [payRow, setPayRow] = useState<ScheduleRow | null>(null);
  const [flash, setFlash] = useState<ActionState | null>(null);
  const [undoNo, setUndoNo] = useState<number | null>(null);
  const confirm = useConfirm();
  const closePay = useCallback(() => setPayRow(null), []);
  // Show the message and apply the updated loan returned by the server.
  const done = useCallback(
    (res: ActionState) => {
      setFlash(res);
      onLoan(res);
    },
    [onLoan],
  );
  const undoing = undoNo !== null;
  const hydrated = useHydrated();

  const visible = rows.filter((r) => (filter === "all" ? true : filter === "paid" ? r.status === "paid" : r.status !== "paid"));
  const paidCount = rows.filter((r) => r.status === "paid").length;
  const shown = visible.slice(0, limit);
  const remaining = visible.length - shown.length;

  useEffect(() => {
    if (!flash) return;
    const t = setTimeout(() => setFlash(null), 5000);
    return () => clearTimeout(t);
  }, [flash]);

  const undo = async (no: number) => {
    const yes = await confirm({
      title: `Undo payment for EMI #${no}?`,
      message: "The payment record is removed and this EMI shows as unpaid again.",
      confirmLabel: "Undo payment",
      tone: "danger",
      icon: "undo",
    });
    if (!yes) return;
    setUndoNo(no);
    callOp("undoPayment", { loanId, no }).then((res) => {
      setUndoNo(null);
      done(res);
    });
  };

  return (
    <div className="card section" id="schedule">
      <div className="card-head">
        <div className="title">
          <span className="icon-tile">
            <Icon name="calendar" size={22} />
          </span>
          <div>
            <h2>EMI schedule</h2>
            <p className="small muted">
              {paidCount} of {rows.length} paid
            </p>
          </div>
        </div>
        <div className="chips" role="tablist">
          {(["all", "unpaid", "paid"] as Filter[]).map((f) => (
            <button key={f} type="button" role="tab" aria-selected={filter === f} className={`chip${filter === f ? " active" : ""}`} onClick={() => setFilter(f)}>
              {f === "all" ? "All" : f === "unpaid" ? "Unpaid" : "Paid"}
            </button>
          ))}
        </div>
      </div>

      {!closed && <BulkPay loanId={loanId} rows={rows} onDone={done} />}

      {flash && (
        <div style={{ padding: "12px 20px 0" }}>
          <div className={`alert ${flash.error ? "alert-error" : "alert-success"}`} role="status" style={{ marginBottom: 0 }}>
            {flash.error ?? flash.message}
          </div>
        </div>
      )}

      <div className="table-wrap">
        <table className="table stack">
          <thead>
            <tr>
              <th>#</th>
              <th>Due date</th>
              <th className="right">EMI</th>
              <th className="right">Principal</th>
              <th className="right">Interest</th>
              <th className="right">Balance left</th>
              <th>Status</th>
              <th className="right">Action</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((r) => (
              <tr key={r.no} className={r.status === "paid" ? "is-paid" : r.status === "overdue" ? "is-overdue" : undefined}>
                <td data-label="EMI no." className="num">
                  <strong>#{r.no}</strong>
                </td>
                <td data-label="Due date" className="nowrap">
                  {date(r.dueDate)}
                </td>
                <td data-label="EMI" className="right">
                  <strong><Fit>{money(r.emi)}</Fit></strong>
                </td>
                <td data-label="Principal" className="right">
                  <Fit>{money(r.principal)}</Fit>
                </td>
                <td data-label="Interest" className="right">
                  <Fit>{money(r.interest)}</Fit>
                </td>
                <td data-label="Balance left" className="right">
                  <Fit>{money(r.balance)}</Fit>
                </td>
                <td data-label="Status" className="full">
                  <StatusBadge status={r.status} />
                  {r.payment && (
                    <>
                      <div className="small muted nowrap" style={{ marginTop: 3 }}>
                        {money(r.payment.amount)} on {date(r.payment.paidOn)}
                        {r.payment.mode ? ` · ${MODE_LABEL[r.payment.mode]}` : ""}
                      </div>
                      {!!r.payment.penalty && (
                        <div className="small nowrap penalty-text" style={{ marginTop: 2 }}>
                          + {money(r.payment.penalty)} penalty
                        </div>
                      )}
                    </>
                  )}
                </td>
                <td className="right actions-cell">
                  {r.status === "paid" ? (
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => undo(r.no)} disabled={undoing || !hydrated} data-hydrating={hydrated ? undefined : ""}>
                      {undoNo === r.no ? <span className="spinner" /> : <Icon name="undo" size={18} />} Undo
                    </button>
                  ) : !closed ? (
                    <button type="button" className={`btn btn-sm ${r.status === "overdue" || r.status === "due" ? "btn-gold" : "btn-outline"}`} onClick={() => setPayRow(r)} disabled={!hydrated} data-hydrating={hydrated ? undefined : ""}>
                      Mark paid
                    </button>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {visible.length === 0 && <p className="muted" style={{ padding: 20, textAlign: "center" }}>Nothing to show here.</p>}
      </div>

      {visible.length > STEP && (
        <div className="show-more">
          <span className="small muted">
            Showing {shown.length} of {visible.length} EMIs
          </span>
          {remaining > 0 ? (
            <>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setLimit((l) => l + STEP)}>
                Show {Math.min(STEP, remaining)} more
              </button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setLimit(visible.length)}>
                Show all
              </button>
            </>
          ) : (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setLimit(STEP);
                document.getElementById("schedule")?.scrollIntoView({ behavior: "smooth", block: "start" });
              }}
            >
              Show less
            </button>
          )}
        </div>
      )}

      <PayDialog loanId={loanId} row={payRow} today={today} onClose={closePay} onDone={done} />
    </div>
  );
}

function BulkPay({ loanId, rows, onDone }: { loanId: string; rows: ScheduleRow[]; onDone: (s: ActionState) => void }) {
  const max = rows.length;
  const confirm = useConfirm();
  const [state, onSubmit, pending] = useFormAction("markPaidUpTo", { loanId }, {
    onSuccess: onDone,
    refresh: false,
    validate: (f) => v.validateForm(f),
    confirm: (f) => {
      const upTo = Number(new FormData(f).get("upTo"));
      const unpaid = rows.filter((r) => r.no <= upTo && r.status !== "paid");
      if (unpaid.length === 0) return Promise.resolve(true); // server explains "already paid"
      const total = unpaid.reduce((s, r) => s + r.emi, 0);
      return confirm({
        title: `Mark ${unpaid.length} EMI${unpaid.length > 1 ? "s" : ""} as paid?`,
        message: `EMIs #${unpaid[0].no}${unpaid.length > 1 ? ` to #${unpaid[unpaid.length - 1].no}` : ""} will be recorded as paid on their due dates, ${money(total)} in total.`,
        confirmLabel: "Mark as paid",
        icon: "check",
      });
    },
  });
  const v = useValidation(BULK_RULES(max), state.fieldErrors);

  return (
    <form method="post" onSubmit={onSubmit} className="flex wrap" style={{ padding: "12px 20px", borderBottom: "1px solid var(--line)", gap: 8, background: "var(--surface-2)" }}>
      <label htmlFor="upTo" className="small" style={{ fontWeight: 600 }}>
        Mark all EMIs paid up to #
      </label>
      <input className="input" inputMode="numeric" placeholder={`1–${max}`} style={{ width: 96, minHeight: 38 }} {...v.bind("upTo")} />
      <SubmitButton pending={pending} className="btn btn-outline btn-sm">
        Apply
      </SubmitButton>
      <FieldError name="upTo" errors={v.errors} />
      {state.error && !v.errors.upTo && state.error !== "Please fix the highlighted fields." && (
        <span className="small text-red" role="alert">
          {state.error}
        </span>
      )}
    </form>
  );
}

function PayDialog({ loanId, row, today, onClose, onDone }: { loanId: string; row: ScheduleRow | null; today: string; onClose: () => void; onDone: (s: ActionState) => void }) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (row && !d.open) d.showModal();
    if (!row && d.open) d.close();
  }, [row]);

  return (
    <dialog ref={ref} className="sheet" onClose={onClose} onClick={(e) => e.target === ref.current && onClose()}>
      {row && <PayForm key={row.no} loanId={loanId} row={row} today={today} onClose={onClose} onDone={onDone} />}
    </dialog>
  );
}

function PayForm({ loanId, row, today, onClose, onDone }: { loanId: string; row: ScheduleRow; today: string; onClose: () => void; onDone: (s: ActionState) => void }) {
  const [state, onSubmit, pending] = useFormAction(
    "markPaid",
    { loanId, no: row.no },
    {
      refresh: false,
      validate: (f) => v.validateForm(f),
      onSuccess: (s) => {
        onDone(s);
        onClose();
      },
    },
  );
  const v = useValidation(PAYMENT_RULES, state.fieldErrors);
  const [mode, setMode] = useState<"cash" | "gpay">("cash");
  const late = row.status === "overdue";

  return (
    <form method="post" onSubmit={onSubmit} className="sheet-body" noValidate>
      <div className="flex" style={{ marginBottom: 16 }}>
        <Icon name="money" size={40} />
        <div>
          <h2>Mark EMI #{row.no} paid</h2>
          <p className="small muted">
            Due {date(row.dueDate)} · {money(row.emi)}
          </p>
        </div>
      </div>
      {state.error && state.error !== "Please fix the highlighted fields." && (
        <div className="alert alert-error" role="alert">
          {state.error}
        </div>
      )}
      <div className="form-grid">
        <div className="field">
          <label htmlFor="paidOn">Paid on</label>
          <input type="date" className="input" defaultValue={row.dueDate < today ? row.dueDate : today} min={LOAN_LIMITS.earliestDate} max={today} {...v.bind("paidOn")} />
          <FieldError name="paidOn" errors={v.errors} />
        </div>
        <div className="field">
          <label htmlFor="amount">Amount paid</label>
          <div className="input-affix">
            <span className="affix left">₹</span>
            <input className="input has-left" inputMode="decimal" defaultValue={row.emi.toFixed(2)} {...v.bind("amount")} />
          </div>
          <FieldError name="amount" errors={v.errors} />
        </div>
        <div className="field full">
          <span className="label">Paid by</span>
          <div className="segmented" role="radiogroup" aria-label="Paid by" data-error-for="mode">
            {PAYMENT_MODES.map((m) => (
              <label key={m.value}>
                <input type="radio" name="mode" value={m.value} checked={mode === m.value} onChange={() => setMode(m.value)} />
                {m.label}
              </label>
            ))}
          </div>
          <FieldError name="mode" errors={v.errors} />
        </div>
        {mode === "gpay" && (
          <div className="field">
            <label htmlFor="reference">UPI reference (optional)</label>
            <input className="input" autoComplete="off" spellCheck={false} placeholder="Transaction ID" {...v.bind("reference")} />
            <FieldError name="reference" errors={v.errors} />
          </div>
        )}
        <div className="field">
          <label htmlFor="penalty">Late penalty (optional)</label>
          <div className="input-affix">
            <span className="affix left">₹</span>
            <input className="input has-left" inputMode="decimal" placeholder="0" {...v.bind("penalty")} />
          </div>
          {!v.errors.penalty && <span className="help">{late ? "This EMI is late. " : ""}Kept separate from the EMI amount.</span>}
          <FieldError name="penalty" errors={v.errors} />
        </div>
        <div className="field full">
          <label htmlFor="note">Note (optional)</label>
          <input className="input" placeholder="e.g. Paid by son" {...v.bind("note")} />
          <FieldError name="note" errors={v.errors} />
        </div>
      </div>
      <div className="form-actions" style={{ marginTop: 20 }}>
        <button type="button" className="btn btn-outline" onClick={onClose}>
          Cancel
        </button>
        <SubmitButton pending={pending} pendingText="Saving…">
          <Icon name="check" size={18} /> Confirm payment
        </SubmitButton>
      </div>
    </form>
  );
}
