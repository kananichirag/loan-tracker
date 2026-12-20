import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LoanForm } from "@/components/LoanForm";
import { PageHeader } from "@/components/ui";
import { getLoan } from "@/lib/data";

export const metadata: Metadata = { title: "Edit loan" };

export default async function EditLoanPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const loan = await getLoan(id);
  if (!loan) notFound();
  return (
    <>
      <PageHeader back={{ href: `/loans/${id}`, label: `${loan.bankName} loan` }} eyebrow="Edit loan" title={loan.customerName} />
      {loan.payments.length > 0 && (
        <div className="alert alert-info">
          Changing the amount, interest or tenure recalculates the schedule. Payments already recorded stay attached to their EMI numbers.
        </div>
      )}
      <LoanForm customerId={loan.customerId} customerName={loan.customerName} loan={loan} />
    </>
  );
}
