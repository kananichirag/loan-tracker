"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { callOp } from "@/lib/api";
import { Icon, type IconName } from "./ui";
import { useConfirm } from "./ConfirmDialog";
import { NavLoader } from "./BankLoader";

const NAV: { href: string; label: string; short: string; icon: IconName }[] = [
  { href: "/", label: "Dashboard", short: "Home", icon: "dashboard" },
  { href: "/customers", label: "Customers", short: "Customers", icon: "customers" },
  { href: "/loans", label: "Loans & EMIs", short: "Loans", icon: "loan" },
  { href: "/calculator", label: "EMI Calculator", short: "Calculator", icon: "calculator" },
  { href: "/export", label: "Export to Excel", short: "Export", icon: "export" },
];

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname() ?? "/";
  const confirm = useConfirm();

  const signOut = async () => {
    const yes = await confirm({
      title: "Sign out?",
      message: "You will need your email and password to sign in again.",
      confirmLabel: "Sign out",
      icon: "logout",
    });
    if (!yes) return;
    await callOp("logout");
    window.location.assign("/login"); // full reload clears all cached pages
  };

  return (
    <div className="shell">
      <aside className="sidebar">
        <Link prefetch={false} href="/" className="brand">
          <Icon name="logo" size={40} />
          <div>
            <div className="brand-name">Shree Kuber</div>
            <div className="brand-sub">Finance</div>
          </div>
        </Link>
        <nav className="side-nav" aria-label="Main">
          {NAV.map((item) => (
            <Link prefetch={false}
              key={item.href}
              href={item.href}
              className={`side-link${isActive(pathname, item.href) ? " active" : ""}`}
              aria-current={isActive(pathname, item.href) ? "page" : undefined}
            >
              <span className="icon-tile">
                <Icon name={item.icon} size={22} />
              </span>
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="side-foot">
          <button type="button" className="side-link" onClick={signOut}>
            <span className="icon-tile">
              <Icon name="logout" size={20} />
            </span>
            Sign out
          </button>
        </div>
      </aside>

      <div className="main">
        <header className="topbar">
          <Link prefetch={false} href="/" className="flex">
            <Icon name="logo" size={32} />
            <span className="brand-name">Shree Kuber Finance</span>
          </Link>
          <button type="button" className="topbar-logout" aria-label="Sign out" onClick={signOut}>
            <Icon name="logout" size={22} />
          </button>
        </header>
        <main className="page">{children}</main>
      </div>

      <nav className="bottom-nav" aria-label="Main">
        {NAV.map((item) => (
          <Link prefetch={false}
            key={item.href}
            href={item.href}
            className={`bottom-link${isActive(pathname, item.href) ? " active" : ""}`}
            aria-current={isActive(pathname, item.href) ? "page" : undefined}
          >
            <Icon name={item.icon} size={24} />
            {item.short}
          </Link>
        ))}
      </nav>

      <Suspense fallback={null}>
        <NavLoader />
      </Suspense>
    </div>
  );
}
