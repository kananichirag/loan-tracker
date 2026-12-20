import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LoanForm } from "@/components/LoanForm";
import { PageHeader } from "@/components/ui";
import { getCustomer } from "@/lib/data";

export const metadata: Metadata = { title: "Add loan" };

export default async function NewLoanPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const customer = await getCustomer(id);
  if (!customer) notFound();
  return (
    <>
      <PageHeader back={{ href: `/customers/${id}`, label: customer.name }} eyebrow="New loan" title="Add loan" />
      <LoanForm customerId={customer.id} customerName={customer.name} />
    </>
  );
}
