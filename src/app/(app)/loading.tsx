import { LoaderHold } from "@/components/BankLoader";

export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Loading">
      <LoaderHold />
      <header className="page-hero">
        <div className="skeleton" style={{ height: 12, width: 90, marginBottom: 12 }} />
        <div className="skeleton" style={{ height: 30, width: "min(320px, 70%)", marginBottom: 10 }} />
        <div className="skeleton" style={{ height: 14, width: "min(240px, 55%)" }} />
      </header>
      <div className="stats">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="card" style={{ height: 104 }} />
        ))}
      </div>
      <div className="card" style={{ height: 320, marginTop: 22 }} />
    </div>
  );
}
