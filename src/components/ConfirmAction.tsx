"use client";

import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { callOp, type OpParams } from "@/lib/api";
import type { ActionState } from "@/lib/validate";
import { useHydrated } from "./buttons";
import { useConfirm, type ConfirmOptions } from "./ConfirmDialog";
import { startPageLoader } from "./BankLoader";

/** Button that asks for confirmation, then runs /api/do/<op>. Shows a spinner and inline errors. */
export function ConfirmAction({
  op,
  params,
  confirm: confirmOpts,
  children,
  className = "btn btn-danger",
  onDone,
}: {
  op: string;
  params: OpParams;
  /** Shown in the confirmation dialog before anything happens. */
  confirm?: ConfirmOptions;
  children: ReactNode;
  className?: string;
  /** Handle the result yourself instead of reloading the page data. */
  onDone?: (res: ActionState) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  const hydrated = useHydrated();
  const ask = useConfirm();

  const run = async () => {
    if (busy) return;
    if (confirmOpts && !(await ask(confirmOpts))) return;
    setError(null);
    setBusy(true);
    const res = await callOp(op, params);
    if (res.error) {
      setError(res.error);
      setBusy(false);
    } else if (res.redirectTo) {
      startPageLoader(res.redirectTo);
      router.replace(res.redirectTo); // stay busy until the next page shows
    } else {
      setBusy(false);
      if (onDone) onDone(res);
      else router.refresh();
    }
  };

  return (
    <>
      <button type="button" className={className} disabled={busy || !hydrated} aria-busy={busy} data-hydrating={hydrated ? undefined : ""} onClick={run}>
        {busy && <span className="spinner" aria-hidden="true" />}
        {children}
      </button>
      {error && (
        <span className="small text-red" role="alert">
          {error}
        </span>
      )}
    </>
  );
}
