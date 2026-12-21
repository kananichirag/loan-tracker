import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const PaymentSchema = new Schema(
  {
    installmentNo: { type: Number, required: true, min: 1 },
    paidOn: { type: Date, required: true },
    amount: { type: Number, required: true, min: 0 },
    /** "cash" | "gpay"; "" for old or bulk-marked payments. */
    mode: { type: String, enum: ["cash", "gpay", ""], default: "" },
    reference: { type: String, default: "", trim: true, maxlength: 60 },
    /** Late-payment penalty, stored apart from the EMI amount. */
    penalty: { type: Number, default: 0, min: 0 },
    note: { type: String, default: "", trim: true, maxlength: 300 },
  },
  { _id: false },
);

/** A paper document taken from the customer (details only, no file upload). */
const DocumentSchema = new Schema({
  name: { type: String, required: true, trim: true, maxlength: 80 },
  details: { type: String, default: "", trim: true, maxlength: 300 },
  receivedOn: { type: Date, default: null },
  status: { type: String, enum: ["held", "returned"], default: "held" },
});

/** A cheque taken from the customer (details only, no image upload). */
const ChequeSchema = new Schema({
  chequeNo: { type: String, required: true, trim: true, maxlength: 10 },
  bankName: { type: String, required: true, trim: true, maxlength: 80 },
  amount: { type: Number, default: 0, min: 0 },
  chequeDate: { type: Date, default: null },
  status: { type: String, enum: ["held", "deposited", "cleared", "bounced", "returned"], default: "held" },
  note: { type: String, default: "", trim: true, maxlength: 300 },
});

const LoanSchema = new Schema(
  {
    customer: { type: Schema.Types.ObjectId, ref: "Customer", required: true, index: true },
    /** No longer asked for: every loan is given by Shree Kuber Finance. Kept so old records are not lost. */
    bankName: { type: String, default: "", trim: true, maxlength: 120 },
    loanType: { type: String, required: true, trim: true, maxlength: 60 },
    accountNumber: { type: String, default: "", trim: true, maxlength: 60 },
    /** The day the money was given to the customer. */
    loanDate: { type: Date, default: null },
    principal: { type: Number, required: true, min: 1 },
    annualRate: { type: Number, required: true, min: 0, max: 100 },
    tenureMonths: { type: Number, required: true, min: 1, max: 600 },
    interestType: { type: String, enum: ["reducing", "flat"], default: "reducing" },
    firstEmiDate: { type: Date, required: true },
    processingFee: { type: Number, default: 0, min: 0 },
    status: { type: String, enum: ["active", "closed"], default: "active", index: true },
    notes: { type: String, default: "", trim: true, maxlength: 2000 },
    payments: { type: [PaymentSchema], default: [] },
    documents: { type: [DocumentSchema], default: [] },
    cheques: { type: [ChequeSchema], default: [] },
  },
  { timestamps: true },
);

export type LoanDoc = InferSchemaType<typeof LoanSchema> & { _id: mongoose.Types.ObjectId };

export const Loan: Model<LoanDoc> =
  (mongoose.models.Loan as Model<LoanDoc>) || mongoose.model<LoanDoc>("Loan", LoanSchema);
