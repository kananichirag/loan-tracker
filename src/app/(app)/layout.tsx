import { AppShell } from "@/components/AppShell";
import { requireAdmin } from "@/lib/auth";

// Every page in here reads live data from MongoDB.
export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return <AppShell>{children}</AppShell>;
}
