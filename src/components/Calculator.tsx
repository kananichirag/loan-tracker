"use client";

import { useMemo, useState } from "react";
import { buildSchedule, summarize, termsAreValid, todayISO, type InterestType } from "@/lib/emi";
import { date, money } from "@/lib/format";
import { Fit, IconTile } from "./ui";
import { CALC_LIMITS, LOAN_LIMITS, decimalChars } from "@/lib/rules";
import { moneyShort } from "@/lib/format";

const clean = (s: string) => s.replace(/[,\s₹]/g, "");

export function Calculator() {
  const [principal, setPrincipal] = useState("500000");
  const [rate, setRate] = useState("10.5");
  const [years, setYears] = useState("5");
  const [interestType, setInterestType] = useState<InterestType>("reducing");
  const [start] = useState(() => todayISO());
  const [limit, setLimit] = useState(24);

  const result = useMemo(() => {
    const terms = {
      principal: Number(clean(principal)),
      annualRate: Number(clean(rate)),
      tenureMonths: Math.round(Number(clean(years)) * 12),
      interestType,
      firstEmiDate: start,
    };
    if (!termsAreValid(terms) || terms.principal < LOAN_LIMITS.minPrincipal || terms.principal > LOAN_LIMITS.maxPrincipal || terms.annualRate > LOAN_LIMITS.maxRate || terms.tenureMonths > CALC_LIMITS.maxYears * 12) return null;
    const rows = buildSchedule(terms, [], { today: "0000-01-01" });
    return { rows, s: summarize(terms, rows), principal: terms.principal };
  }, [principal, rate, years, interestType, start]);

  const p = Number(clean(principal));
  const r = Number(clean(rate));
  const y = Number(clean(years));
  const errors = {
    principal: !principal ? "Enter the loan amount" : p < LOAN_LIMITS.minPrincipal ? `At least ${moneyShort(LOAN_LIMITS.minPrincipal)}` : p > LOAN_LIMITS.maxPrincipal ? "At most ₹100 crore" : "",
    rate: rate === "" ? "Enter the interest rate" : r > LOAN_LIMITS.maxRate ? `At most ${LOAN_LIMITS.maxRate}%` : "",
    years: !years ? "Enter the tenure" : y * 12 < 1 ? "At least 1 month" : y > CALC_LIMITS.maxYears ? `At most ${CALC_LIMITS.maxYears} years` : "",
  };
  const valid = !errors.principal && !errors.rate && !errors.years;

  const interestShare = result ? Math.round((result.s.totalInterest / result.s.totalPayable) * 100) : 0;

  return (
    <>
      <div className="grid-main">
        <div className="card card-pad">
          <div className="form-section-title">
            <IconTile name="calculator" />
            <h2>Loan terms</h2>
          </div>
          <div className="form-grid">
            <div className="field full">
              <label htmlFor="c-principal">Loan amount</label>
              <div className="input-affix">
                <span className="affix left">₹</span>
                <input id="c-principal" className="input has-left" inputMode="decimal" value={principal} onChange={(e) => setPrincipal(decimalChars(e.target.value, 10))} aria-invalid={errors.principal ? true : undefined} />
              </div>
              {errors.principal ? <span className="field-error">{errors.principal}</span> : <span className="help">{moneyShort(p)}</span>}
            </div>
            <div className="field">
              <label htmlFor="c-rate">Interest rate</label>
              <div className="input-affix">
                <input id="c-rate" className="input has-right" inputMode="decimal" value={rate} onChange={(e) => setRate(decimalChars(e.target.value, 2))} aria-invalid={errors.rate ? true : undefined} />
                <span className="affix right">% p.a.</span>
              </div>
              {errors.rate && <span className="field-error">{errors.rate}</span>}
            </div>
            <div className="field">
              <label htmlFor="c-years">Tenure</label>
              <div className="input-affix">
                <input id="c-years" className="input has-right" inputMode="decimal" value={years} onChange={(e) => setYears(decimalChars(e.target.value, 2, 1))} aria-invalid={errors.years ? true : undefined} />
                <span className="affix right">years</span>
              </div>
              {errors.years ? <span className="field-error">{errors.years}</span> : <span className="help">= {Math.round(y * 12)} months</span>}
            </div>
            <div className="field full">
              <span className="label">Interest method</span>
              <div className="segmented">
                <label>
                  <input type="radio" name="c-type" checked={interestType === "reducing"} onChange={() => setInterestType("reducing")} />
                  Reducing balance
                </label>
                <label>
                  <input type="radio" name="c-type" checked={interestType === "flat"} onChange={() => setInterestType("flat")} />
                  Flat rate
                </label>
              </div>
            </div>
          </div>
        </div>

        <aside className="hero" aria-live="polite">
          <div className="label">Monthly EMI</div>
          <div className="big">{result ? <Fit>{money(result.s.emi)}</Fit> : "₹ —"}</div>
          {result ? (
            <>
              <div className="progress" style={{ marginTop: 16 }}>
                <span style={{ width: `${100 - interestShare}%` }} />
              </div>
              <div className="flex-between small" style={{ color: "var(--hero-muted)", marginTop: 6 }}>
                <span>Principal {100 - interestShare}%</span>
                <span>Interest {interestShare}%</span>
              </div>
              <dl className="kv-rows" style={{ marginTop: 12 }}>
                {[
                  ["Loan amount", money(result.principal)],
                  ["Total interest", money(result.s.totalInterest)],
                  ["Total payable", money(result.s.totalPayable)],
                  ["Number of EMIs", String(result.rows.length)],
                ].map(([k, v]) => (
                  <div key={k} style={{ borderColor: "var(--hero-line)" }}>
                    <dt style={{ color: "var(--hero-muted)" }}>{k}</dt>
                    <dd style={{ color: "var(--hero-text)" }}>
                      <Fit>{v}</Fit>
                    </dd>
                  </div>
                ))}
              </dl>
            </>
          ) : (
            <p style={{ color: "var(--hero-muted)", marginTop: 10 }}>{valid ? "Check the values on the left." : "Fix the highlighted values to see the EMI."}</p>
          )}
        </aside>
      </div>

      {result && (
        <div className="card section">
          <div className="card-head">
            <div className="title">
              <IconTile name="calendar" />
              <div>
                <h2>Month-by-month breakdown</h2>
                <p className="small muted">Assuming the first EMI is today</p>
              </div>
            </div>
          </div>
          <div className="table-wrap">
            <table className="table stack">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Month</th>
                  <th className="right">EMI</th>
                  <th className="right">Principal</th>
                  <th className="right">Interest</th>
                  <th className="right">Balance left</th>
                </tr>
              </thead>
              <tbody>
                {result.rows.slice(0, limit).map((r) => (
                  <tr key={r.no}>
                    <td data-label="EMI no.">#{r.no}</td>
                    <td data-label="Due">{date(r.dueDate)}</td>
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
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {result.rows.length > 24 && (
            <div className="show-more">
              <span className="small muted">
                Showing {Math.min(limit, result.rows.length)} of {result.rows.length} months
              </span>
              {limit < result.rows.length ? (
                <>
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => setLimit((l) => l + 24)}>
                    Show {Math.min(24, result.rows.length - limit)} more
                  </button>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => setLimit(result.rows.length)}>
                    Show all
                  </button>
                </>
              ) : (
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setLimit(24)}>
                  Show less
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </>
  );
}
