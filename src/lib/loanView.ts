// Shared by the server and the browser: turns a stored loan into its schedule and totals.
import { buildSchedule, summarize, todayISO, type InterestType, type LoanSummary, type LoanTerms, type PaymentInfo, type ScheduleRow } from "./emi";

export type DocumentStatus = "held" | "returned";
export type ChequeStatus = "held" | "deposited" | "cleared" | "bounced" | "returned";

/** A paper document taken from the customer. Details only, no file. */
export type LoanDocumentDTO = { id: string; name: string; details: string; receivedOn: string; status: DocumentStatus };

/** A cheque taken from the customer. Details only, no image. */
export type ChequeDTO = { id: string; chequeNo: string; bankName: string; amount: number; chequeDate: string; status: ChequeStatus; note: string };

export type LoanDTO = {
  id: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  loanType: string;
  accountNumber: string;
  /** Day the loan amount was given ("" on loans added before this field existed). */
  loanDate: string;
  principal: number;
  annualRate: number;
  tenureMonths: number;
  interestType: InterestType;
  firstEmiDate: string;
  processingFee: number;
  status: "active" | "closed";
  notes: string;
  payments: PaymentInfo[];
  documents: LoanDocumentDTO[];
  cheques: ChequeDTO[];
  createdAt: string;
};

export type LoanView = LoanDTO & { terms: LoanTerms; schedule: ScheduleRow[]; summary: LoanSummary };

export function viewLoan(loan: LoanDTO, today = todayISO()): LoanView {
  const terms: LoanTerms = {
    principal: loan.principal,
    annualRate: loan.annualRate,
    tenureMonths: loan.tenureMonths,
    interestType: loan.interestType,
    firstEmiDate: loan.firstEmiDate,
  };
  const schedule = buildSchedule(terms, loan.payments, { today, loanClosed: loan.status === "closed" });
  return { ...loan, terms, schedule, summary: summarize(terms, schedule) };
}
