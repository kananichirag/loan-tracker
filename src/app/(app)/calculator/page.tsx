import type { Metadata } from "next";
import { Calculator } from "@/components/Calculator";
import { PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "EMI Calculator" };

export default function CalculatorPage() {
  return (
    <>
      <PageHeader eyebrow="Tools" title="EMI Calculator" sub="Quick quote for a customer — nothing is saved." art="calc-3d" />
      <Calculator />
    </>
  );
}
