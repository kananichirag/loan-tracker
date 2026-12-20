import { test } from "node:test";
import assert from "node:assert/strict";
import { addMonthsISO, buildSchedule, calcEmi, summarize, isValidISODate, type LoanTerms } from "./emi";

const base: LoanTerms = {
  principal: 15000,
  annualRate: 10,
  tenureMonths: 36,
  interestType: "reducing",
  firstEmiDate: "2026-01-05",
};

test("reducing-balance EMI matches the bank formula", () => {
  assert.equal(calcEmi(base), 484.01);
  assert.equal(calcEmi({ ...base, principal: 1000000, annualRate: 8.5, tenureMonths: 240 }), 8678.23);
});

test("flat and zero-interest EMI", () => {
  // 15000 + 15000*10%*3 = 19500 / 36
  assert.equal(calcEmi({ ...base, interestType: "flat" }), 541.67);
  assert.equal(calcEmi({ ...base, annualRate: 0 }), 416.67);
});

test("schedule ends at zero and principal parts add up to the loan", () => {
  for (const interestType of ["reducing", "flat"] as const) {
    const rows = buildSchedule({ ...base, interestType }, [], { today: "2025-01-01" });
    assert.equal(rows.length, 36);
    assert.equal(rows.at(-1)!.balance, 0);
    const principalSum = rows.reduce((s, r) => s + r.principal, 0);
    assert.ok(Math.abs(principalSum - 15000) < 0.01, `${interestType}: ${principalSum}`);
    for (const r of rows) assert.ok(Math.abs(r.principal + r.interest - r.emi) < 0.011);
  }
  const s = summarize(base, buildSchedule(base, [], { today: "2025-01-01" }));
  assert.ok(Math.abs(s.totalInterest - 2424.28) < 0.01, String(s.totalInterest));
});

test("due dates clamp to month end", () => {
  assert.equal(addMonthsISO("2026-01-31", 1), "2026-02-28");
  assert.equal(addMonthsISO("2028-01-31", 1), "2028-02-29");
  assert.equal(addMonthsISO("2026-11-15", 3), "2027-02-15");
  assert.equal(addMonthsISO("2026-01-31", 2), "2026-03-31");
});

test("statuses: paid, overdue, due, upcoming, closed", () => {
  const rows = buildSchedule(
    base,
    [{ installmentNo: 1, paidOn: "2026-01-05", amount: 484.01 }],
    { today: "2026-03-10" },
  );
  assert.deepEqual(rows.slice(0, 4).map((r) => r.status), ["paid", "overdue", "overdue", "upcoming"]);
  const rows2 = buildSchedule(base, [], { today: "2026-03-01" });
  assert.equal(rows2[2].status, "due"); // 5 Mar, same month, not yet passed
  const closed = buildSchedule(base, [], { today: "2026-03-10", loanClosed: true });
  assert.equal(closed[1].status, "closed");

  const s = summarize(base, rows);
  assert.equal(s.paidCount, 1);
  assert.equal(s.overdueCount, 2);
  assert.equal(s.nextDue?.no, 2);
  assert.equal(s.amountPaid, 484.01);
});

test("invalid input gives no schedule instead of crashing", () => {
  assert.deepEqual(buildSchedule({ ...base, principal: 0 }), []);
  assert.deepEqual(buildSchedule({ ...base, firstEmiDate: "2026-02-30" }), []);
  assert.equal(calcEmi({ ...base, tenureMonths: 0 }), 0);
  assert.equal(isValidISODate("2026-13-01"), false);
});

import { date, money, moneyShort, monthLabel } from "./format";

test("formatting is deterministic Indian style", () => {
  assert.equal(money(1234567.5), "₹12,34,567.50");
  assert.equal(money(484.01), "₹484.01");
  assert.equal(money(-1500), "-₹1,500.00");
  assert.equal(moneyShort(100000), "₹1,00,000");
  assert.equal(moneyShort(999.6), "₹1,000");
  assert.equal(date("2026-09-05"), "05 Sep 2026");
  assert.equal(date(""), "—");
  assert.equal(monthLabel("2026-12-20"), "December 2026");
});
