import type { Metadata } from "next";
import Link from "next/link";
import { Chevron, Empty, Fit, Icon, PageHeader } from "@/components/ui";
import { Pagination, PAGE_SIZE } from "@/components/Pagination";
import { listCustomersPage } from "@/lib/data";
import { initials, moneyShort } from "@/lib/format";

export const metadata: Metadata = { title: "Customers" };

export default async function CustomersPage({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  const { q = "", page: pageParam } = await searchParams;
  const requested = Math.floor(Number(pageParam)) || 1;
  const { items: customers, total, page } = await listCustomersPage(q, requested, PAGE_SIZE);

  return (
    <>
      <PageHeader
        eyebrow="Records"
        title="Customers"
        sub={`${total} ${q ? "matching" : "total"} customer${total === 1 ? "" : "s"}`}
        actions={
          <Link prefetch={false} href="/customers/new" className="btn btn-primary">
            <Icon name="add-dark" size={20} /> Add customer
          </Link>
        }
      />

      <form className="toolbar" role="search">
        <div className="search-box">
          <Icon name="search" size={18} />
          <input
            name="q"
            type="search"
            defaultValue={q}
            className="input"
            placeholder="Search name, phone, email, city or PAN"
            aria-label="Search customers"
            enterKeyHint="search"
          />
        </div>
        <button type="submit" className="btn btn-outline">
          Search
        </button>
        {q && (
          <Link prefetch={false} href="/customers" className="btn btn-ghost">
            Clear
          </Link>
        )}
      </form>

      <div className="card">
        {customers.length === 0 ? (
          <Empty
            icon="customers"
            title={q ? "No customers match your search" : "No customers yet"}
            text={q ? "Try a different name or number." : "Add your first customer to start tracking loans."}
            action={
              !q && (
                <Link prefetch={false} href="/customers/new" className="btn btn-primary">
                  Add customer
                </Link>
              )
            }
          />
        ) : (
          customers.map((c) => (
            <Link prefetch={false} key={c.id} href={`/customers/${c.id}`} className="list-item">
              <span className="avatar">{initials(c.name)}</span>
              <div className="grow">
                <div className="title">{c.name}</div>
                <div className="meta">
                  {c.phone}
                  {c.city ? ` · ${c.city}` : ""}
                  {c.email ? ` · ${c.email}` : ""}
                </div>
              </div>
              <div className="end">
                <div className="num" style={{ fontWeight: 600 }}>
                  {c.loanCount ? <Fit>{moneyShort(c.totalBorrowed)}</Fit> : "—"}
                </div>
                <div className="small muted">
                  {c.loanCount} loan{c.loanCount === 1 ? "" : "s"}
                  {c.activeLoans ? ` · ${c.activeLoans} active` : ""}
                </div>
              </div>
              <Chevron />
            </Link>
          ))
        )}
        <Pagination page={page} total={total} basePath="/customers" params={{ q }} noun={total === 1 ? "customer" : "customers"} />
      </div>
    </>
  );
}
