"use client";

import { useEffect, useState, type ChangeEvent, type FocusEvent } from "react";
import { typingValue, validateAll, validateField, type Rule, type Values } from "@/lib/rules";

type FieldEl = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

export function formValues(form: HTMLFormElement): Values {
  const out: Values = {};
  new FormData(form).forEach((v, k) => {
    if (typeof v === "string" && !(k in out)) out[k] = v;
  });
  return out;
}

/**
 * Field-level validation for a form:
 * - while typing: removes characters that aren't allowed and stops at the max length
 * - on leaving a field: shows its error
 * - before submit: checks every field and focuses the first problem
 * Server errors (same rules) are shown in the same place.
 */
export function useValidation(rules: Record<string, Rule>, serverErrors?: Record<string, string>) {
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (serverErrors && Object.keys(serverErrors).length) setErrors(serverErrors);
  }, [serverErrors]);

  const setError = (name: string, msg: string | undefined) =>
    setErrors((prev) => {
      if ((prev[name] ?? undefined) === msg) return prev;
      const next = { ...prev };
      if (msg) next[name] = msg;
      else delete next[name];
      return next;
    });

  const check = (name: string, el: FieldEl) => {
    const rule = rules[name];
    if (!rule) return;
    const all = el.form ? formValues(el.form) : {};
    setError(name, validateField(rule, el.value, all));
  };

  /** Props for an input / textarea / select. Pass onValue for controlled inputs. */
  const bind = (name: string, opts: { onValue?: (v: string) => void } = {}) => {
    const rule = rules[name];
    return {
      id: name,
      name,
      // Filtered fields enforce their own length (so a pasted "+91 98765 43210" isn't cut short first).
      maxLength: rule && !rule.allow ? rule.max : undefined,
      "aria-invalid": errors[name] ? true : undefined,
      "aria-describedby": errors[name] ? `${name}-error` : undefined,
      onChange: (e: ChangeEvent<FieldEl>) => {
        const el = e.currentTarget;
        if (rule && !(el instanceof HTMLSelectElement)) {
          const cleaned = typingValue(rule, el.value);
          if (cleaned !== el.value) el.value = cleaned;
        }
        opts.onValue?.(el.value);
        if (errors[name]) check(name, el); // clear the error as soon as it's fixed
      },
      onBlur: (e: FocusEvent<FieldEl>) => check(name, e.currentTarget),
    };
  };

  /** Validates the whole form. Returns true when it can be submitted. */
  const validateForm = (form: HTMLFormElement, extra?: (values: Values) => Record<string, string>) => {
    const values = formValues(form);
    const found = { ...validateAll(rules, values), ...(extra?.(values) ?? {}) };
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first) {
      const el = form.querySelector<HTMLElement>(`[name="${first}"], [data-error-for="${first}"]`);
      el?.focus({ preventScroll: true });
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
      return false;
    }
    return true;
  };

  return { errors, bind, validateForm, setError };
}

export function FieldError({ name, errors }: { name: string; errors: Record<string, string> }) {
  return errors[name] ? (
    <span id={`${name}-error`} className="field-error" role="alert">
      {errors[name]}
    </span>
  ) : null;
}
