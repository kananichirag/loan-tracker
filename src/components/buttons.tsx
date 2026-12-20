"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useSyncExternalStore, type FormEvent, type ReactNode } from "react";
import { callOp, type OpParams } from "@/lib/api";
import { startPageLoader } from "./BankLoader";
import type { ActionState } from "@/lib/validate";

/**
 * Submits a form to /api/do/<op>. The form is never reset, so the admin's input stays
 * when validation fails. On success it navigates (redirectTo) or refreshes the page data.
 */
export function useFormAction(
  op: string,
  params: OpParams = {},
  options: {
    hardRedirect?: boolean;
    refresh?: boolean;
    onSuccess?: (s: ActionState) => void;
    /** Runs first; return false to stop (errors are shown by the form). */
    validate?: (form: HTMLFormElement) => boolean;
    /** Runs after validation; resolve false to stop quietly (e.g. the admin pressed Cancel). */
    confirm?: (form: HTMLFormElement) => Promise<boolean>;
  } = {},
) {
  const [state, setState] = useState<ActionState>({});
  const [busy, setBusy] = useState(false);
  const inFlight = useRef(false);
  const router = useRouter();

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (inFlight.current) return; // ignore double taps
    if (options.validate && !options.validate(e.currentTarget)) {
      setState({ error: "Please fix the highlighted fields." });
      return;
    }
    const form = e.currentTarget;
    inFlight.current = true;
    if (options.confirm && !(await options.confirm(form))) {
      inFlight.current = false;
      return;
    }
    setBusy(true);
    const result = await callOp(op, params, new FormData(form));
    setState(result);
    if (result.redirectTo) {
      // Keep the button busy while the next page loads.
      if (options.hardRedirect) window.location.assign(result.redirectTo);
      else {
        startPageLoader(result.redirectTo);
        router.replace(result.redirectTo);
      }
      return;
    }
    inFlight.current = false;
    setBusy(false);
    if (result.ok) {
      if (options.refresh !== false) router.refresh();
      options.onSuccess?.(result);
    }
  };

  return [state, onSubmit, busy] as const;
}

const noopSubscribe = () => () => {};
/** false in the server HTML, true once the page's JavaScript is running. */
export function useHydrated() {
  return useSyncExternalStore(noopSubscribe, () => true, () => false);
}

/**
 * Submit button that disables itself and shows a spinner while saving.
 * It also stays disabled until the page is interactive, so a fast tap on a slow
 * connection can never trigger a plain browser form submit.
 */
export function SubmitButton({
  children,
  pending,
  className = "btn btn-primary",
  pendingText,
}: {
  children: ReactNode;
  pending: boolean;
  className?: string;
  pendingText?: string;
}) {
  const hydrated = useHydrated();
  return (
    <button
      type="submit"
      className={className}
      disabled={pending || !hydrated}
      aria-busy={pending}
      data-hydrating={hydrated ? undefined : ""}
    >
      {pending && <span className="spinner" aria-hidden="true" />}
      {pending && pendingText ? pendingText : children}
    </button>
  );
}
