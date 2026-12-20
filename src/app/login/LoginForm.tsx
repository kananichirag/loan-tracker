"use client";

import { useState } from "react";
import { SubmitButton, useFormAction } from "@/components/buttons";
import { Icon } from "@/components/ui";
import { FieldError, useValidation } from "@/components/useValidation";
import { LOGIN_RULES } from "@/lib/rules";

export function LoginForm() {
  const [state, onSubmit, pending] = useFormAction("login", {}, { hardRedirect: true, validate: (f) => v.validateForm(f) });
  const v = useValidation(LOGIN_RULES, state.fieldErrors);
  const [showPw, setShowPw] = useState(false);
  return (
    <form method="post" onSubmit={onSubmit} className="card card-pad" noValidate>
      {state.error && state.error !== "Please fix the highlighted fields." && (
        <div className="alert alert-error" role="alert">
          {state.error}
        </div>
      )}
      <div className="field">
        <label htmlFor="email">Email</label>
        <input
          {...v.bind("email")}
          type="email"
          inputMode="email"
          autoComplete="username"
          autoCapitalize="none"
          className="input"
        />
        <FieldError name="email" errors={v.errors} />
      </div>
      <div className="field" style={{ marginTop: 14 }}>
        <label htmlFor="password">Password</label>
        <div className="input-wrap">
          <input {...v.bind("password")} type={showPw ? "text" : "password"} autoComplete="current-password" autoCapitalize="none" spellCheck={false} className="input has-right-btn" />
          <button
            type="button"
            className="input-eye"
            aria-label={showPw ? "Hide password" : "Show password"}
            aria-pressed={showPw}
            onClick={() => setShowPw((s) => !s)}
          >
            <Icon name={showPw ? "eye-off" : "eye"} size={22} />
          </button>
        </div>
        <FieldError name="password" errors={v.errors} />
      </div>
      <label className="check-row" htmlFor="remember">
        <input type="checkbox" id="remember" name="remember" defaultChecked />
        <span>
          Remember me
          <span className="check-hint">Stay signed in for 30 days</span>
        </span>
      </label>
      <div style={{ marginTop: 18 }}>
        <SubmitButton pending={pending} className="btn btn-primary btn-block" pendingText="Signing in…">
          Sign in
        </SubmitButton>
      </div>
    </form>
  );
}
