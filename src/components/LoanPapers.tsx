"use client";

// Documents and cheques taken from the customer for a loan. Details only: nothing is uploaded.

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { callOp } from "@/lib/api";
import { todayISO } from "@/lib/emi";
import { date, money } from "@/lib/format";
import type { ChequeDTO, LoanDocumentDTO } from "@/lib/loanView";
import { CHEQUE_RULES, CHEQUE_STATUSES, CHEQUE_STATUS_LABEL, DOCUMENT_NAMES, DOCUMENT_RULES, DOCUMENT_STATUSES, LOAN_LIMITS } from "@/lib/rules";
import type { ActionState } from "@/lib/validate";
import { SubmitButton, useFormAction, useHydrated } from "./buttons";
import { useConfirm } from "./ConfirmDialog";
import { Fit, Icon, IconTile, type IconName } from "./ui";
import { FieldError, useValidation } from "./useValidation";

const CHEQUE_TONE: Record<ChequeDTO["status"], string> = {
  held: "upcoming",
  deposited: "due",
  cleared: "paid",
  bounced: "overdue",
  returned: "closed",
};

export function LoanPapers({ loanId, documents, cheques, onLoan }: { loanId: string; documents: LoanDocumentDTO[]; cheques: ChequeDTO[]; onLoan: (res: ActionState) => void }) {
  return (
    <div className="grid-2 section">
      <DocumentsCard loanId={loanId} items={documents} onLoan={onLoan} />
      <ChequesCard loanId={loanId} items={cheques} onLoan={onLoan} />
    </div>
  );
}

/* ───────── shared pieces ───────── */

function useFlash(onLoan: (res: ActionState) => void) {
  const [flash, setFlash] = useState<ActionState | null>(null);
  useEffect(() => {
    if (!flash) return;
    const t = setTimeout(() => setFlash(null), 5000);
    return () => clearTimeout(t);
  }, [flash]);
  const done = useCallback(
    (res: ActionState) => {
      setFlash(res);
      onLoan(res);
    },
    [onLoan],
  );
  return [flash, done] as const;
}

function PaperCard({
  icon,
  title,
  sub,
  addLabel,
  onAdd,
  flash,
  empty,
  dialog,
  children,
}: {
  icon: IconName;
  title: string;
  sub: string;
  addLabel: string;
  onAdd: () => void;
  flash: ActionState | null;
  empty: string | null;
  /** The add/edit sheet, kept mounted even when the list is empty. */
  dialog: ReactNode;
  children: ReactNode;
}) {
  const hydrated = useHydrated();
  return (
    <div className="card">
      <div className="card-head">
        <div className="title">
          <IconTile name={icon} />
          <div>
            <h2>{title}</h2>
            <p className="small muted">{sub}</p>
          </div>
        </div>
        <button type="button" className="btn btn-outline btn-sm" onClick={onAdd} disabled={!hydrated} data-hydrating={hydrated ? undefined : ""}>
          <Icon name="add" size={18} /> {addLabel}
        </button>
      </div>
      {flash && (
        <div style={{ padding: "12px 20px 0" }}>
          <div className={`alert ${flash.error ? "alert-error" : "alert-success"}`} role="status" style={{ marginBottom: 0 }}>
            {flash.error ?? flash.message}
          </div>
        </div>
      )}
      {empty ? <p className="muted small" style={{ padding: "18px 20px" }}>{empty}</p> : <div>{children}</div>}
      {dialog}
    </div>
  );
}

function RowActions({ onEdit, onDelete, deleting }: { onEdit: () => void; onDelete: () => void; deleting: boolean }) {
  const hydrated = useHydrated();
  return (
    <div className="paper-actions">
      <button type="button" className="btn btn-ghost btn-sm" onClick={onEdit} disabled={!hydrated || deleting} aria-label="Edit">
        <Icon name="edit" size={16} /> Edit
      </button>
      <button type="button" className="btn btn-ghost btn-sm text-red" onClick={onDelete} disabled={!hydrated || deleting} aria-label="Remove">
        {deleting ? <span className="spinner" /> : <Icon name="delete" size={16} />} Remove
      </button>
    </div>
  );
}

/** Bottom sheet on phones, centered dialog on desktop (same look as the payment dialog). */
function Sheet({ open, onClose, children }: { open: boolean; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog ref={ref} className="sheet" onClose={onClose} onClick={(e) => e.target === ref.current && onClose()}>
      {open && children}
    </dialog>
  );
}

function FormHead({ icon, title, sub }: { icon: IconName; title: string; sub: string }) {
  return (
    <div className="flex" style={{ marginBottom: 16 }}>
      <Icon name={icon} size={40} />
      <div>
        <h2>{title}</h2>
        <p className="small muted">{sub}</p>
      </div>
    </div>
  );
}

function FormFoot({ pending, onClose, label }: { pending: boolean; onClose: () => void; label: string }) {
  return (
    <div className="form-actions" style={{ marginTop: 20 }}>
      <button type="button" className="btn btn-outline" onClick={onClose}>
        Cancel
      </button>
      <SubmitButton pending={pending} pendingText="Saving…">
        <Icon name="check" size={18} /> {label}
      </SubmitButton>
    </div>
  );
}

/** Editing state: null = closed, "new" = adding, otherwise the item being edited. */
type Editing<T> = null | "new" | T;

function useRemove(op: string, loanId: string, done: (res: ActionState) => void) {
  const confirm = useConfirm();
  const [removing, setRemoving] = useState<string | null>(null);
  const remove = async (itemId: string, title: string, message: string) => {
    const yes = await confirm({ title, message, confirmLabel: "Remove", tone: "danger", icon: "delete" });
    if (!yes) return;
    setRemoving(itemId);
    const res = await callOp(op, { loanId, itemId });
    setRemoving(null);
    done(res);
  };
  return [removing, remove] as const;
}

/* ───────── documents ───────── */

function DocumentsCard({ loanId, items, onLoan }: { loanId: string; items: LoanDocumentDTO[]; onLoan: (res: ActionState) => void }) {
  const [flash, done] = useFlash(onLoan);
  const [editing, setEditing] = useState<Editing<LoanDocumentDTO>>(null);
  const close = useCallback(() => setEditing(null), []);
  const [removing, remove] = useRemove("deleteDocument", loanId, done);
  const held = items.filter((d) => d.status === "held").length;

  return (
    <PaperCard
      icon="document"
      title="Documents taken"
      sub={items.length ? `${held} with us${items.length > held ? ` · ${items.length - held} returned` : ""}` : "Papers collected from the customer"}
      addLabel="Add"
      onAdd={() => setEditing("new")}
      flash={flash}
      empty={items.length ? null : "No documents noted yet. Tap Add to note a paper you took (for example Aadhaar card or stamp paper)."}
      dialog={
        <Sheet open={editing !== null} onClose={close}>
        {editing !== null && <DocumentForm key={editing === "new" ? "new" : editing.id} loanId={loanId} item={editing === "new" ? null : editing} onClose={close} onDone={done} />}
        </Sheet>
      }
    >
      {items.map((d) => (
        <div key={d.id} className="paper-row">
          <div className="grow" style={{ minWidth: 0 }}>
            <div className="flex-between" style={{ gap: 8 }}>
              <div className="title">{d.name}</div>
              <span className={`badge ${d.status === "held" ? "badge-upcoming" : "badge-closed"}`}>{d.status === "held" ? "With us" : "Returned"}</span>
            </div>
            {d.details && <div className="small" style={{ overflowWrap: "anywhere" }}>{d.details}</div>}
            {d.receivedOn && <div className="small muted">Taken on {date(d.receivedOn)}</div>}
          </div>
          <RowActions
            onEdit={() => setEditing(d)}
            deleting={removing === d.id}
            onDelete={() => remove(d.id, `Remove ${d.name}?`, "This document note is deleted from the loan.")}
          />
        </div>
      ))}
    </PaperCard>
  );
}

function DocumentForm({ loanId, item, onClose, onDone }: { loanId: string; item: LoanDocumentDTO | null; onClose: () => void; onDone: (s: ActionState) => void }) {
  const [state, onSubmit, pending] = useFormAction(
    "saveDocument",
    { loanId, itemId: item?.id },
    {
      refresh: false,
      validate: (f) => v.validateForm(f),
      onSuccess: (s) => {
        onDone(s);
        onClose();
      },
    },
  );
  const v = useValidation(DOCUMENT_RULES, state.fieldErrors);
  const today = todayISO();

  return (
    <form method="post" onSubmit={onSubmit} className="sheet-body" noValidate>
      <FormHead icon="document" title={item ? "Edit document" : "Add document"} sub="Only the details are saved. No file is uploaded." />
      {state.error && state.error !== "Please fix the highlighted fields." && (
        <div className="alert alert-error" role="alert">
          {state.error}
        </div>
      )}
      <div className="form-grid">
        <div className="field full">
          <label htmlFor="name">
            Document <span className="req">*</span>
          </label>
          <input className="input" list="document-names" autoComplete="off" defaultValue={item?.name ?? ""} placeholder="e.g. Aadhaar card" {...v.bind("name")} />
          <datalist id="document-names">
            {DOCUMENT_NAMES.map((n) => (
              <option key={n} value={n} />
            ))}
          </datalist>
          <FieldError name="name" errors={v.errors} />
        </div>
        <div className="field full">
          <label htmlFor="details">Details (optional)</label>
          <input className="input" autoComplete="off" defaultValue={item?.details ?? ""} placeholder="e.g. Original, 2 copies, number" {...v.bind("details")} />
          <FieldError name="details" errors={v.errors} />
        </div>
        <div className="field">
          <label htmlFor="receivedOn">Taken on</label>
          <input type="date" className="input" defaultValue={item ? item.receivedOn : today} min={LOAN_LIMITS.earliestDate} max={today} {...v.bind("receivedOn")} />
          <FieldError name="receivedOn" errors={v.errors} />
        </div>
        <div className="field">
          <label htmlFor="status">Status</label>
          <select className="input" defaultValue={item?.status ?? "held"} {...v.bind("status")}>
            {DOCUMENT_STATUSES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
          <FieldError name="status" errors={v.errors} />
        </div>
      </div>
      <FormFoot pending={pending} onClose={onClose} label={item ? "Save" : "Add document"} />
    </form>
  );
}

/* ───────── cheques ───────── */

function ChequesCard({ loanId, items, onLoan }: { loanId: string; items: ChequeDTO[]; onLoan: (res: ActionState) => void }) {
  const [flash, done] = useFlash(onLoan);
  const [editing, setEditing] = useState<Editing<ChequeDTO>>(null);
  const close = useCallback(() => setEditing(null), []);
  const [removing, remove] = useRemove("deleteCheque", loanId, done);
  const held = items.filter((c) => c.status === "held").length;

  return (
    <PaperCard
      icon="cheque"
      title="Cheques taken"
      sub={items.length ? `${items.length} cheque${items.length > 1 ? "s" : ""} · ${held} with us` : "Security or post-dated cheques"}
      addLabel="Add"
      onAdd={() => setEditing("new")}
      flash={flash}
      empty={items.length ? null : "No cheques noted yet. Tap Add to note a cheque's number and bank."}
      dialog={
        <Sheet open={editing !== null} onClose={close}>
        {editing !== null && <ChequeForm key={editing === "new" ? "new" : editing.id} loanId={loanId} item={editing === "new" ? null : editing} onClose={close} onDone={done} />}
        </Sheet>
      }
    >
      {items.map((c) => (
        <div key={c.id} className="paper-row">
          <div className="grow" style={{ minWidth: 0 }}>
            <div className="flex-between" style={{ gap: 8 }}>
              <div className="title num">No. {c.chequeNo}</div>
              <span className={`badge badge-${CHEQUE_TONE[c.status]}`}>{CHEQUE_STATUS_LABEL[c.status]}</span>
            </div>
            <div className="small" style={{ overflowWrap: "anywhere" }}>
              {c.bankName}
              {c.amount > 0 && (
                <>
                  {" · "}
                  <span className="num">
                    <Fit>{money(c.amount)}</Fit>
                  </span>
                </>
              )}
            </div>
            {(c.chequeDate || c.note) && (
              <div className="small muted" style={{ overflowWrap: "anywhere" }}>
                {c.chequeDate ? `Dated ${date(c.chequeDate)}` : ""}
                {c.chequeDate && c.note ? " · " : ""}
                {c.note}
              </div>
            )}
          </div>
          <RowActions
            onEdit={() => setEditing(c)}
            deleting={removing === c.id}
            onDelete={() => remove(c.id, `Remove cheque ${c.chequeNo}?`, "This cheque note is deleted from the loan.")}
          />
        </div>
      ))}
    </PaperCard>
  );
}

function ChequeForm({ loanId, item, onClose, onDone }: { loanId: string; item: ChequeDTO | null; onClose: () => void; onDone: (s: ActionState) => void }) {
  const [state, onSubmit, pending] = useFormAction(
    "saveCheque",
    { loanId, itemId: item?.id },
    {
      refresh: false,
      validate: (f) => v.validateForm(f),
      onSuccess: (s) => {
        onDone(s);
        onClose();
      },
    },
  );
  const v = useValidation(CHEQUE_RULES, state.fieldErrors);

  return (
    <form method="post" onSubmit={onSubmit} className="sheet-body" noValidate>
      <FormHead icon="cheque" title={item ? `Edit cheque ${item.chequeNo}` : "Add cheque"} sub="Only the details are saved. No photo is uploaded." />
      {state.error && state.error !== "Please fix the highlighted fields." && (
        <div className="alert alert-error" role="alert">
          {state.error}
        </div>
      )}
      <div className="form-grid">
        <div className="field">
          <label htmlFor="chequeNo">
            Cheque number <span className="req">*</span>
          </label>
          <input className="input" inputMode="numeric" autoComplete="off" defaultValue={item?.chequeNo ?? ""} placeholder="6 digits" {...v.bind("chequeNo")} />
          <FieldError name="chequeNo" errors={v.errors} />
        </div>
        <div className="field">
          <label htmlFor="bankName">
            Bank <span className="req">*</span>
          </label>
          <input className="input" autoComplete="off" defaultValue={item?.bankName ?? ""} placeholder="Customer's bank" {...v.bind("bankName")} />
          <FieldError name="bankName" errors={v.errors} />
        </div>
        <div className="field">
          <label htmlFor="amount">Amount (optional)</label>
          <div className="input-affix">
            <span className="affix left">₹</span>
            <input className="input has-left" inputMode="decimal" defaultValue={item?.amount || ""} placeholder="Blank cheque" {...v.bind("amount")} />
          </div>
          <FieldError name="amount" errors={v.errors} />
        </div>
        <div className="field">
          <label htmlFor="chequeDate">Cheque date (optional)</label>
          <input type="date" className="input" defaultValue={item?.chequeDate ?? ""} min={LOAN_LIMITS.earliestDate} {...v.bind("chequeDate")} />
          <FieldError name="chequeDate" errors={v.errors} />
        </div>
        <div className="field">
          <label htmlFor="status">Status</label>
          <select className="input" defaultValue={item?.status ?? "held"} {...v.bind("status")}>
            {CHEQUE_STATUSES.map((s) => (
              <option key={s} value={s}>
                {CHEQUE_STATUS_LABEL[s]}
              </option>
            ))}
          </select>
          <FieldError name="status" errors={v.errors} />
        </div>
        <div className="field">
          <label htmlFor="note">Note (optional)</label>
          <input className="input" autoComplete="off" defaultValue={item?.note ?? ""} placeholder="e.g. Signed, security cheque" {...v.bind("note")} />
          <FieldError name="note" errors={v.errors} />
        </div>
      </div>
      <FormFoot pending={pending} onClose={onClose} label={item ? "Save" : "Add cheque"} />
    </form>
  );
}
