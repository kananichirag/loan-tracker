import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CustomerForm } from "@/components/CustomerForm";
import { PageHeader } from "@/components/ui";
import { getCustomer } from "@/lib/data";

export const metadata: Metadata = { title: "Edit customer" };

export default async function EditCustomerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const customer = await getCustomer(id);
  if (!customer) notFound();
  return (
    <>
      <PageHeader back={{ href: `/customers/${id}`, label: customer.name }} eyebrow="Edit" title={customer.name} />
      <CustomerForm customer={customer} />
    </>
  );
}
