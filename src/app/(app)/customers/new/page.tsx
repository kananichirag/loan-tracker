import type { Metadata } from "next";
import { CustomerForm } from "@/components/CustomerForm";
import { PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Add customer" };

export default function NewCustomerPage() {
  return (
    <>
      <PageHeader back={{ href: "/customers", label: "Customers" }} eyebrow="New record" title="Add customer" />
      <CustomerForm />
    </>
  );
}
