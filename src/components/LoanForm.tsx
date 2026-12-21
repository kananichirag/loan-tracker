"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { addMonthsISO, buildSchedule, summarize, termsAreValid, todayISO, type InterestType } from "@/lib/emi";
import { LOAN_LIMITS, LOAN_RULES, LOAN_TYPES, decimalChars } from "@/lib/rules";
import { date, money } from "@/lib/format";
import type { LoanDTO } from "@/lib/data";
import { SubmitButton, useFormAction } from "./buttons";
import { Fit, IconTile } from "./ui";
import { FieldError, useValidation } from "./useValidation";

const clean = (s: string) => s.replace(/[,\s₹]/g, "");

export function LoanForm({ customerId, customerName, loan }: { customerId: string; customerName: string; loan?: LoanDTO }) {
  const [state, onSubmit, pending] = useFormAction("saveLoan", { id: loan?.id, customerId }, { validate: (form) => v.validateForm(form) });
  const v = useValidation(LOAN_RULES, state.fieldErrors);
  const latestDate = addMonthsISO(todayISO(), LOAN_LIMITS.futureMonths);

  // The fields that drive the live EMI preview are controlled.
  const [principal, setPrincipal] = useState(loan ? String(loan.principal) : "");
  const [rate, setRate] = useState(loan ? String(loan.annualRate) : "");
  const [tenure, setTenure] = useState(loan ? String(loan.tenureMonths) : "");
  const [tenureUnit, setTenureUnit] = useState<"months" | "years">("months");
  const [interestType, setInterestType] = useState<InterestType>(loan?.interestType ?? "reducing");
  const [loanDate, setLoanDate] = useState(loan ? loan.loanDate : todayISO());
  const [firstEmiDate, setFirstEmiDate] = useState(loan?.firstEmiDate ?? addMonthsISO(todayISO(), 1));
  // On a new loan the first EMI follows the loan date by a month until the admin picks it.
  const [firstEmiTouched, setFirstEmiTouched] = useState(!!loan);

  const tenureMonths = tenureUnit === "years" ? Math.round(Number(clean(tenure)) * 12) : Number(clean(tenure));

  const preview = useMemo(() => {
    const terms = {
      principal: Number(clean(principal)),
      annualRate: Number(clean(rate)),
      tenureMonths,
      interestType,
      firstEmiDate,
    };
    if (!termsAreValid(terms)) return null;
    const rows = buildSchedule(terms, [], { today: "0000-01-01" });
    return { rows, summary: summarize(terms, rows) };
  }, [principal, rate, tenureMonths, interestType, firstEmiDate]);

  const err = (k: string) => <FieldError name={k} errors={v.errors} />;

  return (
    <form method="post" onSubmit={onSubmit} noValidate>
      {state.error && (
        <div className="alert alert-error" role="alert">
          {state.error}
        </div>
      )}
      <div className="grid-main">
        <div>
          <div className="card card-pad">
            <div className="form-section-title">
              <IconTile name="loan" />
              <div>
                <h2>Loan details</h2>
                <p className="small muted">For {customerName}</p>
              </div>
            </div>
            <div className="form-grid">
              <div className="field">
                <label htmlFor="loanType">Loan type</label>
                <select className="input" defaultValue={loan?.loanType && LOAN_TYPES.includes(loan.loanType) ? loan.loanType : "Personal Loan"} {...v.bind("loanType")}>
                  {LOAN_TYPES.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="principal">
                  Loan amount <span className="req">*</span>
                </label>
                <div className="input-affix">
                  <span className="affix left">₹</span>
                  <input className="input has-left" inputMode="decimal" value={principal} placeholder="500000" {...v.bind("principal", { onValue: setPrincipal })} />
                </div>
                {v.errors.principal ? err("principal") : Number(clean(principal)) > 0 && <span className="help">{money(Number(clean(principal)))}</span>}
              </div>
              <div className="field">
                <label htmlFor="annualRate">
                  Interest rate (per year) <span className="req">*</span>
                </label>
                <div className="input-affix">
                  <input className="input has-right" inputMode="decimal" value={rate} placeholder="10.5" {...v.bind("annualRate", { onValue: setRate })} />
                  <span className="affix right">% p.a.</span>
                </div>
                {err("annualRate")}
              </div>
              <div className="field">
                <label htmlFor="tenureInput">
                  Tenure <span className="req">*</span>
                </label>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 120px", gap: 8 }}>
                  <input
                    id="tenureInput"
                    className="input"
                    inputMode={tenureUnit === "years" ? "decimal" : "numeric"}
                    value={tenure}
                    onChange={(e) => {
                      setTenure(tenureUnit === "years" ? decimalChars(e.target.value, 2, 1) : e.target.value.replace(/\D/g, "").slice(0, 3));
                      if (v.errors.tenureMonths) v.setError("tenureMonths", undefined);
                    }}
                    placeholder={tenureUnit === "years" ? "3" : "36"}
                    aria-invalid={v.errors.tenureMonths ? true : undefined}
                    data-error-for="tenureMonths"
                  />
                  <select
                    className="input"
                    aria-label="Tenure unit"
                    value={tenureUnit}
                    onChange={(e) => {
                      const unit = e.target.value as "months" | "years";
                      // Convert only when it's exact (36 months ↔ 3 years). Otherwise keep the
                      // number: someone who types "3" and then picks Years means 3 years.
                      const n = Number(clean(tenure));
                      if (n > 0 && unit === "months" && tenureUnit === "years") setTenure(String(Math.round(n * 12)));
                      if (n > 0 && unit === "years" && tenureUnit === "months" && n % 12 === 0) setTenure(String(n / 12));
                      setTenureUnit(unit);
                    }}
                  >
                    <option value="months">Months</option>
                    <option value="years">Years</option>
                  </select>
                </div>
                <input type="hidden" name="tenureMonths" value={Number.isFinite(tenureMonths) && tenureMonths > 0 ? tenureMonths : ""} />
                {!v.errors.tenureMonths && tenureUnit === "years" && tenureMonths > 0 && <span className="help">= {tenureMonths} months</span>}
                {err("tenureMonths")}
              </div>
              <div className="field">
                <label htmlFor="loanDate">
                  Loan given on <span className="req">*</span>
                </label>
                <input
                  type="date"
                  className="input"
                  value={loanDate}
                  min={LOAN_LIMITS.earliestDate}
                  max={todayISO()}
                  {...v.bind("loanDate", {
                    onValue: (d) => {
                      setLoanDate(d);
                      if (!firstEmiTouched && /^\d{4}-\d{2}-\d{2}$/.test(d)) setFirstEmiDate(addMonthsISO(d, 1));
                    },
                  })}
                />
                {!v.errors.loanDate && <span className="help">The day the money was given to the customer.</span>}
                {err("loanDate")}
              </div>
              <div className="field">
                <label htmlFor="firstEmiDate">
                  First EMI date <span className="req">*</span>
                </label>
                <input type="date" className="input" value={firstEmiDate} min={LOAN_LIMITS.earliestDate} max={latestDate} {...v.bind("firstEmiDate", {
                    onValue: (d) => {
                      setFirstEmiDate(d);
                      setFirstEmiTouched(true);
                    },
                  })} />
                {!v.errors.firstEmiDate && <span className="help">Every next EMI falls on the same day of the month.</span>}
                {err("firstEmiDate")}
              </div>
              <div className="field full">
                <span className="label">Interest method</span>
                <div className="segmented" role="radiogroup">
                  <label>
                    <input type="radio" name="interestType" value="reducing" checked={interestType === "reducing"} onChange={() => setInterestType("reducing")} />
                    Reducing balance
                  </label>
                  <label>
                    <input type="radio" name="interestType" value="flat" checked={interestType === "flat"} onChange={() => setInterestType("flat")} />
                    Flat rate
                  </label>
                </div>
              </div>
              <div className="field">
                <label htmlFor="accountNumber">Loan / file number</label>
                <input className="input" defaultValue={loan?.accountNumber ?? ""} autoComplete="off" autoCapitalize="characters" spellCheck={false} placeholder="Optional" {...v.bind("accountNumber")} />
                {err("accountNumber")}
              </div>
              <div className="field">
                <label htmlFor="processingFee">Processing fee</label>
                <div className="input-affix">
                  <span className="affix left">₹</span>
                  <input className="input has-left" inputMode="decimal" defaultValue={loan?.processingFee || ""} placeholder="0" {...v.bind("processingFee")} />
                </div>
                {err("processingFee")}
              </div>
              {!loan && (
                <div className="field full">
                  <label htmlFor="alreadyPaid">EMIs already paid</label>
                  <input className="input" inputMode="numeric" placeholder="0" {...v.bind("alreadyPaid")} />
                  {!v.errors.alreadyPaid && <span className="help">For an existing loan: the first this-many EMIs will be marked paid on their due dates.</span>}
                  {err("alreadyPaid")}
                </div>
              )}
              <div className="field full">
                <label htmlFor="notes">Notes</label>
                <textarea className="input" rows={3} defaultValue={loan?.notes ?? ""} {...v.bind("notes")} />
                {err("notes")}
              </div>
            </div>
          </div>
        </div>

        <aside className="hero" aria-live="polite">
          <div className="label">Monthly EMI</div>
          <div className="big">{preview ? <Fit>{money(preview.summary.emi)}</Fit> : "₹ —"}</div>
          {preview ? (
            <dl className="kv-rows" style={{ marginTop: 14 }}>
              {[
                ["Loan amount", money(Number(clean(principal)))],
                ["Total interest", money(preview.summary.totalInterest)],
                ["Total payable", money(preview.summary.totalPayable)],
                ["Number of EMIs", String(preview.rows.length)],
                ["First EMI", date(preview.rows[0].dueDate)],
                ["Last EMI", date(preview.summary.endDate)],
              ].map(([k, v]) => (
                <div key={k} style={{ borderColor: "var(--hero-line)" }}>
                  <dt style={{ color: "var(--hero-muted)" }}>{k}</dt>
                  <dd style={{ color: "var(--hero-text)" }}>
                    <Fit>{v}</Fit>
                  </dd>
                </div>
              ))}
            </dl>
          ) : (
            <p style={{ color: "var(--hero-muted)", marginTop: 10 }}>Enter amount, interest, tenure and first EMI date to see the EMI.</p>
          )}
        </aside>
      </div>

      <div className="form-actions">
        <Link prefetch={false} href={loan ? `/loans/${loan.id}` : `/customers/${customerId}`} className="btn btn-outline">
          Cancel
        </Link>
        <SubmitButton pending={pending} pendingText="Saving…">
          {loan ? "Save changes" : "Add loan"}
        </SubmitButton>
      </div>
    </form>
  );
}
