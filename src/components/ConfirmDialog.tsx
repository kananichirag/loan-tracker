"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { Icon, type IconName } from "./ui";

export type ConfirmOptions = {
  title: string;
  message?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  /** "danger" for deletes and other things that can't be undone. */
  tone?: "danger" | "primary";
  icon?: IconName;
};

type Ask = (o: ConfirmOptions) => Promise<boolean>;

const ConfirmContext = createContext<Ask | null>(null);

/** `const confirm = useConfirm(); if (!(await confirm({ title: "Delete?" }))) return;` */
export function useConfirm(): Ask {
  const ask = useContext(ConfirmContext);
  // Outside the provider (should not happen) fall back to the browser's box rather than skipping the check.
  return ask ?? ((o) => Promise.resolve(window.confirm(o.title)));
}

/** One app-wide confirmation dialog. Uses the native <dialog>: focus trap, Esc to cancel, top layer. */
export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [opts, setOpts] = useState<ConfirmOptions | null>(null);
  const resolver = useRef<((v: boolean) => void) | null>(null);
  const ref = useRef<HTMLDialogElement>(null);
  const cancelBtn = useRef<HTMLButtonElement>(null);
  const okBtn = useRef<HTMLButtonElement>(null);

  const ask = useCallback<Ask>((o) => {
    resolver.current?.(false); // a second request replaces an open one
    setOpts(o);
    return new Promise<boolean>((resolve) => {
      resolver.current = resolve;
    });
  }, []);

  const finish = useCallback((v: boolean) => {
    resolver.current?.(v);
    resolver.current = null;
    setOpts(null);
  }, []);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (opts && !d.open) {
      d.showModal();
      // Danger: focus Cancel so a stray Enter never deletes anything.
      (opts.tone === "danger" ? cancelBtn : okBtn).current?.focus();
    }
    if (!opts && d.open) d.close();
  }, [opts]);

  const danger = opts?.tone === "danger";

  return (
    <ConfirmContext.Provider value={ask}>
      {children}
      <dialog
        ref={ref}
        className="sheet confirm"
        role="alertdialog"
        aria-labelledby="confirm-title"
        aria-describedby={opts?.message ? "confirm-msg" : undefined}
        onCancel={(e) => {
          e.preventDefault();
          finish(false);
        }}
        onClick={(e) => e.target === ref.current && finish(false)}
      >
        {opts && (
          <div className="sheet-body">
            <div className={`confirm-icon${danger ? " danger" : ""}`}>
              <Icon name={opts.icon ?? (danger ? "alert" : "check")} size={26} />
            </div>
            <h2 id="confirm-title" className="confirm-title">
              {opts.title}
            </h2>
            {opts.message && (
              <p id="confirm-msg" className="confirm-msg">
                {opts.message}
              </p>
            )}
            <div className="confirm-actions">
              <button ref={cancelBtn} type="button" className="btn btn-outline" onClick={() => finish(false)}>
                {opts.cancelLabel ?? "Cancel"}
              </button>
              <button ref={okBtn} type="button" className={`btn ${danger ? "btn-danger-solid" : "btn-primary"}`} onClick={() => finish(true)}>
                {opts.confirmLabel ?? "Confirm"}
              </button>
            </div>
          </div>
        )}
      </dialog>
    </ConfirmContext.Provider>
  );
}
