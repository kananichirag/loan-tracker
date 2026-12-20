import Link from "next/link";
import type { ReactNode } from "react";
import { STATUS_LABEL } from "@/lib/format";
import type { EmiStatus } from "@/lib/emi";
import { bankInitials, bankLogo } from "@/lib/banks";

export type IconName =
  | "logo" | "dashboard" | "customers" | "loan" | "money" | "calculator" | "export" | "bank"
  | "calendar" | "add" | "search" | "logout" | "phone" | "mail" | "edit" | "delete" | "check"
  | "alert" | "undo" | "back" | "interest" | "eye" | "eye-off" | "add-dark" | "lock";

/** Image icon from /public/icons. Fixed width/height so nothing jumps while loading. */
export function Icon({ name, size = 22, className }: { name: IconName; size?: number; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={`/icons/${name}.svg`} width={size} height={size} alt="" aria-hidden="true" className={className} draggable={false} />
  );
}

export function IconTile({ name, size = 22 }: { name: IconName; size?: number }) {
  return (
    <span className="icon-tile">
      <Icon name={name} size={size} />
    </span>
  );
}

export function PageHeader({
  title,
  eyebrow,
  sub,
  actions,
  back,
  art,
}: {
  title: ReactNode;
  eyebrow?: string;
  sub?: ReactNode;
  actions?: ReactNode;
  back?: { href: string; label: string };
  /** Decorative illustration from /public/decor, e.g. "bank-3d". */
  art?: "bank-3d" | "calc-3d" | "excel-3d";
}) {
  return (
    <header className={`page-hero${art ? " has-art" : ""}`}>
      {back && (
        <Link prefetch={false} href={back.href} className="back-link">
          <Icon name="back" size={16} /> {back.label}
        </Link>
      )}
      <div className="page-head">
        <div style={{ minWidth: 0 }}>
          {eyebrow && <div className="eyebrow">{eyebrow}</div>}
          <h1>{title}</h1>
          {sub && <div className="sub">{sub}</div>}
        </div>
        {actions && <div className="head-actions">{actions}</div>}
      </div>
      {art && (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="hero-art" src={`/decor/${art}.svg`} width={140} height={130} alt="" aria-hidden="true" draggable={false} />
      )}
    </header>
  );
}

/** The lender's logo when we have it, otherwise a neat monogram tile. */
export function BankLogo({ name, small }: { name: string; small?: boolean }) {
  const src = bankLogo(name);
  const cls = `bank-logo${small ? " sm" : ""}`;
  return src ? (
    <span className={cls} title={name}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={name} loading="lazy" decoding="async" draggable={false} />
    </span>
  ) : (
    <span className={`${cls} mono`} title={name} aria-hidden="true">
      {bankInitials(name)}
    </span>
  );
}

/** Small "›" at the end of tappable rows. */
export function Chevron() {
  return <Icon name="back" size={16} className="chev flip" />;
}

const TONE: Partial<Record<IconName, string>> = {
  customers: "blue",
  calendar: "blue",
  bank: "gold",
  money: "green",
  check: "green",
  alert: "red",
  loan: "violet",
  interest: "violet",
};

/**
 * A number that always fits its box on one line: CSS shrinks the text only when the
 * box is too narrow for this many characters (see .fit in globals.css). Normal
 * amounts keep their full size; a ₹100-crore total just gets a little smaller.
 */
export function Fit({ children }: { children: string | number }) {
  const text = String(children);
  return (
    <span className="fit" style={{ ["--len" as string]: Math.max(text.length, 1) }}>
      {text}
    </span>
  );
}

export function StatCard({
  icon,
  label,
  value,
  hint,
  alert,
}: {
  icon: IconName;
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  alert?: boolean;
}) {
  return (
    <div className={`card stat tone-${alert ? "red" : (TONE[icon] ?? "violet")}${alert ? " stat-alert" : ""}`}>
      <span className="icon-tile">
        <Icon name={icon} size={26} />
      </span>
      <div style={{ minWidth: 0 }}>
        <div className="label">{label}</div>
        <div className="value">{typeof value === "string" || typeof value === "number" ? <Fit>{value}</Fit> : value}</div>
        {hint && <div className="hint">{hint}</div>}
      </div>
    </div>
  );
}

export function StatusBadge({ status }: { status: EmiStatus }) {
  return <span className={`badge badge-${status}`}>{STATUS_LABEL[status]}</span>;
}

export function LoanStatusBadge({ status }: { status: string }) {
  return status === "closed" ? (
    <span className="badge badge-closed">Closed</span>
  ) : (
    <span className="badge badge-active">Active</span>
  );
}

export function Empty({
  icon,
  title,
  text,
  action,
}: {
  icon: IconName;
  title: string;
  text?: string;
  action?: ReactNode;
}) {
  return (
    <div className="empty">
      <Icon name={icon} size={56} />
      <h3>{title}</h3>
      {text && <p>{text}</p>}
      {action}
    </div>
  );
}

export function Progress({ value }: { value: number }) {
  const v = Math.max(0, Math.min(100, value));
  return (
    <div className="progress" role="progressbar" aria-valuenow={v} aria-valuemin={0} aria-valuemax={100}>
      <span style={{ width: `${v}%` }} />
    </div>
  );
}
