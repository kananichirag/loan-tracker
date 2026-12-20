import "server-only";

import { timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { SESSION_COOKIE, SESSION_DAYS, signSession } from "@/lib/session";

export type LoginState = { error?: string; email?: string; redirectTo?: string };

function safeEqual(a: string, b: string) {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const adminEmail = (process.env.ADMIN_EMAIL ?? "").trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD ?? "";

  if (!adminEmail || !adminPassword || !process.env.AUTH_SECRET) {
    return { error: "Login is not set up. Add ADMIN_EMAIL, ADMIN_PASSWORD and AUTH_SECRET to .env.local.", email };
  }
  if (!email || !password) return { error: "Enter your email and password.", email };

  const ok = safeEqual(email, adminEmail) && safeEqual(password, adminPassword);
  if (!ok) {
    await new Promise((r) => setTimeout(r, 600)); // slow down guessing
    return { error: "Incorrect email or password.", email };
  }

  // Checkbox: present ("on") when ticked, missing when not.
  const remember = formData.get("remember") === "on";
  const token = await signSession(adminEmail, remember);
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    // Remember me: survives closing the browser for 30 days. Otherwise a browser-session cookie.
    ...(remember ? { maxAge: SESSION_DAYS * 24 * 60 * 60 } : {}),
  });
  return { redirectTo: "/" };
}

export async function logout() {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}
