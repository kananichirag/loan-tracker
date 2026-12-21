import { test } from "node:test";
import assert from "node:assert/strict";
import { CHEQUE_RULES, CUSTOMER_RULES, DOCUMENT_RULES, LOAN_RULES, PAYMENT_RULES, decimalChars, typingValue, validateAll, validateField } from "./rules";
import { addMonthsISO, todayISO } from "./emi";

const C = CUSTOMER_RULES;

test("mobile: typing stops at 10 digits, pasted +91 / 0 prefixes are removed", () => {
  assert.equal(typingValue(C.phone, "111111111111111111111111"), "1111111111");
  assert.equal(typingValue(C.phone, "98a76-54 32@10"), "9876543210");
  assert.equal(typingValue(C.phone, "+91 98765 43210"), "9876543210");
  assert.equal(typingValue(C.phone, "09876543210"), "9876543210");
  assert.match(validateField(C.phone, "1111111111")!, /start with 6, 7, 8 or 9/);
  assert.match(validateField(C.phone, "98765")!, /exactly 10 digits/);
  assert.equal(validateField(C.phone, "9876543210"), undefined);
  assert.match(validateField(C.phone, "")!, /required/);
});

test("alternate number must differ from mobile", () => {
  const errs = validateAll(C, { name: "Ravi", phone: "9876543210", altPhone: "+91 98765 43210" });
  assert.match(errs.altPhone, /different/);
});

test("name, email, PAN, Aadhaar", () => {
  assert.equal(typingValue(C.name, "Ram3sh  Patel!"), "Ramsh Patel");
  assert.equal(validateField(C.name, "રમેશ પટેલ"), undefined); // Gujarati letters allowed
  assert.match(validateField(C.name, "R")!, /at least 2/);
  assert.equal(typingValue(C.email, "a b@x.com"), "ab@x.com");
  assert.match(validateField(C.email, "name@gmail")!, /valid email/);
  assert.equal(validateField(C.email, "Name.Surname@Gmail.com"), undefined);
  assert.equal(typingValue(C.pan, "abcde-1234f99"), "ABCDE1234F");
  assert.match(validateField(C.pan, "ABCDE12345")!, /5 letters/);
  assert.equal(typingValue(C.aadhaarLast4, "12a345"), "1234");
  assert.match(validateField(C.aadhaarLast4, "12")!, /4 digits/);
});

test("amount inputs keep one decimal point and 2 decimals", () => {
  assert.equal(decimalChars("1,50,000.567", 10), "150000.56");
  assert.equal(decimalChars("12.3.4", 2), "12.34");
  assert.equal(decimalChars("0005", 10), "5");
  assert.equal(decimalChars(".5", 2), "0.5");
  assert.equal(typingValue(LOAN_RULES.annualRate, "123.456"), "12.45");
});

test("loan rules", () => {
  const base = { loanType: "Home Loan", loanDate: todayISO(), principal: "500000", annualRate: "9.5", tenureMonths: "240", firstEmiDate: todayISO() };
  assert.deepEqual(validateAll(LOAN_RULES, base), {});
  assert.match(validateAll(LOAN_RULES, { ...base, principal: "500" }).principal, /at least/);
  assert.match(validateAll(LOAN_RULES, { ...base, annualRate: "75" }).annualRate, /between 0% and 50%/);
  assert.equal(validateAll(LOAN_RULES, { ...base, annualRate: "0" }).annualRate, undefined);
  assert.match(validateAll(LOAN_RULES, { ...base, tenureMonths: "600" }).tenureMonths, /40 years/);
  assert.match(validateAll(LOAN_RULES, { ...base, firstEmiDate: addMonthsISO(todayISO(), 30) }).firstEmiDate, /2 years ahead/);
  assert.match(validateAll(LOAN_RULES, { ...base, processingFee: "600000" }).processingFee, /more than the loan/);
  assert.match(validateAll(LOAN_RULES, { ...base, alreadyPaid: "300" }).alreadyPaid, /240/);
  assert.match(validateAll(LOAN_RULES, { ...base, loanType: "Hacker Loan" }).loanType, /from the list/);
  assert.match(validateAll(LOAN_RULES, { ...base, loanDate: "" }).loanDate, /date the loan was given/);
  assert.match(validateAll(LOAN_RULES, { ...base, loanDate: addMonthsISO(todayISO(), 1) }).loanDate, /future/);
  assert.match(
    validateAll(LOAN_RULES, { ...base, loanDate: todayISO(), firstEmiDate: addMonthsISO(todayISO(), -1) }).firstEmiDate,
    /before the loan date/,
  );
  assert.equal("bankName" in LOAN_RULES, false);
});

test("payment mode and penalty", () => {
  assert.match(validateField(PAYMENT_RULES.mode, "")!, /Cash or GPay/);
  assert.match(validateField(PAYMENT_RULES.mode, "cheque")!, /Cash or GPay/);
  assert.equal(validateField(PAYMENT_RULES.mode, "gpay"), undefined);
  assert.equal(validateField(PAYMENT_RULES.penalty, ""), undefined);
  assert.equal(validateField(PAYMENT_RULES.penalty, "250"), undefined);
  assert.equal(typingValue(PAYMENT_RULES.penalty, "-25"), "25");
});

test("document and cheque rules", () => {
  assert.match(validateField(DOCUMENT_RULES.name, "")!, /which document/);
  assert.equal(validateField(DOCUMENT_RULES.name, "Aadhaar card"), undefined);
  assert.match(validateField(DOCUMENT_RULES.receivedOn, addMonthsISO(todayISO(), 1))!, /future/);
  assert.match(validateField(CHEQUE_RULES.chequeNo, "1234")!, /6 digits/);
  assert.equal(typingValue(CHEQUE_RULES.chequeNo, "00 12-345 67"), "001234");
  assert.equal(validateField(CHEQUE_RULES.chequeNo, "001234"), undefined);
  assert.match(validateField(CHEQUE_RULES.bankName, "")!, /bank name/);
  assert.equal(validateField(CHEQUE_RULES.amount, ""), undefined);
  assert.equal(validateField(CHEQUE_RULES.chequeDate, addMonthsISO(todayISO(), 3)), undefined);
  assert.match(validateField(CHEQUE_RULES.status, "lost")!, /status/);
});

test("payment rules", () => {
  assert.match(validateField(PAYMENT_RULES.paidOn, addMonthsISO(todayISO(), 1))!, /future/);
  assert.match(validateField(PAYMENT_RULES.amount, "0")!, /more than/);
  assert.equal(validateField(PAYMENT_RULES.amount, "484.01"), undefined);
});
