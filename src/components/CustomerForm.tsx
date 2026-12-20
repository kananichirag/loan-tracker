"use client";

import Link from "next/link";
import { useRef, useState, type InputHTMLAttributes } from "react";
import type { CustomerDTO } from "@/lib/data";
import { CUSTOMER_RULES, CUSTOM_FIELD_LIMITS } from "@/lib/rules";
import { SubmitButton, useFormAction } from "./buttons";
import { Icon, IconTile } from "./ui";
import { FieldError, useValidation } from "./useValidation";

type Row = { key: number; label: string; value: string };

const SUGGESTED = ["Date of birth", "Monthly income", "Employer", "CIBIL score", "Reference name", "Bank branch"];

/** Extra-detail rows: a value needs a name, and names must be unique. */
function checkCustomFields(form: HTMLFormElement): Record<string, string> {
  const labels = [...form.querySelectorAll<HTMLInputElement>('input[name="cf_label"]')].map((i) => i.value.trim());
  const vals = [...form.querySelectorAll<HTMLInputElement>('input[name="cf_value"]')].map((i) => i.value.trim());
  const seen = new Set<string>();
  for (let i = 0; i < labels.length; i++) {
    if (!labels[i] && vals[i]) return { customFields: `Give extra detail #${i + 1} a name` };
    const key = labels[i].toLowerCase();
    if (key && seen.has(key)) return { customFields: `"${labels[i]}" is added twice` };
    seen.add(key);
  }
  return {};
}

export function CustomerForm({ customer }: { customer?: CustomerDTO }) {
  const [state, onSubmit, pending] = useFormAction("saveCustomer", { id: customer?.id }, {
    validate: (form) => v.validateForm(form, () => checkCustomFields(form)),
  });
  const v = useValidation(CUSTOMER_RULES, state.fieldErrors);
  const nextKey = useRef(0);
  const [rows, setRows] = useState<Row[]>(() =>
    (customer?.customFields ?? []).map((f) => ({ key: nextKey.current++, label: f.label, value: f.value })),
  );
  const [notesLen, setNotesLen] = useState(customer?.notes.length ?? 0);
  const [addressLen, setAddressLen] = useState(customer?.address.length ?? 0);

  const addRow = (label = "") => {
    if (rows.length >= CUSTOM_FIELD_LIMITS.count) return;
    setRows((r) => [...r, { key: nextKey.current++, label, value: "" }]);
    v.setError("customFields", undefined);
  };
  const removeRow = (key: number) => {
    setRows((r) => r.filter((x) => x.key !== key));
    v.setError("customFields", undefined);
  };
  const unusedSuggestions = SUGGESTED.filter((s) => !rows.some((r) => r.label.trim().toLowerCase() === s.toLowerCase()));

  const field = (name: keyof CustomerDTO & string, label: string, props: InputHTMLAttributes<HTMLInputElement> = {}, help?: string) => (
    <div className="field">
      <label htmlFor={name}>
        {label} {CUSTOMER_RULES[name]?.required && <span className="req">*</span>}
      </label>
      <input className="input" defaultValue={(customer?.[name] as string) ?? ""} autoComplete="off" {...props} {...v.bind(name)} />
      {v.errors[name] ? <FieldError name={name} errors={v.errors} /> : help && <span className="help">{help}</span>}
    </div>
  );

  return (
    <form method="post" onSubmit={onSubmit} noValidate>
      {state.error && (
        <div className="alert alert-error" role="alert">
          {state.error}
        </div>
      )}

      <div className="card card-pad">
        <div className="form-section-title">
          <IconTile name="customers" />
          <h2>Personal details</h2>
        </div>
        <div className="form-grid">
          {field("name", "Full name", { autoCapitalize: "words", placeholder: "e.g. Ramesh Patel" })}
          {field("phone", "Mobile number", { type: "tel", inputMode: "numeric", placeholder: "10-digit mobile number" }, "10 digits, starts with 6–9")}
          {field("altPhone", "Alternate number", { type: "tel", inputMode: "numeric", placeholder: "Optional" })}
          {field("email", "Email", { type: "email", inputMode: "email", autoCapitalize: "none", spellCheck: false, placeholder: "name@example.com" })}
          {field("occupation", "Occupation", { autoCapitalize: "words", placeholder: "e.g. Salaried, Business" })}
          {field("city", "City", { autoCapitalize: "words" })}
          {field("pan", "PAN", { autoCapitalize: "characters", spellCheck: false, placeholder: "ABCDE1234F" }, "5 letters, 4 digits, 1 letter")}
          {field("aadhaarLast4", "Aadhaar (last 4 digits)", { inputMode: "numeric", placeholder: "1234" }, "Only the last 4 digits are stored")}
          <div className="field full">
            <label htmlFor="address">Address</label>
            <textarea className="input" rows={2} defaultValue={customer?.address ?? ""} {...v.bind("address", { onValue: (x) => setAddressLen(x.length) })} />
            <div className="flex-between">
              <FieldError name="address" errors={v.errors} />
              <span className="counter" style={{ marginLeft: "auto" }}>
                {addressLen}/{CUSTOMER_RULES.address.max}
              </span>
            </div>
          </div>
          <div className="field full">
            <label htmlFor="notes">Notes</label>
            <textarea
              className="input"
              rows={3}
              defaultValue={customer?.notes ?? ""}
              placeholder="Anything you want to remember about this customer"
              {...v.bind("notes", { onValue: (x) => setNotesLen(x.length) })}
            />
            <div className="flex-between">
              <FieldError name="notes" errors={v.errors} />
              <span className="counter" style={{ marginLeft: "auto" }}>
                {notesLen}/{CUSTOMER_RULES.notes.max}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="card card-pad section" data-error-for="customFields" tabIndex={-1}>
        <div className="flex-between wrap" style={{ marginBottom: 14 }}>
          <div className="form-section-title" style={{ marginBottom: 0 }}>
            <IconTile name="edit" />
            <div>
              <h2>Extra details</h2>
              <p className="small muted">Add any field you need — it is saved with this customer.</p>
            </div>
          </div>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => addRow()} disabled={rows.length >= CUSTOM_FIELD_LIMITS.count}>
            <Icon name="add" size={18} /> Add field
          </button>
        </div>

        {rows.length === 0 && <p className="small muted" style={{ marginBottom: 10 }}>No extra details yet.</p>}

        {rows.map((row, i) => (
          <div className="custom-field-row" key={row.key}>
            <input
              name="cf_label"
              className="input"
              placeholder="Field name"
              aria-label={`Extra detail ${i + 1} name`}
              defaultValue={row.label}
              maxLength={CUSTOM_FIELD_LIMITS.label}
              autoCapitalize="sentences"
              onChange={() => v.errors.customFields && v.setError("customFields", undefined)}
            />
            <input
              name="cf_value"
              className="input cf-value"
              placeholder="Value"
              aria-label={`Extra detail ${i + 1} value`}
              defaultValue={row.value}
              maxLength={CUSTOM_FIELD_LIMITS.value}
              onChange={() => v.errors.customFields && v.setError("customFields", undefined)}
            />
            <button type="button" className="icon-btn cf-remove" onClick={() => removeRow(row.key)} aria-label={`Remove extra detail ${i + 1}`}>
              <Icon name="delete" size={20} />
            </button>
          </div>
        ))}
        <FieldError name="customFields" errors={v.errors} />
        {rows.length >= CUSTOM_FIELD_LIMITS.count && <p className="small muted">Maximum {CUSTOM_FIELD_LIMITS.count} extra details.</p>}

        {unusedSuggestions.length > 0 && rows.length < CUSTOM_FIELD_LIMITS.count && (
          <div className="chips" style={{ marginTop: 8 }}>
            {unusedSuggestions.map((s) => (
              <button key={s} type="button" className="chip" onClick={() => addRow(s)}>
                + {s}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="form-actions">
        <Link prefetch={false} href={customer ? `/customers/${customer.id}` : "/customers"} className="btn btn-outline">
          Cancel
        </Link>
        <SubmitButton pending={pending} pendingText="Saving…">
          {customer ? "Save changes" : "Add customer"}
        </SubmitButton>
      </div>
    </form>
  );
}
