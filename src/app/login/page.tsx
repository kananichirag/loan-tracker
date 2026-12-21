import type { Metadata } from "next";
import { Icon, IconTile } from "@/components/ui";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <div className="login-wrap">
      <section className="login-art">
        <div className="flex">
          <Icon name="logo" size={44} />
          <div>
            <div className="brand-name">Shree Kuber Finance</div>
            <div className="brand-sub">Admin</div>
          </div>
        </div>
        <div>
          <h2>Every customer, every loan, every EMI — in one ledger.</h2>
          <p>Record customers and loans, collect monthly EMIs by cash or GPay, and keep track of documents and cheques.</p>
          <div className="login-points">
            <div>
              <IconTile name="customers" /> Customer records with your own extra fields
            </div>
            <div>
              <IconTile name="calculator" /> Automatic EMI, interest and balance schedule
            </div>
            <div>
              <IconTile name="cheque" /> Documents and cheques noted per loan
            </div>
          </div>
        </div>
        <p className="small">Private admin area</p>
      </section>
      <section className="login-form-side">
        <div className="login-card">
          {/* Phones only: brand row and bank drawing inside the midnight header */}
          <div className="login-m-brand">
            <Icon name="logo" size={38} />
            <div>
              <div className="brand-name">Shree Kuber Finance</div>
              <div className="brand-sub">Admin</div>
            </div>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="login-m-art" src="/decor/bank-3d.svg" alt="" width={112} height={105} />

          <div className="login-head">
            <span className="login-head-logo">
              <Icon name="logo" size={48} />
            </span>
            <div>
              <h1>Welcome back</h1>
              <p className="muted">Sign in to manage your customers</p>
            </div>
          </div>
          <LoginForm />

          <ul className="login-m-points" aria-label="What you can do">
            <li>
              <IconTile name="customers" />
              Customers
            </li>
            <li>
              <IconTile name="calculator" />
              EMI schedule
            </li>
            <li>
              <IconTile name="export" />
              Excel export
            </li>
          </ul>
          <p className="login-foot">
            <Icon name="lock" size={16} />
            Private admin area
          </p>
        </div>
      </section>
    </div>
  );
}
