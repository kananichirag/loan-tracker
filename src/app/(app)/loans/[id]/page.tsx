import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LoanDetail } from "@/components/LoanDetail";
import { getLoanDTO } from "@/lib/data";
import { todayISO } from "@/lib/emi";

export const metadata: Metadata = { title: "Loan" };

export default async function LoanPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const loan = await getLoanDTO(id);
  if (!loan) notFound();
  // key: a fresh component (and state) for each loan / each server load
  return <LoanDetail key={`${loan.id}-${loan.payments.length}-${loan.status}`} initial={loan} today={todayISO()} />;
}
